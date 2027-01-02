// Tests du serveur avec une vraie base (DATABASE_URL), comme Farmwest.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../db.js';
import { couleurs, proche, MOTS, pick, quizDuJour, NB_QUIZ } from '../contenu.js';
import { QUESTIONS as BANQUE } from '../questions.gen.js';

let horloge = Date.parse('2026-12-13T10:00:00Z');
const db = createDb(process.env.DATABASE_URL || 'postgres://postgres:test@localhost:5432/bulle_test', { now: () => horloge });
let A, B;   // les deux membres

before(async () => {
  await db.migrate();
  await db.pool.query('truncate bulle_couples cascade');
  const a = await db.creer({ nom: 'Yvan', pin: '1234', emoji: '🦊' });
  const b = await db.rejoindre({ code: a.code.toLowerCase().replace('-', ''), nom: 'Lou', pin: '9876' });
  A = await db.qui(a.token); B = await db.qui(b.token);
  A.code = a.code;
});

test('couleurs du Wordle, lettres doubles comprises', () => {
  assert.deepEqual(couleurs('POMME', 'POMME'), [2, 2, 2, 2, 2]);
  assert.deepEqual(couleurs('EEEEE', 'PERLE'), [0, 2, 0, 0, 2]);
  assert.deepEqual(couleurs('ALLEE', 'BELLE'), [0, 1, 2, 1, 2]);
  assert.ok(MOTS.length > 150 && MOTS.every(m => /^[A-Z]{5}$/.test(m)));
});

test('blind test : réponse souple', () => {
  assert.ok(proche('la vie en rose', 'La Vie En Rose (Remastered)'));
  assert.ok(proche('dont stop me now', 'Don’t Stop Me Now'));
  assert.ok(proche('bohemian rapsody', 'Bohemian Rhapsody'));
  assert.ok(!proche('yellow', 'Fix You'));
  assert.ok(proche('mario bros', 'Super Mario Bros. Theme (From "Super Mario Bros.")'));
  assert.ok(proche('super mario bros', 'Super Mario Bros. Theme (From "Super Mario Bros.")'));
  assert.ok(proche('supr mario', 'Super Mario Bros. Theme'));
  assert.ok(proche('zelda', 'The Legend of Zelda Main Theme'));
  assert.ok(proche('harder better faster', 'Harder, Better, Faster, Stronger'));
  assert.ok(proche('dont stop me', 'Don’t Stop Me Now'));
  assert.ok(!proche('mario kart', 'Super Mario Bros. Theme'));
  assert.ok(!proche('the', 'The Final Countdown'));
  assert.ok(!proche('one more time', 'Harder, Better, Faster, Stronger'));
});

test('une bulle = deux personnes, PIN vérifié', async () => {
  await assert.rejects(db.rejoindre({ code: A.code, nom: 'Intrus', pin: '0000' }), /deux membres/);
  await assert.rejects(db.rejoindre({ code: A.code, nom: 'lou', pin: '0000' }), /PIN incorrect/);
  const r = await db.rejoindre({ code: A.code, nom: 'LOU', pin: '9876' });
  assert.equal((await db.qui(r.token)).id, B.id);   // même personne, nouvel appareil
});

test('question du jour : réponse de l’autre cachée tant qu’on n’a pas répondu', async () => {
  await db.repondre(B, { texte: 'Les crêpes à Brest' });
  let acc = await db.accueil(A);
  assert.equal(acc.question.sienne, '🔒');
  assert.equal(acc.serie, 0);
  await db.repondre(A, { texte: 'Le train de nuit' });
  acc = await db.accueil(A);
  assert.equal(acc.question.sienne, 'Les crêpes à Brest');
  assert.equal(acc.serie, 1);
  horloge += 86400000;   // le lendemain, la série tient encore tant que la journée n'est pas finie
  assert.equal((await db.accueil(A)).serie, 1);
  assert.equal((await db.historique(A))[0].lui, 'Les crêpes à Brest');
});

