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
  for (const k of ['serie', 'meilleureSerie', 'joursEnsemble', 'perso', 'duels', 'recents', 'souvenirs']) assert.ok(k in b, k);
  assert.equal(b.recents.length, 14);
  assert.ok(b.perso.moi.parties >= 1 && b.perso.lui.parties >= 1);   // les deux ont joué au mot du jour
  const d = b.duels.wordle; assert.equal(d.moi + d.lui + d.egal >= 1, true);
  assert.ok(b.meilleureSerie >= 1);
  const jb = await db.journal(B);
  assert.ok(jb.jours.some(x => x.blind.some(y => y.qui === 'moi' && y.titre)));   // B a fini un blind test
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