test('wordle : mot commun, jamais révélé avant la fin, grille de l’autre après', async () => {
  const mot = pick(MOTS, A.couple_id, (await db.wordle(A)).jour, 'wordle');
  let w = await db.wordleEssai(A, { mot: mot === 'ZESTE' ? 'POMME' : 'ZESTE' });
  assert.equal(w.mot, null);
  w = await db.wordleEssai(A, { mot });
  assert.equal(w.gagne, true); assert.equal(w.mot, mot);
  await assert.rejects(db.wordleEssai(A, { mot }), /terminée/);
  let wb = await db.wordle(B);
  assert.equal(wb.lui.grille, null);   // B n'a pas fini : pas de spoiler
  wb = await db.wordleEssai(B, { mot: mot.toLowerCase() });
  assert.equal(wb.lui.grille.length, 2);
});

test('quiz de culture : mêmes questions, réponses de l’autre après avoir fini', async () => {
  const qa = await db.culture(A), qb = await db.culture(B);
  assert.equal(qa.questions.length, NB_QUIZ);
  assert.deepEqual(qa.questions.map(q => q.question), qb.questions.map(q => q.question));
  assert.equal(qa.questions[0].bonne, null);   // pas de réponse envoyée avant d'avoir joué
  await db.cultureRepondre(B, { i: 0, choix: 0 });
  await assert.rejects(db.cultureRepondre(B, { i: 0, choix: 1 }), /Déjà/);
  for (let i = 1; i < NB_QUIZ; i++) await db.cultureRepondre(B, { i, choix: 1 });
  for (let i = 0; i < NB_QUIZ - 1; i++) await db.cultureRepondre(A, { i, choix: 2 });
  assert.equal((await db.culture(A)).questions[0].lui, null);   // A n'a pas fini : pas d'indice
  const r = await db.cultureRepondre(A, { i: NB_QUIZ - 1, choix: (await db.culture(B)).questions[NB_QUIZ - 1].bonne ?? 0 });
  const fin = await db.culture(A);
  assert.ok(fin.fini); assert.equal(fin.questions[0].lui, 0); assert.equal(typeof fin.lui.score, 'number');
  assert.equal((await db.jeuxEnAttente(A)).quiz, 0);
  assert.equal((await db.scores(A)).moi.quiz_nb, NB_QUIZ);
  assert.equal((await db.scores(B)).moi.quiz_ok, (await db.culture(B)).score);   // score gardé en base
});

test('blind test : 3 essais, titre caché jusqu’à la fin', async () => {
  await db.blindCreer(A, { deezer_id: 3135556, titre: 'Harder, Better, Faster, Stronger', artiste: 'Daft Punk', pochette: 'https://e-cdns-images.dzcdn.net/x.jpg', indice: 'Robots' });
  const [b] = await db.blindListe(B);
  assert.equal(b.titre, null);
  assert.equal((await db.blindDeviner(B, { id: b.id, essai: 'One more time' })).restants, 2);
  const r = await db.blindDeviner(B, { id: b.id, essai: 'harder better faster stronger' });
  assert.ok(r.trouve && r.fini); assert.equal(r.artiste, 'Daft Punk');
  assert.equal((await db.jeuxEnAttente(B)).blind, 0);
});

test('petit mot scellé jusqu’à une date', async () => {
  await db.mot(A, { texte: 'Bon courage pour ton exam ❤️', ouvrir_le: '2026-12-20' });
  let m = (await db.accueil(B)).mots[0];
  assert.ok(m.scelle); assert.equal(m.texte, undefined);
  horloge = Date.parse('2026-12-20T09:00:00Z');
  m = (await db.accueil(B)).mots[0];
  assert.equal(m.texte, 'Bon courage pour ton exam ❤️');
});

test('souvenirs : seul l’auteur supprime', async () => {
  await assert.rejects(db.souvenirCreer(A, { titre: 'X', lien: 'javascript:alert(1)' }), /https/);
  const id = await db.souvenirCreer(A, { titre: 'Premier café', jour: '2025-06-01', lieu: 'Lyon', photo: 'a.webp', taille: 120000, lien: 'https://photos.app.goo.gl/abc' });
  assert.equal((await db.souvenirs(B))[0].lien, 'https://photos.app.goo.gl/abc');
  assert.equal((await db.stockage(B)).utilise, 120000);
  assert.equal((await db.souvenirs(B))[0].titre, 'Premier café');
  await assert.rejects(db.souvenirSupprimer(B, { id }), /auteur/);
  await db.souvenirSupprimer(A, { id });
  assert.equal((await db.souvenirs(A)).length, 0);
});

test('journal et bilan : ce qu’on a fait, jour par jour, et les duels', async () => {
  const j = await db.journal(A);
  assert.ok(j.jours.length >= 1);
  const auj = j.jours[0];
  assert.ok(auj.question.moi !== undefined || auj.wordle.moi || auj.quiz.moi || auj.mots.moi || auj.blind.length);
  const b = await db.bilan(A);
  for (const k of ['serie', 'meilleureSerie', 'joursEnsemble', 'perso', 'duels', 'recents', 'avoir']) assert.ok(k in b, k);
  assert.equal(b.recents.length, 14);
  assert.ok(b.perso.moi.parties >= 1 && b.perso.lui.parties >= 1);   // les deux ont joué au mot du jour
  const d = b.duels.wordle; assert.equal(d.moi + d.lui + d.egal >= 1, true);
  assert.ok(b.meilleureSerie >= 1);
  const jb = await db.journal(B);
  assert.ok(jb.jours.some(x => x.blind.some(y => y.qui === 'moi' && y.titre)));   // B a fini un blind test
  assert.ok(jb.jours.some(x => x.blind.some(y => /^\d\d:\d\d$/.test(y.h || ''))));   // avec l'heure
  assert.ok(j.jours.some(x => /^\d\d:\d\d$/.test(x.wordle.moi?.h || '')));
});

test('à voir ensemble : ajout, note cachée tant qu’on n’a pas noté, accords', async () => {
  const id = await db.avoirAjouter(A, { titre: 'Arcane', genre: 'serie' });
  await assert.rejects(db.avoirAjouter(A, { titre: 'X', lien: 'http://pas-sur' }), /https/);
  await db.avoirNoter(B, { id, note: 5, avis: 'Chef-d’œuvre' });
  let x = (await db.avoirListe(A)).find(i => i.id === id);
  assert.equal(x.sa_note, '🔒'); assert.equal(x.son_avis, null); assert.equal(x.statut, 'a_voir');   // noter ne déplace pas
  await db.avoirNoter(A, { id, note: 5 });
  x = (await db.avoirListe(A)).find(i => i.id === id);
  assert.equal(x.sa_note, 5); assert.equal(x.son_avis, 'Chef-d’œuvre');
  await assert.rejects(db.avoirSupprimer(B, { id }), /ajouté/);
  const b = await db.bilan(A); assert.equal(b.avoir.accords, 1); assert.equal(b.perso.lui.noteMoyenne, 5);
  assert.ok((await db.journal(A)).jours.some(j => j.avoir.some(e => e.quoi === 'ajout' && e.titre === 'Arcane')));
});

test('notifications : envoi à l’autre, réglages, abonnement périmé, rappel du soir une seule fois', async () => {
  const envois = [];
  const fauxPush = async (sub, contenu) => { if (sub.endpoint.includes('perime')) throw Object.assign(new Error('gone'), { statusCode: 410 }); envois.push([sub.endpoint, JSON.parse(contenu)]); };
  const dbp = createDb(db.pool, { now: () => horloge, push: fauxPush });
  const k = { keys: { p256dh: 'x'.repeat(20), auth: 'y'.repeat(10) } };
  await dbp.pushAbonner(B, { abonnement: { endpoint: 'https://push.example/b', ...k } });
  await dbp.pushAbonner(B, { abonnement: { endpoint: 'https://push.example/perime', ...k } });
  await dbp.blindCreer(A, { deezer_id: 9, titre: 'One More Time', artiste: 'Daft Punk' });
  assert.equal(envois.length, 1); assert.match(envois[0][1].titre, /blind test/); assert.equal(envois[0][1].onglet, 'jeux');
  assert.equal((await dbp.notifsReglages(B)).appareils, 1);   // l'abonnement périmé a été retiré
  await dbp.notifsChanger(B, { cle: 'jeux', actif: false });
  await dbp.blindCreer(A, { deezer_id: 10, titre: 'Aerodynamic', artiste: 'Daft Punk' });
  assert.equal(envois.length, 1);   // coupé dans les réglages
  await assert.rejects(dbp.pushTest(A), /Aucun appareil/);
  // rappel du soir : B n'a pas répondu aujourd'hui
  horloge += 5 * 86400000; envois.length = 0;
  assert.deepEqual(await dbp.tachesDuJour('07:59'), []);
  const matin = await dbp.tachesDuJour('20:29'); assert.ok(matin.length && matin.every(([q]) => q === 'nouveau_jour'));
  assert.deepEqual(await dbp.tachesDuJour('20:29'), []);   // une seule fois par jour
  const r1 = await dbp.tachesDuJour('20:31'), r2 = await dbp.tachesDuJour('20:45');
  assert.ok(r1.some(([q, n]) => q === 'rappel' && n === 'Lou')); assert.ok(!r2.some(([q, n]) => q === 'rappel' && n === 'Lou'));
  assert.ok(envois.some(([, c]) => /question du jour/.test(c.titre)));
});

test('calendrier : moments sur plusieurs jours, à venir et passés, modifiables par les deux', async () => {
  const j = (await db.accueil(A)).jour, plus = n => new Date(Date.parse(j + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  await assert.rejects(db.evenementEnregistrer(A, { debut: plus(5), fin: plus(2), titre: 'X' }), /avant/);
  const id = await db.evenementEnregistrer(A, { debut: plus(5), fin: plus(8), titre: 'Céline à Paris', details: 'Musée, resto japonais' });
  await db.evenementEnregistrer(B, { debut: plus(-3), titre: 'Yvan est venu', details: 'Balade au bord du lac' });
  const l = await db.evenements(B);
  assert.equal(l.aVenir[0].titre, 'Céline à Paris'); assert.equal(l.passes[0].titre, 'Yvan est venu'); assert.equal(l.passes[0].fin, plus(-3));
  await db.evenementEnregistrer(B, { id, debut: plus(5), fin: plus(9), titre: 'Céline à Paris', details: 'Musée, resto japonais, ciné' });
  const m = await db.evenements(A, { mois: plus(9).slice(0, 7) });
  assert.ok(m.some(e => e.id === id && e.fin === plus(9) && e.modifie));
  assert.equal((await db.accueil(A)).prochain.titre, 'Céline à Paris');
  await db.evenementSupprimer(B, { id }); assert.equal((await db.evenements(A)).aVenir.length, 0);
});

test('blind test : les anciennes réponses refusées sont revalidées au démarrage', async () => {
  await db.blindCreer(A, { deezer_id: 77, titre: 'Super Mario Bros. Theme (From "Super Mario Bros.")', artiste: 'Koji Kondo' });
  const b = (await db.blindListe(B)).find(x => x.deezer_id == 77);
  await db.pool.query("insert into bulle_blind_rep (blind_id, membre_id, essais, trouve, fini) values ($1, $2, $3, false, true)", [b.id, B.id, ['mario kart', 'mario bros', 'luigi']]);
  await db.migrate();
  const r = (await db.blindListe(B)).find(x => x.id === b.id);
  assert.ok(r.trouve && r.fini); assert.deepEqual(r.essais, ['mario kart', 'mario bros']);
});

test('duo d’espions : clés cachées, indice, agents, assassin', async () => {
  const p = await db.duoNouvelle(A), pb = await db.duoEtat(B);
  assert.equal(p.mots.length, 25); assert.equal(p.sa_cle, null); assert.equal(pb.sa_cle, null);
  assert.equal(p.ma_cle.filter(c => c === 'V').length, 9); assert.equal(p.ma_cle.filter(c => c === 'N').length, 3);
  assert.equal(p.total, 15); assert.ok(p.donneur_moi && !pb.donneur_moi);
  await assert.rejects(db.duoDeviner(B, { i: 0 }), /indice/);
  await assert.rejects(db.duoIndice(A, { mot: p.mots[0], nombre: 2 }), /grille/);
  await db.duoIndice(A, { mot: 'Magie', nombre: 2 });
  const v = p.ma_cle.indexOf('V'), g = p.ma_cle.indexOf('G');
  let r = await db.duoDeviner(B, { i: v }); assert.equal(r.res, 'V'); assert.equal(r.trouves, 1);
  assert.deepEqual(r.histo.map(h => h.t), ['indice', 'carte']);
  const actA = (await db.accueil(A)).activite; assert.ok(actA.jeux, 'pastille jeux pour A après le coup de B'); assert.ok(r.histo[1].par_moi && r.histo[1].mot === p.mots[v]);
  await assert.rejects(db.duoDeviner(B, { i: v }), /déjà/);
  r = await db.duoDeviner(B, { i: g }); assert.equal(r.res, 'G'); assert.equal(r.tours, 8); assert.ok(r.donneur_moi);   // B donne maintenant
  await db.duoIndice(B, { mot: 'Forêt', nombre: 1 });
  const n = pb.ma_cle.findIndex((c, k) => c === 'N' && k !== v); r = await db.duoDeviner(A, { i: n }); assert.equal(r.etat, 'perdu'); assert.ok(r.sa_cle);
  assert.equal((await db.duoEtat(A)).passees.length, 1);   // la partie qui vient de finir est déjà dans l'historique
  const n2 = await db.duoNouvelle(A); assert.equal(n2.passees.length, 1); assert.equal(n2.passees[0].etat, 'perdu'); assert.ok(n2.passees[0].histo.length >= 4); assert.equal(n2.bilan.perdues, 1);
});

test('la Chronique : un tour se joue quand les deux ont choisi, dés et progression', async () => {
  const { resoudre, lancerCombat, nouvelleAventure } = await import('../rpg.js');
  assert.equal(await db.rpgAcces({ nom: 'Céline', couple_id: A.couple_id }), false);
  const cel = { nom: 'Céline', couple_id: A.couple_id, id: B.id }; assert.equal((await db.rpgSceau(cel)).indices.length, 11);
  await assert.rejects(db.rpgDebloquer(cel, { code: '1234' }), /sceau/); assert.equal(await db.rpgAcces({ nom: 'Yvan', couple_id: A.couple_id }), true);
  let e = await db.rpgEtat(A); assert.equal(e.role, 'paladin'); assert.equal((await db.rpgEtat(B)).role, 'druide'); assert.ok(e.chapitre.recit.length);
  await db.rpgCommencer(A); await assert.rejects(db.rpgCommencer(B), /déjà/);
  let r = await db.rpgAgir(A, { action: 'frapper', cible: 0 }); assert.equal(r.lignes, null); assert.ok(r.attendLautre);
  r = await db.rpgAgir(B, { action: 'soigner', cible: 'paladin' }); assert.ok(r.lignes.length >= 3); assert.equal(r.a.tour, 1); assert.ok(r.lignes.some(l => l.t === 'jet' && l.de >= 1 && l.de <= 20));
  // combat complet avec des dés toujours à 20 : victoire et XP
  const a = lancerCombat(nouvelleAventure()); let n = 0;
  while (a.combat && n++ < 20) { a.combat.choix = { paladin: { action: 'frapper', cible: 0 }, druide: { action: 'ours', cible: 1 } }; resoudre(a, () => .99); }
  assert.equal(a.fin, 'victoire'); assert.equal(a.chapitre, 1); assert.equal(a.heros.paladin.xp, 60);
  assert.equal(a.inv.paladin.calice, 1); assert.ok(a.fouille);
  // fouille : bourses (21 or), chêne avec épreuve, refus si déjà fouillé ou plus de fouilles
  const { fouiller, nuitAuCamp } = await import('../rpg.js');
  assert.equal(fouiller(a, 'paladin', 'bourses', () => .5).ok, true); assert.equal(a.or, 21);
  assert.ok(fouiller(a, 'druide', 'bourses', () => .5).refus);
  assert.equal(fouiller(a, 'paladin', 'pont', () => 0).ok, false); assert.ok(fouiller(a, 'paladin', 'fosse', () => .5).refus);
  assert.equal(fouiller(a, 'druide', 'pont', () => .99).ok, true); assert.equal(a.inv.druide.potion, 1); a.fouille = null;
  // nuit au camp : parler + écouter, même réponse → confiance
  a.camp = { nuit: 0, choix: { paladin: 'parler', druide: 'potion' }, vote: { paladin: 1, druide: 1 } }; const c0 = a.confiance, h0 = a.inv.druide.herbes;
  nuitAuCamp(a, () => .5); assert.equal(a.inv.druide.herbes, h0 - 2); assert.equal(a.confiance, c0 + 3 + 5); assert.equal(a.camp.nuit, 1);
  // chapitre 2 : duel, la druide gagne avec son sort, qui se recharge ensuite
  const { actionsPour } = await import('../rpg.js'); lancerCombat(a); assert.ok(a.combat.duel);
  assert.ok(actionsPour(a, 'druide').lune); assert.ok(!actionsPour(a, 'paladin').lune);
  a.combat.choix = { paladin: { action: 'frapper' }, druide: { action: 'ours' } }; resoudre(a, () => .99); assert.ok(a.combat.pv.druide >= 1);
  a.combat.choix = { paladin: { action: 'frapper' }, druide: { action: 'lune' } }; resoudre(a, () => .5);
  assert.equal(a.fin, 'duel'); assert.equal(a.chapitre, 2); assert.ok(a.camp); assert.equal(a.recharge.lune, 2); assert.equal(a.combat, null);
  // dés toujours à 1 côté héros, 20 côté ennemis : défaite possible, et personne ne soigne à terre
  const b = lancerCombat(nouvelleAventure()); n = 0;
  while (b.combat && n++ < 40) { b.combat.choix = { paladin: { action: 'bouclier' }, druide: { action: 'racines', cible: 0 } }; resoudre(b, () => 0); }
  assert.ok(b.fin === 'defaite' || b.combat);
});

test('mot secret : températures, rang, indice, victoire', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { chargerModele } = await import('../semantix.js');
  const dir = mkdtempSync(tmpdir() + '/sem-'), mots = ['chat', 'chien', 'félin', 'voiture', 'moteur', 'lion'];
  const v = [[120, 20, 0, 0], [100, 60, 0, 0], [115, 30, 5, 0], [0, 0, 120, 10], [0, 5, 110, 40], [110, 10, 0, 30]];
  writeFileSync(dir + '/mots.txt', mots.join('\n')); writeFileSync(dir + '/vecteurs.bin', Buffer.from(Int8Array.from(v.flat()).buffer));
  writeFileSync(dir + '/info.json', JSON.stringify({ n: 6, d: 4 })); writeFileSync(dir + '/secrets.txt', 'chat');
  const m = chargerModele(dir); assert.equal(m.motDuJour('2027-01-02'), 'chat');
  const a = m.essai('2027-01-02', 'Felin'), b = m.essai('2027-01-02', 'voiture');
  assert.equal(a.mot, 'félin'); assert.ok(a.temp > b.temp); assert.ok(a.rang > b.rang); assert.equal(m.essai('2027-01-02', 'zzz'), null);
  assert.ok(m.essai('2027-01-02', 'chat').trouve); assert.ok(m.indice('2027-01-02', 0).mot);
  const dbs = createDb(db.pool, { now: () => horloge, semantix: m });
  const e1 = await dbs.semEssai(A, { mot: 'voiture' }); assert.equal(e1.essais.length, 1); assert.ok(!e1.trouve);
  await dbs.semEssai(A, { mot: 'voiture' }); assert.equal((await dbs.semEtat(A)).essais.length, 1);   // même mot : pas compté deux fois
  await assert.rejects(dbs.semEssai(A, { mot: 'xyz' }), /connais pas/);
  const e2 = await dbs.semEssai(A, { mot: 'chat' }); assert.ok(e2.trouve); assert.equal(e2.mot, 'chat');
  const vu = await dbs.semEtat(B); assert.equal(vu.lui.n, 2); assert.ok(vu.lui.trouve); assert.equal(vu.lui.essais, null);   // pas de mots révélés tant qu'on n'a pas trouvé
});

test('comptes par défaut : Yvan et Céline, code choisi à la première entrée', async () => {
  await db.pool.query('truncate bulle_couples cascade'); await db.migrate();
  assert.deepEqual((await db.profils()).map(p => [p.nom, p.pin]), [['Yvan', false], ['Céline', false]]);
  const t = (await db.entrer({ nom: 'Céline', pin: '4321' })).token;
  assert.equal((await db.qui(t)).nom, 'Céline');
  await assert.rejects(db.entrer({ nom: 'Céline', pin: '0000' }), /incorrect/);
  assert.equal((await db.profils())[1].pin, true);
});

test('banque de questions : plus de 1000, pas de répétition avant d’avoir tout vu', () => {
  assert.ok(BANQUE.length >= 1000);
  const vues = new Set(), jours = Math.floor(BANQUE.length / NB_QUIZ);
  for (let n = 0; n < jours; n++) {
    const d = new Date(Date.UTC(2026, 11, 1 + n)).toISOString().slice(0, 10);
    for (const q of quizDuJour(d)) { assert.ok(!vues.has(q.question), 'répétée : ' + q.question); vues.add(q.question); assert.ok(q.categorie); assert.equal(q.choix.length, 4); }
  }
});
