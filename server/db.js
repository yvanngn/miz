// Pour nous — accès à la base (PostgreSQL). Toutes les règles (qui voit quoi, quand) sont ici, côté serveur.
import pg from 'pg';
import * as RPG from './rpg.js';
import { chargerModele } from './semantix.js';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { MOTS, pick, questionDuJour, couleurs, proche, quizDuJour, NB_QUIZ, simple, MOTS_DUO } from './contenu.js';

export const COMPTES = [['Yvan', '🛡️'], ['Céline', '🌿']];
const TITRES = { Yvan: 'Paladin · Elfe de la nuit', 'Céline': 'Druide guérisseuse · Elfe de la nuit' };
// Limite de place pour les photos (Mo), réglable avec QUOTA_PHOTOS_MO dans /etc/miz/env
export const QUOTA_MO = () => +(process.env.QUOTA_PHOTOS_MO || 1024);
export class Refus extends Error {}
export const hash = t => createHash('sha256').update(String(t)).digest('hex');
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const nouveauCode = () => 'BULLE-' + Array.from({ length: 4 }, () => ALPHA[randomInt(ALPHA.length)]).join('');
export const normCode = s => { const t = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^BULLE/, ''); return t ? 'BULLE-' + t : ''; };
const txt = (s, n) => String(s ?? '').trim().slice(0, n);
const okJour = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s)) ? String(s) : null;
// Le « jour » de la bulle (minuit à Paris par défaut, réglable avec BULLE_TZ)
export const jourDe = (t = Date.now(), tz = process.env.BULLE_TZ || 'Europe/Paris') =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const veille = j => new Date(Date.parse(j + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);

// Types de notifications, avec leur réglage par défaut (chacun peut les couper dans l'onglet Nous)
export const NOTIFS = {
  question: { nom: 'Sa réponse à la question du jour', defaut: true },
  mot: { nom: 'Un petit mot (et le jour où un mot scellé s’ouvre)', defaut: true },
  jeux: { nom: 'Un blind test reçu, son score au mot du jour', defaut: true },
  avoir: { nom: 'La liste « À faire » : ajouts et notes', defaut: true },
  calendrier: { nom: 'Le calendrier : un moment ajouté ou modifié', defaut: true },
  nouveau_jour: { nom: 'Le matin (8 h) : nouvelle question, Wordle et quiz du jour', defaut: true },
  rappel: { nom: 'Le rappel du soir (20 h 30) si tu n’as pas répondu', defaut: true },
};
const GENRES = ['film', 'serie', 'anime', 'jeu', 'livre', 'resto', 'activite', 'voyage', 'autre'];

// push(abonnement, contenu) envoie une notification (web-push en vrai, une fausse fonction dans les tests)
export function createDb(url, { now = () => Date.now(), push = null, semantix } = {}) {
  let sem = semantix === undefined ? undefined : semantix;   // chargé à la première partie (30 Mo)
  const modele = () => { if (sem === undefined) { try { sem = chargerModele(new URL('./data/semantix', import.meta.url).pathname); } catch (e) { console.log('mot secret indisponible :', e.message); sem = null; } } return sem; };
  const pool = typeof url === 'object' ? url : new pg.Pool({ connectionString: url, max: 10 });
  const q = (t, a) => pool.query(t, a);
  const one = async (t, a) => (await q(t, a)).rows[0] || null;
  const all = async (t, a) => (await q(t, a)).rows;
  const today = () => jourDe(now());
  const essaisPin = new Map();   // membre → heures des échecs : 5 essais par 10 minutes
  const tropEssais = id => (essaisPin.get(id) || []).filter(t => now() - t < 600000).length >= 5;
  const echec = id => essaisPin.set(id, [...(essaisPin.get(id) || []).filter(t => now() - t < 600000), now()]);
  const checkPin = p => { if (!/^\d{4}$/.test(String(p || ''))) throw new Refus('Le code PIN fait 4 chiffres'); return String(p); };
  async function appareil(membreId) { const t = randomBytes(24).toString('hex'); await q('insert into bulle_appareils (token_hash, membre_id) values ($1, $2)', [hash(t), membreId]); return t; }
  const autre = (moi) => one('select * from bulle_membres where couple_id = $1 and id <> $2', [moi.couple_id, moi.id]);
  const motDuJour = (coupleId, jour) => pick(MOTS, coupleId, jour, 'wordle');
  const prefs = m => Object.fromEntries(Object.entries(NOTIFS).map(([k, v]) => [k, m.notifs?.[k] ?? v.defaut]));
  // Envoie une notification à un membre (jamais bloquant : une erreur d'envoi ne casse rien)
  async function notifier(membre, type, titre, texte, onglet = 'jour') {
    try {
      if (!push || !membre || !prefs(membre)[type]) return 0;
      const subs = await all('select endpoint, cles from bulle_push where membre_id = $1', [membre.id]);
      let n = 0;
      for (const s of subs) {
        try { await push({ endpoint: s.endpoint, keys: s.cles }, JSON.stringify({ titre, texte, onglet, type })); n++; }
        catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await q('delete from bulle_push where endpoint = $1', [s.endpoint]); }
      }
      return n;
    } catch { return 0; }
  }
  const prevenir = (moi, type, titre, texte, onglet) => autre(moi).then(lui => notifier(lui, type, titre, texte, onglet)).catch(() => 0);

  return {
    pool,
    async migrate() {
      await q(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
      // Blind test : réessaie les anciennes réponses refusées avec la comparaison actuelle (plus souple), pour ne pénaliser personne
      for (const r of await all('select r.blind_id, r.membre_id, r.essais, b.titre from bulle_blind_rep r join bulle_blind b on b.id = r.blind_id where not r.trouve and cardinality(r.essais) > 0')) {
        const k = r.essais.findIndex(x => proche(x, r.titre));
        if (k >= 0) await q('update bulle_blind_rep set trouve = true, fini = true, essais = $3, fini_jour = coalesce(fini_jour, $4) where blind_id = $1 and membre_id = $2', [r.blind_id, r.membre_id, r.essais.slice(0, k + 1), today()]);
      }
      // Les deux comptes par défaut : Yvan et Céline (le code secret se choisit à la première entrée)
      if (!(await one('select 1 from bulle_couples limit 1'))) {
        const c = await one("insert into bulle_couples (code) values ('BULLE-YC') returning id");
        for (const [nom, emoji] of COMPTES) await q("insert into bulle_membres (couple_id, nom, emoji, pin_hash) values ($1, $2, $3, '')", [c.id, nom, emoji]);
      }
    },
    async profils() {
      return (await all("select nom, emoji, pin_hash <> '' as pin from bulle_membres where couple_id = (select id from bulle_couples order by created_at limit 1) order by created_at"))
        .map(m => ({ ...m, titre: TITRES[m.nom] || '' }));
    },
    async entrer({ nom, pin }) {
      pin = checkPin(pin);
      const m = await one('select m.* from bulle_membres m where m.couple_id = (select id from bulle_couples order by created_at limit 1) and m.nom = $1', [txt(nom, 20)]);
      if (!m) throw new Refus('Compte inconnu');
      if (tropEssais(m.id)) throw new Refus('Trop d’essais, réessaie dans 10 minutes');
      if (!m.pin_hash) await q('update bulle_membres set pin_hash = $2 where id = $1', [m.id, hash(m.couple_id + pin)]);
      else if (m.pin_hash !== hash(m.couple_id + pin)) { echec(m.id); throw new Refus('Code secret incorrect'); }
      return { token: await appareil(m.id) };
    },

    // ---------- Entrée dans la bulle ----------
    async creer({ nom, pin, emoji }) {
      nom = txt(nom, 20); pin = checkPin(pin); if (!nom) throw new Refus('Ton prénom ?');
      let c; for (let i = 0; i < 8 && !c; i++) c = await one('insert into bulle_couples (code) values ($1) on conflict (code) do nothing returning *', [nouveauCode()]);
      const m = await one('insert into bulle_membres (couple_id, nom, emoji, pin_hash) values ($1, $2, $3, $4) returning id', [c.id, nom, txt(emoji, 8) || '🙂', hash(c.id + pin)]);
      return { token: await appareil(m.id), code: c.code };
    },
    async rejoindre({ code, nom, pin, emoji }) {
      const c = await one('select * from bulle_couples where code = $1', [normCode(code)]);
      if (!c) throw new Refus('Code inconnu');
      nom = txt(nom, 20); pin = checkPin(pin); if (!nom) throw new Refus('Ton prénom ?');
      const membres = await all('select * from bulle_membres where couple_id = $1', [c.id]);
      const deja = membres.find(m => m.nom.toLowerCase() === nom.toLowerCase());
      if (deja) {   // même personne sur un nouvel appareil
        if (tropEssais(deja.id)) throw new Refus('Trop d’essais, réessaie dans 10 minutes');
        if (deja.pin_hash !== hash(c.id + pin)) { echec(deja.id); throw new Refus('Code PIN incorrect'); }
        return { token: await appareil(deja.id), code: c.code };
      }
      if (membres.length >= 2) throw new Refus('Cette bulle a déjà ses deux membres');
      const m = await one('insert into bulle_membres (couple_id, nom, emoji, pin_hash) values ($1, $2, $3, $4) returning id', [c.id, nom, txt(emoji, 8) || '🙂', hash(c.id + pin)]);
      return { token: await appareil(m.id), code: c.code };
    },
    async qui(token) {
      if (!token) return null;
      return one('select m.* from bulle_appareils a join bulle_membres m on m.id = a.membre_id where a.token_hash = $1', [hash(token)]);
    },

    // ---------- Accueil : tout ce qu'il faut pour l'écran « Aujourd'hui » ----------
    async accueil(moi) {
      const j = today(), c = await one('select id, code, nom, depuis::text, retrouvailles from bulle_couples where id = $1', [moi.couple_id]), lui = await autre(moi);
      const ids = lui ? [moi.id, lui.id] : [moi.id];
      const reps = await all('select membre_id, texte from bulle_reponses where jour = $1 and membre_id = any($2)', [j, ids]);
      const mienne = reps.find(r => r.membre_id === moi.id), sienne = lui && reps.find(r => r.membre_id === lui.id);
      const hum = await all('select membre_id, emoji, mot from bulle_humeurs where jour = $1 and membre_id = any($2)', [j, ids]);
      const mots = await all(`select id, auteur_id = $2 as de_moi, texte, ouvrir_le::text, lu, created_at from bulle_mots
        where couple_id = $1 order by created_at desc limit 30`, [c.id, moi.id]);
      // Série : jours consécutifs où les DEUX ont répondu à la question (aujourd'hui compte s'il est complet)
      let serie = 0;
      if (lui) {
        const jours = new Set((await all(`select jour::text from bulle_reponses where membre_id = any($1) group by jour having count(*) = 2 order by jour desc limit 400`, [ids])).map(r => r.jour));
        let d = jours.has(j) ? j : veille(j);
        while (jours.has(d)) { serie++; d = veille(d); }
      }
      const prochain = await one('select id, debut::text, fin::text, titre from bulle_evenements where couple_id = $1 and fin >= $2 order by debut limit 1', [c.id, j]);
      const dp = await one('select etat, donneur, indice from bulle_duo where couple_id = $1 order by created_at desc limit 1', [c.id]);
      const rp = await one('select etat from bulle_rpg where couple_id = $1', [c.id]);
      const rpg = !(await this.rpgAcces(moi)) ? { cache: true } : rp?.etat?.combat ? { a_moi: !rp.etat.combat.choix?.[await this.roleDe(moi)] } : null;
      const duo = dp && { etat: dp.etat, donneur_moi: dp.donneur === moi.id, a_moi: dp.etat === 'jeu' && (dp.donneur === moi.id ? !dp.indice : !!dp.indice) };
      // dernière action de l'autre, par onglet (pour les pastilles)
      const activite = lui ? await one(`select
        greatest((select max(created_at) from bulle_reponses where membre_id = $1), (select max(a) from bulle_humeurs where membre_id = $1), (select max(created_at) from bulle_mots where auteur_id = $1)) as jour,
        greatest((select max(fini_a) from bulle_wordle where membre_id = $1), (select max(fini_a) from bulle_culture where membre_id = $1), (select max(created_at) from bulle_blind where auteur_id = $1),
          (select max(fini_a) from bulle_blind_rep where membre_id = $1), (select max(updated_at) from bulle_duo where couple_id = $2 and histo -> -1 ->> 'par' = $1::text), (select updated_at from bulle_rpg where couple_id = $2 and dernier = $1), (select max(fini_a) from bulle_semantix where membre_id = $1)) as jeux,
        greatest((select max(created_at) from bulle_avoir where auteur_id = $1), (select max(a) from bulle_avoir_note where membre_id = $1)) as avoir,
        (select max(updated_at) from bulle_evenements where couple_id = $2 and coalesce(modifie_par, auteur_id) = $1) as nous`, [lui.id, c.id]) : {};
      const hasard = await one("select id, titre, genre from bulle_avoir where couple_id = $1 and statut = 'a_voir' order by random() limit 1", [c.id]);
      return {
        jour: j,
        couple: { code: c.code, nom: c.nom, depuis: c.depuis, retrouvailles: c.retrouvailles },
        moi: { id: moi.id, nom: moi.nom, emoji: moi.emoji },
        lui: lui ? { id: lui.id, nom: lui.nom, emoji: lui.emoji } : null,
        question: { texte: questionDuJour(j), mienne: mienne?.texte || null, sienne: mienne ? (sienne?.texte || null) : (sienne ? '🔒' : null) },
        humeurs: { moi: hum.find(h => h.membre_id === moi.id) || null, lui: lui && hum.find(h => h.membre_id === lui.id) || null },
        mots: mots.map(m => (!m.de_moi && m.ouvrir_le && m.ouvrir_le > j)
          ? { id: m.id, de_moi: false, scelle: true, ouvrir_le: m.ouvrir_le } : m),
        serie,
        hasard, prochain, duo, rpg, activite,
        jeux: await this.jeuxEnAttente(moi),
      };
    },
    async repondre(moi, { texte }) {
      texte = txt(texte, 1000); if (!texte) throw new Refus('Écris quelque chose 🙂');
      const neuf = !(await one('select 1 from bulle_reponses where membre_id = $1 and jour = $2', [moi.id, today()]));
      await q('insert into bulle_reponses (membre_id, jour, texte) values ($1, $2, $3) on conflict (membre_id, jour) do update set texte = excluded.texte', [moi.id, today(), texte]);
      if (neuf) { const lui = await autre(moi), sienne = lui && await one('select 1 from bulle_reponses where membre_id = $1 and jour = $2', [lui.id, today()]);
        await notifier(lui, 'question', `${moi.emoji} ${moi.nom} a répondu`, sienne ? 'Sa réponse à la question du jour est visible.' : 'Réponds à ton tour pour découvrir sa réponse.'); }
      return true;
    },
    async historique(moi) {   // les questions passées, avec les deux réponses
      const lui = await autre(moi);
      const rows = await all(`select jour::text, membre_id, texte from bulle_reponses where membre_id = any($1) and jour < $2 order by jour desc limit 200`, [[moi.id, lui?.id].filter(Boolean), today()]);
      const parJour = new Map();
      for (const r of rows) { const e = parJour.get(r.jour) || parJour.set(r.jour, { jour: r.jour, question: questionDuJour(r.jour) }).get(r.jour); e[r.membre_id === moi.id ? 'moi' : 'lui'] = r.texte; }
      return [...parJour.values()];
    },
    async humeur(moi, { emoji, mot }) {
      emoji = txt(emoji, 8); if (!emoji) throw new Refus('Choisis une humeur');
      await q('insert into bulle_humeurs (membre_id, jour, emoji, mot) values ($1, $2, $3, $4) on conflict (membre_id, jour) do update set emoji = excluded.emoji, mot = excluded.mot, a = now()', [moi.id, today(), emoji, txt(mot, 30)]);
      return true;
    },
    async humeursMois(moi, { mois }) {   // calendrier des humeurs ('2026-12')
      mois = /^\d{4}-\d{2}$/.test(String(mois)) ? mois : today().slice(0, 7);
      const lui = await autre(moi);
      const rows = await all(`select jour::text, membre_id, emoji, mot from bulle_humeurs where membre_id = any($1) and to_char(jour, 'YYYY-MM') = $2`, [[moi.id, lui?.id].filter(Boolean), mois]);
      return rows.map(r => ({ jour: r.jour, qui: r.membre_id === moi.id ? 'moi' : 'lui', emoji: r.emoji, mot: r.mot }));
    },
    async mot(moi, { texte, ouvrir_le }) {
      texte = txt(texte, 1000); if (!texte) throw new Refus('Le mot est vide');
      const ouv = okJour(ouvrir_le) && okJour(ouvrir_le) > today() ? okJour(ouvrir_le) : null;
      await q('insert into bulle_mots (couple_id, auteur_id, texte, ouvrir_le) values ($1, $2, $3, $4)', [moi.couple_id, moi.id, texte, ouv]);
      await prevenir(moi, 'mot', `💌 Un petit mot de ${moi.nom}`, ouv ? `Il est scellé jusqu’au ${new Date(ouv + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.` : 'Viens le lire !');
      return true;
    },
    async reglages(moi, { nom, depuis, retrouvailles, emoji }) {
      if (nom !== undefined) await q('update bulle_couples set nom = $2 where id = $1', [moi.couple_id, txt(nom, 30) || 'Pour nous']);
      if (depuis !== undefined) await q('update bulle_couples set depuis = $2 where id = $1', [moi.couple_id, okJour(depuis)]);
      if (retrouvailles !== undefined) await q('update bulle_couples set retrouvailles = $2 where id = $1', [moi.couple_id, retrouvailles && !isNaN(Date.parse(retrouvailles)) ? new Date(retrouvailles) : null]);
      if (emoji !== undefined) await q('update bulle_membres set emoji = $2 where id = $1', [moi.id, txt(emoji, 8) || '🙂']);
      return true;
    },

    // ---------- Wordle du jour ----------
    // ---------- Le mot secret (façon Cémantix) ----------
    async semEtat(moi) {
      const m = modele(); if (!m) return { dispo: false };
      const j = today(), lui = await autre(moi);
      const moiR = await one('select * from bulle_semantix where membre_id = $1 and jour = $2', [moi.id, j]);
      const luiR = lui && await one('select * from bulle_semantix where membre_id = $1 and jour = $2', [lui.id, j]);
      const essais = moiR?.essais || [], trouve = !!moiR?.trouve, lEss = luiR?.essais || [];
      const meilleur = l => l.reduce((b, x) => !b || x.temp > b.temp ? x : b, null);
      return { dispo: true, jour: j, essais, trouve, indices: moiR?.indices || 0, mot: trouve ? m.motDuJour(j) : null,
        lui: lui ? { nom: lui.nom, n: lEss.length, meilleure: meilleur(lEss)?.temp ?? null, meilleurRang: meilleur(lEss)?.rang ?? null, trouve: !!luiR?.trouve, essais: trouve && luiR?.trouve ? lEss : null } : null,
        hier: await (async () => { const h = new Date(Date.parse(j + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10); return m.motDuJour(h); })() };
    },
    async semEssai(moi, { mot }) {
      const m = modele(); if (!m) throw new Refus('Le mot secret n’est pas encore installé');
      const j = today(), r = m.essai(j, mot); if (!r) throw new Refus(`Je ne connais pas « ${txt(mot, 30)} ». Essaie au singulier, ou les verbes à l’infinitif.`);
      const row = await one('select * from bulle_semantix where membre_id = $1 and jour = $2', [moi.id, j]);
      const essais = row?.essais || []; if (row?.trouve) return { ...(await this.semEtat(moi)), dernier: r };
      const deja = essais.find(x => x.mot === r.mot);
      const n = { ...r, n: deja ? deja.n : essais.length + 1, a: new Date(now()).toISOString() };
      const liste = deja ? essais : [...essais, n];
      await q(`insert into bulle_semantix (membre_id, jour, essais, trouve, fini_a) values ($1, $2, $3, $4, $5)
        on conflict (membre_id, jour) do update set essais = excluded.essais, trouve = excluded.trouve, fini_a = coalesce(bulle_semantix.fini_a, excluded.fini_a)`,
        [moi.id, j, JSON.stringify(liste), r.trouve, r.trouve ? new Date(now()) : null]);
      if (r.trouve) await prevenir(moi, 'jeux', `🌡️ ${moi.nom} a trouvé le mot secret !`, `En ${liste.length} essai${liste.length > 1 ? 's' : ''}. À toi !`, 'jeux');
      return { ...(await this.semEtat(moi)), dernier: { ...n, deja: !!deja } };
    },
    async semIndice(moi) {
      const m = modele(); if (!m) throw new Refus('Indisponible');
      const j = today(), row = await one('select * from bulle_semantix where membre_id = $1 and jour = $2', [moi.id, j]);
      if (row?.trouve) throw new Refus('Tu as déjà trouvé !');
      const best = (row?.essais || []).reduce((b, x) => Math.max(b, x.rang || 0), 0), ind = m.indice(j, best);
      const essais = row?.essais || [];
      if (!essais.find(x => x.mot === ind.mot)) essais.push({ ...ind, n: essais.length + 1, indice: true, a: new Date(now()).toISOString() });
      await q(`insert into bulle_semantix (membre_id, jour, essais, indices) values ($1, $2, $3, 1)
        on conflict (membre_id, jour) do update set essais = excluded.essais, indices = bulle_semantix.indices + 1`, [moi.id, j, JSON.stringify(essais)]);
      return { ...(await this.semEtat(moi)), dernier: { ...ind, indice: true } };
    },
    async wordle(moi) {
      const j = today(), mot = motDuJour(moi.couple_id, j), lui = await autre(moi);
      const r = await one('select essais, fini, gagne from bulle_wordle where membre_id = $1 and jour = $2', [moi.id, j]) || { essais: [], fini: false, gagne: false };
      const s = lui && await one('select essais, fini, gagne from bulle_wordle where membre_id = $1 and jour = $2', [lui.id, j]);
      return {
        jour: j, essais: r.essais.map(e => ({ mot: e, c: couleurs(e, mot) })), fini: r.fini, gagne: r.gagne,
        mot: r.fini ? mot : null,
        // la grille de l'autre : seulement les couleurs, et seulement une fois sa propre partie finie
        lui: s ? { fini: s.fini, gagne: s.gagne, nb: s.essais.length, grille: r.fini ? s.essais.map(e => couleurs(e, mot)) : null } : null,
      };
    },
    async wordleEssai(moi, { mot: essai }) {
      essai = String(essai || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
      if (!/^[A-Z]{5}$/.test(essai)) throw new Refus('5 lettres, sans chiffres');
      const j = today(), mot = motDuJour(moi.couple_id, j);
      const r = await one('select essais, fini from bulle_wordle where membre_id = $1 and jour = $2', [moi.id, j]) || { essais: [], fini: false };
      if (r.fini) throw new Refus('Partie terminée, reviens demain !');
      const essais = [...r.essais, essai], gagne = essai === mot, fini = gagne || essais.length >= 6;
      await q(`insert into bulle_wordle (membre_id, jour, essais, fini, gagne) values ($1, $2, $3, $4, $5)
        on conflict (membre_id, jour) do update set essais = $3, fini = $4, gagne = $5`, [moi.id, j, essais, fini, gagne]);
      if (fini) await q('update bulle_wordle set fini_a = $3 where membre_id = $1 and jour = $2', [moi.id, j, new Date(now())]);
      if (fini) { const lui = await autre(moi), s = lui && await one('select fini from bulle_wordle where membre_id = $1 and jour = $2', [lui.id, j]);
        if (lui && !s?.fini) await notifier(lui, 'jeux', `🟩 ${moi.nom} a fini le mot du jour`, gagne ? `Trouvé en ${essais.length} essai${essais.length > 1 ? 's' : ''}. À toi !` : 'Pas trouvé… À toi de faire mieux !', 'jeux'); }
      return this.wordle(moi);
    },

    // ---------- Quiz de culture générale du jour ----------
    async culture(moi) {
      const j = today(), qs = quizDuJour(j), lui = await autre(moi);
      const rep = async id => ((await one('select reponses from bulle_culture where membre_id = $1 and jour = $2', [id, j]))?.reponses) || Array(NB_QUIZ).fill(-1);
      const mes = await rep(moi.id), siennes = lui ? await rep(lui.id) : null, fini = mes.every(r => r >= 0);
      const score = r => r.filter((x, i) => x === qs[i].bonne).length;
      return { jour: j, fini, score: score(mes),
        questions: qs.map((q, i) => ({ question: q.question, categorie: q.categorie, choix: q.choix, rep: mes[i] >= 0 ? mes[i] : null, bonne: mes[i] >= 0 ? q.bonne : null,
          lui: fini && siennes && siennes[i] >= 0 ? siennes[i] : null })),
        lui: lui ? { fini: siennes.every(r => r >= 0), nb: siennes.filter(r => r >= 0).length, score: fini ? score(siennes) : null } : null };
    },
    async cultureRepondre(moi, { i, choix }) {
      const j = today(), qs = quizDuJour(j); i = +i; choix = +choix;
      if (!(i >= 0 && i < qs.length) || !(choix >= 0 && choix < 4)) throw new Refus('Réponse invalide');
      await q('insert into bulle_culture (membre_id, jour, reponses) values ($1, $2, $3) on conflict do nothing', [moi.id, j, Array(NB_QUIZ).fill(-1)]);
      const r = await one(`update bulle_culture set reponses[$3] = $4 where membre_id = $1 and jour = $2 and reponses[$3] = -1 returning reponses`, [moi.id, j, i + 1, choix]);
      if (!r) throw new Refus('Déjà répondu');
      if (choix === qs[i].bonne) await q('update bulle_culture set justes = justes + 1 where membre_id = $1 and jour = $2', [moi.id, j]);
      if (r.reponses.every(x => x >= 0)) await q('update bulle_culture set fini_a = $3 where membre_id = $1 and jour = $2', [moi.id, j, new Date(now())]);
      return { correct: choix === qs[i].bonne, bonne: qs[i].bonne };
    },

    // ---------- Blind test ----------
    async blindCreer(moi, { deezer_id, titre, artiste, pochette, indice, instru }) {
      deezer_id = Math.floor(+deezer_id); if (!(deezer_id > 0)) throw new Refus('Choisis un morceau');
      titre = txt(titre, 150); artiste = txt(artiste, 150); if (!titre || !artiste) throw new Refus('Morceau incomplet');
      const p = /^https:\/\/[a-z0-9.-]*dzcdn\.net\//.test(String(pochette)) ? String(pochette).slice(0, 300) : '';
      await q('insert into bulle_blind (couple_id, auteur_id, deezer_id, titre, artiste, pochette, indice, instru) values ($1, $2, $3, $4, $5, $6, $7, $8)', [moi.couple_id, moi.id, deezer_id, titre, artiste, p, txt(indice, 120), !!instru]);
      await prevenir(moi, 'jeux', `🎧 ${moi.nom} t’envoie un blind test`, 'Devine le morceau en 3 essais.', 'jeux');
      return true;
    },
    async blindListe(moi) {
      const rows = await all(`select b.*, r.essais, r.trouve, r.fini, r2.essais as essais_lui, r2.trouve as trouve_lui, r2.fini as fini_lui
        from bulle_blind b left join bulle_blind_rep r on r.blind_id = b.id and r.membre_id = $2
        left join bulle_blind_rep r2 on r2.blind_id = b.id and r2.membre_id <> $2
        where b.couple_id = $1 order by b.created_at desc limit 200`, [moi.couple_id, moi.id]);
      return rows.map(b => {
        const mien = b.auteur_id === moi.id, fini = mien || !!b.fini;
        return { id: b.id, de_moi: mien, deezer_id: b.deezer_id, indice: b.indice, instru: b.instru, created_at: b.created_at,
          titre: fini ? b.titre : null, artiste: fini ? b.artiste : null, pochette: fini ? b.pochette : null,
          essais: mien ? (b.essais_lui || []) : (b.essais || []), trouve: mien ? b.trouve_lui : b.trouve, fini: mien ? b.fini_lui : b.fini };
      });
    },
    async blindDeviner(moi, { id, essai }) {
      const b = await one('select * from bulle_blind where id = $1 and couple_id = $2', [id, moi.couple_id]);
      if (!b) throw new Refus('Morceau introuvable');
      if (b.auteur_id === moi.id) throw new Refus('C’est toi qui l’as choisi 😄');
      essai = txt(essai, 150); if (!essai) throw new Refus('Tape un titre');
      const r = await one('select * from bulle_blind_rep where blind_id = $1 and membre_id = $2', [b.id, moi.id]) || { essais: [], fini: false };
      if (r.fini) throw new Refus('Déjà terminé');
      const trouve = proche(essai, b.titre), essais = [...r.essais, essai], fini = trouve || essais.length >= 3;
      await q(`insert into bulle_blind_rep (blind_id, membre_id, essais, trouve, fini) values ($1, $2, $3, $4, $5)
        on conflict (blind_id, membre_id) do update set essais = $3, trouve = $4, fini = $5`, [b.id, moi.id, essais, trouve, fini]);
      if (fini) await q('update bulle_blind_rep set fini_jour = $3, fini_a = $4 where blind_id = $1 and membre_id = $2', [b.id, moi.id, today(), new Date(now())]);
      return { trouve, fini, restants: 3 - essais.length, titre: fini ? b.titre : null, artiste: fini ? b.artiste : null, pochette: fini ? b.pochette : null };
    },
    async deezerId(moi, { id }) {   // seul le morceau d'un blind test de la bulle peut être écouté
      const b = await one('select deezer_id from bulle_blind where id = $1 and couple_id = $2', [id, moi.couple_id]);
      if (!b) throw new Refus('Morceau introuvable');
      return b.deezer_id;
    },

    // ---------- Souvenirs ----------
    async souvenirCreer(moi, { jour, titre, texte, lieu, photo, taille = 0, lien }) {
      titre = txt(titre, 80); if (!titre) throw new Refus('Donne un titre au souvenir');
      lien = txt(lien, 500);
      if (lien && !/^https:\/\/[^\s<>"']+$/.test(lien)) throw new Refus('Le lien de la vidéo doit commencer par https://');
      const r = await one('insert into bulle_souvenirs (couple_id, auteur_id, jour, titre, texte, lieu, photo, taille, lien) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id', [moi.couple_id, moi.id, okJour(jour) || today(), titre, txt(texte, 2000), txt(lieu, 80), photo || null, taille | 0, lien]);
      return r.id;
    },
    async souvenirs(moi) {
      return all(`select s.id, s.jour::text, s.titre, s.texte, s.lieu, s.photo, s.lien, s.auteur_id = $2 as de_moi from bulle_souvenirs s
        where s.couple_id = $1 order by s.jour desc, s.created_at desc limit 500`, [moi.couple_id, moi.id]);
    },
    async souvenirSupprimer(moi, { id }) {
      const r = await one('delete from bulle_souvenirs where id = $1 and couple_id = $2 and auteur_id = $3 returning photo', [id, moi.couple_id, moi.id]);
      if (!r) throw new Refus('Seul l’auteur peut supprimer ce souvenir');
      return r.photo;
    },
    async stockage(moi) {   // place prise par les photos de la bulle, en octets
      const r = await one('select coalesce(sum(taille), 0)::bigint as n, count(photo)::int as photos from bulle_souvenirs where couple_id = $1', [moi.couple_id]);
      return { utilise: +r.n, photos: r.photos, quota: QUOTA_MO() * 1048576 };
    },
    async photoAutorisee(moi, nom) { return !!(await one('select 1 from bulle_souvenirs where couple_id = $1 and photo = $2', [moi.couple_id, nom])); },

    // ---------- Scores & jeux à faire ----------
    // ---------- À voir ensemble ----------
    async avoirListe(moi) {
      const lui = await autre(moi);
      const rows = await all(`select a.*, a.jour::text as jour, a.vu_le::text as vu_le, a.auteur_id = $2 as de_moi,
          n1.note as ma_note, n1.avis as mon_avis, n2.note as sa_note, n2.avis as son_avis
        from bulle_avoir a left join bulle_avoir_note n1 on n1.item_id = a.id and n1.membre_id = $2
        left join bulle_avoir_note n2 on n2.item_id = a.id and n2.membre_id = $3
        where a.couple_id = $1 order by a.created_at desc limit 500`, [moi.couple_id, moi.id, lui?.id || moi.id]);
      return rows.map(a => ({ id: a.id, titre: a.titre, genre: a.genre, lien: a.lien, statut: a.statut, jour: a.jour, vu_le: a.vu_le, de_moi: a.de_moi,
        ma_note: a.ma_note, mon_avis: a.mon_avis,
        // la note de l'autre reste cachée tant qu'on n'a pas noté soi-même
        sa_note: a.ma_note != null ? a.sa_note : (a.sa_note != null ? '🔒' : null), son_avis: a.ma_note != null ? a.son_avis : null }));
    },
    async avoirAjouter(moi, { titre, genre, lien }) {
      titre = txt(titre, 120); if (!titre) throw new Refus('Un titre ?');
      genre = GENRES.includes(genre) ? genre : 'autre'; lien = txt(lien, 500);
      if (lien && !/^https:\/\/[^\s<>"']+$/.test(lien)) throw new Refus('Le lien doit commencer par https://');
      const r = await one('insert into bulle_avoir (couple_id, auteur_id, titre, genre, lien, jour) values ($1, $2, $3, $4, $5, $6) returning id', [moi.couple_id, moi.id, titre, genre, lien, today()]);
      await prevenir(moi, 'avoir', `🍿 ${moi.nom} a ajouté « ${titre} »`, 'À faire ensemble.', 'avoir');
      return r.id;
    },
    async avoirStatut(moi, { id, statut }) {
      if (!['a_voir', 'en_cours', 'vu', 'a_refaire'].includes(statut)) throw new Refus('Statut inconnu');
      const r = await one('update bulle_avoir set statut = $3, vu_le = case when $3 in (\'vu\', \'a_refaire\') then coalesce(vu_le, $4::date) else null end where id = $1 and couple_id = $2 returning id', [id, moi.couple_id, statut, today()]);
      if (!r) throw new Refus('Introuvable');
      return true;
    },
    async avoirNoter(moi, { id, note, avis }) {
      note = Math.round(+note); if (!(note >= 1 && note <= 5)) throw new Refus('Une note de 1 à 5');
      const a = await one('select * from bulle_avoir where id = $1 and couple_id = $2', [id, moi.couple_id]);
      if (!a) throw new Refus('Introuvable');
      const neuf = !(await one('select 1 from bulle_avoir_note where item_id = $1 and membre_id = $2', [id, moi.id]));
      await q(`insert into bulle_avoir_note (item_id, membre_id, note, avis, jour, a) values ($1, $2, $3, $4, $5, $6)
        on conflict (item_id, membre_id) do update set note = $3, avis = $4`, [id, moi.id, note, txt(avis, 300), today(), new Date(now())]);
      if (neuf) await prevenir(moi, 'avoir', `⭐ ${moi.nom} a noté « ${a.titre} »`, 'Note à ton tour pour voir sa note.', 'avoir');
      return true;
    },
    async avoirSupprimer(moi, { id }) {
      const r = await one('delete from bulle_avoir where id = $1 and couple_id = $2 and auteur_id = $3 returning id', [id, moi.couple_id, moi.id]);
      if (!r) throw new Refus('Seul celui ou celle qui l’a ajouté peut le retirer');
      return true;
    },

    // ---------- Calendrier : nos moments ----------
    async evenements(moi, { mois } = {}) {   // ceux qui touchent le mois affiché, ou à venir + passés récents si pas de mois
      const champs = `e.id, e.debut::text, e.fin::text, e.titre, e.details, e.auteur_id = $2 as de_moi, (e.modifie_par is not null and e.modifie_par <> e.auteur_id) as modifie`;
      if (/^\d{4}-\d{2}$/.test(String(mois))) {
        const d = mois + '-01', f = new Date(Date.UTC(+mois.slice(0, 4), +mois.slice(5, 7), 0)).toISOString().slice(0, 10);
        return all(`select ${champs} from bulle_evenements e where e.couple_id = $1 and e.debut <= $4 and e.fin >= $3 order by e.debut`, [moi.couple_id, moi.id, d, f]);
      }
      const j = today();
      return {
        aVenir: await all(`select ${champs} from bulle_evenements e where e.couple_id = $1 and e.fin >= $3 order by e.debut limit 20`, [moi.couple_id, moi.id, j]),
        passes: await all(`select ${champs} from bulle_evenements e where e.couple_id = $1 and e.fin < $3 order by e.debut desc limit 60`, [moi.couple_id, moi.id, j]),
      };
    },
    async evenementEnregistrer(moi, { id, debut, fin, titre, details }) {
      debut = okJour(debut); fin = okJour(fin) || debut; titre = txt(titre, 100); details = txt(details, 3000);
      if (!debut) throw new Refus('Choisis une date');
      if (!titre) throw new Refus('Un titre ? (ex. « Céline à Paris »)');
      if (fin < debut) throw new Refus('La fin est avant le début');
      if ((Date.parse(fin) - Date.parse(debut)) / 864e5 > 92) throw new Refus('Trois mois au plus');
      const quand = debut === fin ? new Date(debut + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
        : `du ${new Date(debut + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} au ${new Date(fin + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
      if (id) {
        const r = await one('update bulle_evenements set debut = $3, fin = $4, titre = $5, details = $6, modifie_par = $7, updated_at = now() where id = $1 and couple_id = $2 returning id', [id, moi.couple_id, debut, fin, titre, details, moi.id]);
        if (!r) throw new Refus('Introuvable');
        await prevenir(moi, 'calendrier', `📅 ${moi.nom} a modifié « ${titre} »`, quand, 'nous');
        return r.id;
      }
      const r = await one('insert into bulle_evenements (couple_id, auteur_id, debut, fin, titre, details) values ($1, $2, $3, $4, $5, $6) returning id', [moi.couple_id, moi.id, debut, fin, titre, details]);
      await prevenir(moi, 'calendrier', `📅 ${moi.nom} a ajouté « ${titre} »`, quand, 'nous');
      return r.id;
    },
    async evenementSupprimer(moi, { id }) {
      const r = await one('delete from bulle_evenements where id = $1 and couple_id = $2 returning id', [id, moi.couple_id]);
      if (!r) throw new Refus('Introuvable');
      return true;
    },

    // ---------- Notifications ----------
    async cleVapid(gen) {   // clés du serveur, créées une fois et gardées en base
      let pub = await one("select valeur from bulle_cles where nom = 'vapid_public'"), priv = await one("select valeur from bulle_cles where nom = 'vapid_prive'");
      if (!pub || !priv) {
        if (!gen) return null;
        const k = gen();
        await q("insert into bulle_cles values ('vapid_public', $1), ('vapid_prive', $2) on conflict (nom) do update set valeur = excluded.valeur", [k.publicKey, k.privateKey]);
        return { publicKey: k.publicKey, privateKey: k.privateKey };
      }
      return { publicKey: pub.valeur, privateKey: priv.valeur };
    },
    async notifsReglages(moi) {
      const n = await one('select count(*)::int as n from bulle_push where membre_id = $1', [moi.id]);
      return { types: Object.entries(NOTIFS).map(([k, v]) => ({ cle: k, nom: v.nom, actif: prefs(moi)[k] })), appareils: n.n };
    },
    async notifsChanger(moi, { cle, actif }) {
      if (!NOTIFS[cle]) throw new Refus('Réglage inconnu');
      await q("update bulle_membres set notifs = notifs || jsonb_build_object($2::text, $3::boolean) where id = $1", [moi.id, cle, !!actif]);
      return true;
    },
    async pushAbonner(moi, { abonnement }) {
      const a = abonnement || {}, ep = String(a.endpoint || '');
      if (!/^https:\/\/[^\s]+$/.test(ep) || ep.length > 1000 || !a.keys?.p256dh || !a.keys?.auth) throw new Refus('Abonnement illisible');
      await q('insert into bulle_push (endpoint, membre_id, cles) values ($1, $2, $3) on conflict (endpoint) do update set membre_id = $2, cles = $3',
        [ep, moi.id, JSON.stringify({ p256dh: String(a.keys.p256dh).slice(0, 200), auth: String(a.keys.auth).slice(0, 100) })]);
      return true;
    },
    async pushDesabonner(moi, { endpoint }) { await q('delete from bulle_push where endpoint = $1 and membre_id = $2', [String(endpoint || ''), moi.id]); return true; },
    async pushTest(moi) {
      const n = await notifier({ ...moi, notifs: {} }, 'question', '⚜ Pour nous', 'Les notifications marchent sur cet appareil !');
      if (!n) throw new Refus('Aucun appareil abonné : active d’abord les notifications');
      return n;
    },
    // Appelé chaque minute par le serveur : rappel du soir et mots scellés qui s'ouvrent
    // ---------- La Chronique (jeu de rôle coopératif) ----------
    // Céline (druide guérisseuse) est la druide, Yvan le paladin ; pour d'autres prénoms, le premier compte créé est le paladin
    async roleDe(m) {
      if (TITRES[m.nom]) return /druide/i.test(TITRES[m.nom]) ? 'druide' : 'paladin';
      const l = await all('select id from bulle_membres where couple_id = $1 order by created_at, id', [m.couple_id]);
      return l[0]?.id === m.id ? 'paladin' : 'druide';
    },
    // Accès : verrouillée pour Céline tant que l'accès n'est pas ouvert (elle devra trouver un mot de passe)
    async rpgAcces(moi) {
      if (!/druide/i.test(TITRES[moi.nom] || '')) return true;
      return !!(await one('select ouvert from bulle_rpg where couple_id = $1', [moi.couple_id]))?.ouvert;
    },
    async rpgSceau(moi) { return (await this.rpgAcces(moi)) ? { ouvert: true } : { ouvert: false, ...RPG.SCEAU }; },
    async rpgDebloquer(moi, { code }) {
      if (String(code || '').replace(/\D/g, '') !== RPG.CODE_SCEAU) throw new Refus('Le sceau ne cède pas… Ce n’est pas le bon code.');
      await q("insert into bulle_rpg (couple_id, etat, ouvert) values ($1, $2, true) on conflict (couple_id) do update set ouvert = true", [moi.couple_id, JSON.stringify(RPG.nouvelleAventure())]);
      await prevenir(moi, 'jeux', '🔓 Le sceau est brisé !', `${moi.nom} a résolu l’énigme : la Chronique est ouverte.`, 'jeux');
      return { ouvert: true };
    },
    async rpgEtat(moi) {
      if (!(await this.rpgAcces(moi))) throw new Refus('Ce jeu est encore scellé…');
      let r = await one('select * from bulle_rpg where couple_id = $1', [moi.couple_id]);
      if (!r) { await q('insert into bulle_rpg (couple_id, etat) values ($1, $2) on conflict do nothing', [moi.couple_id, JSON.stringify(RPG.nouvelleAventure())]); r = await one('select * from bulle_rpg where couple_id = $1', [moi.couple_id]); }
      const a = r.etat, role = await this.roleDe(moi), ch = RPG.CHAPITRES[a.chapitre];
      a.inv ||= JSON.parse(JSON.stringify(RPG.INVENTAIRE)); a.or ??= 0;
      if (a.inv.paladin?.recipient) { a.inv.paladin.calice = a.inv.paladin.recipient; delete a.inv.paladin.recipient; }
      const dernierFini = RPG.CHAPITRES[(a.fini || []).slice(-1)[0]];
      return { role, a, chapitre: ch ? { titre: ch.titre, recit: ch.recit, avant: ch.avant, ennemis: (ch.ennemis || []).map(x => x.nom) } : null, suite: !ch, apres: dernierFini?.apres || null,
        histoire: RPG.CHAPITRES.map((x, i) => ({ titre: x.titre, recit: x.recit, resume: x.resume, fait: (a.fini || []).includes(i), actuel: i === a.chapitre })).filter(x => x.fait || x.actuel), nomsObjets: RPG.NOMS_OBJETS,
        actions: { [role]: RPG.actionsPour(a, role) }, lieu: a.combat ? (a.combat.duel ? 'duel' : 'embuscade') : a.fouille ? 'embuscade' : ch ? ch.lieu : dernierFini?.lieuApres || 'camp', recharge: a.recharge || {}, heros: Object.fromEntries(['paladin', 'druide'].map(k => [k, { ...RPG.HEROS[k], ...RPG.statsHeros(k, a.heros[k]), ...a.heros[k], xpNiveau: RPG.XP_NIVEAU(a.heros[k].niveau) }])),
        confiance: a.confiance ?? 10, seuilCombinee: RPG.SEUIL_COMBINEE,
        fouille: a.fouille && !a.combat ? { restantes: a.fouille.restantes, faits: a.fouille.faits, lieux: Object.fromEntries(Object.entries(RPG.FOUILLE).map(([k, x]) => [k, { nom: x.nom, pos: x.pos, epreuve: x.epreuve?.txt || null }])) } : null,
        camp: a.camp && !a.combat && !a.fouille ? { nuit: a.camp.nuit, moiChoisi: !!a.camp.choix?.[role], luiChoisi: !!a.camp.choix?.[role === 'paladin' ? 'druide' : 'paladin'], faiteAujourdhui: a.camp.jour === today(),
          activites: RPG.ACTIVITES[role], question: RPG.QUESTIONS_FEU[a.camp.nuit % RPG.QUESTIONS_FEU.length], journal: a.camp.journal || [] } : null,
        choisi: !!a.combat?.choix?.[role], attendLautre: !!a.combat && !!a.combat.choix?.[role] && !a.combat.choix?.[role === 'paladin' ? 'druide' : 'paladin'] };
    },
    async rpgCommencer(moi) {
      const r = await this.rpgEtat(moi), a = r.a;
      if (a.combat) throw new Refus('Le combat est déjà lancé');
      if (!RPG.CHAPITRES[a.chapitre]) throw new Refus('La suite de l’histoire n’est pas encore écrite');
      RPG.lancerCombat(a);
      await q('update bulle_rpg set etat = $2, dernier = $3, updated_at = now() where couple_id = $1', [moi.couple_id, JSON.stringify(a), moi.id]);
      await prevenir(moi, 'jeux', '⚔️ Embuscade !', `${moi.nom} a engagé le combat dans la Chronique. À toi de jouer !`, 'jeux');
      return this.rpgEtat(moi);
    },
    async rpgFouiller(moi, { lieu }) {
      const r = await this.rpgEtat(moi), a = r.a; if (!a.fouille || a.combat) throw new Refus('Rien à fouiller maintenant');
      const res = RPG.fouiller(a, r.role, lieu, Math.random); if (res.refus) throw new Refus(res.refus);
      a.log = [...(a.log || []), { t: 'fouille', role: r.role, ...res, a: new Date(now()).toISOString() }].slice(-60);
      await q('update bulle_rpg set etat = $2, dernier = $3, updated_at = now() where couple_id = $1', [moi.couple_id, JSON.stringify(a), moi.id]);
      return { ...(await this.rpgEtat(moi)), resultat: res };
    },
    async rpgContinuer(moi) {
      const r = await this.rpgEtat(moi), a = r.a; if (!a.fouille) return r;
      a.fouille = null; await q('update bulle_rpg set etat = $2, dernier = $3, updated_at = now() where couple_id = $1', [moi.couple_id, JSON.stringify(a), moi.id]);
      await prevenir(moi, 'jeux', '⚔️ On reprend la route', `${moi.nom} a fini de fouiller l’embuscade.`, 'jeux');
      return this.rpgEtat(moi);
    },
    async rpgCamp(moi, { activite, vote }) {
      const r = await this.rpgEtat(moi), a = r.a, c = a.camp, role = r.role; if (!c || a.combat || a.fouille) throw new Refus('Pas de camp ce soir');
      if (c.jour === today()) throw new Refus('Vous avez déjà passé la nuit aujourd’hui : revenez demain soir.');
      if (!RPG.ACTIVITES[role][activite]) throw new Refus('Activité inconnue');
      const qf = RPG.QUESTIONS_FEU[c.nuit % RPG.QUESTIONS_FEU.length], v = parseInt(vote, 10); if (!(v >= 0 && v < qf.o.length)) throw new Refus('Choisis une réponse');
      c.choix = { ...(c.choix || {}), [role]: activite }; c.vote = { ...(c.vote || {}), [role]: v };
      let lignes = null;
      if (c.choix.paladin && c.choix.druide) { lignes = RPG.nuitAuCamp(a, Math.random); c.jour = today();
        await prevenir(moi, 'jeux', '🔥 La nuit au camp est passée', 'Découvre ce qui s’est passé autour du feu.', 'jeux'); }
      else await prevenir(moi, 'jeux', `🔥 ${moi.nom} a choisi sa soirée au camp`, 'Choisis la tienne pour faire passer la nuit.', 'jeux');
      await q('update bulle_rpg set etat = $2, dernier = $3, updated_at = now() where couple_id = $1', [moi.couple_id, JSON.stringify(a), moi.id]);
      return { ...(await this.rpgEtat(moi)), lignes };
    },
    async rpgAgir(moi, { action, cible }) {
      const r = await this.rpgEtat(moi), a = r.a, role = r.role, c = a.combat;
      if (!c) throw new Refus('Pas de combat en cours');
      if (!RPG.actionsPour(a, role)[action]) throw new Refus('Action inconnue');
      if (c.pv[role] <= 0 && action !== 'soigner') { /* héros à terre : son tour passe */ }
      c.choix[role] = { action, cible: cible == null ? null : String(cible).match(/^\d+$/) ? +cible : cible };
      const autreRole = role === 'paladin' ? 'druide' : 'paladin';
      if (c.pv[autreRole] <= 0) c.choix[autreRole] = { action: autreRole === 'paladin' ? 'bouclier' : 'soigner', cible: null };
      if (c.pv[role] <= 0) c.choix[role] = { action: role === 'paladin' ? 'bouclier' : 'soigner', cible: null };
      let lignes = null;
      if (c.choix.paladin && c.choix.druide) {
        lignes = RPG.resoudre(a, Math.random); a.tour = (a.tour || 0) + 1;
        a.log = [...(a.log || []), { t: 'tour', n: a.tour, lignes, a: new Date(now()).toISOString() }].slice(-60);
        await prevenir(moi, 'jeux', a.fin === 'victoire' ? '⚔️ Victoire !' : a.fin === 'duel' ? '🌙 Le duel est fini' : a.fin === 'defaite' ? '⚔️ Défaite…' : '⚔️ Le tour est joué', a.fin ? 'Ouvre la Chronique pour voir la fin du combat.' : 'Les dés ont parlé. À toi de choisir ta prochaine action.', 'jeux');
      } else await prevenir(moi, 'jeux', `⚔️ ${moi.nom} a choisi son action`, 'Choisis la tienne pour lancer les dés.', 'jeux');
      await q('update bulle_rpg set etat = $2, dernier = $3, updated_at = now() where couple_id = $1', [moi.couple_id, JSON.stringify(a), moi.id]);
      return { ...(await this.rpgEtat(moi)), lignes };
    },

    // ---------- Duo d'espions (coopératif, façon Codenames Duo) ----------
    async duoEtat(moi) {
      const p = await one('select * from bulle_duo where couple_id = $1 order by created_at desc limit 1', [moi.couple_id]);
      if (!p) return null;
      const lui = await autre(moi), maCle = p.cles[moi.id] || [], saCle = lui ? p.cles[lui.id] || [] : [];
      const verts = new Set(p.revel.filter(r => r.c === 'V').map(r => r.i));
      const total = new Set([...maCle.keys()].filter(i => maCle[i] === 'V' || saCle[i] === 'V')).size;
      const fini = p.etat !== 'jeu';
      const anciennes = await all(`select id, etat, tours, created_at, updated_at, revel, histo, mots from bulle_duo where couple_id = $1 and etat <> 'jeu' order by created_at desc limit 30`, [moi.couple_id]);
      const passees = anciennes.map(x => ({ id: x.id, etat: x.etat, le: x.updated_at, debut: x.created_at, indices: 9 - x.tours,
        agents: new Set(x.revel.filter(r => r.c === 'V').map(r => r.i)).size,
        histo: (x.histo || []).map(h => ({ ...h, par: undefined, par_moi: h.par === moi.id })) }));
      const bilan = await one(`select count(*) filter (where etat = 'gagne')::int as gagnees, count(*) filter (where etat = 'perdu')::int as perdues from bulle_duo where couple_id = $1`, [moi.couple_id]);
      return { passees, bilan, id: p.id, mots: p.mots, etat: p.etat, tours: p.tours, indice: p.indice, nombre: p.nombre,
        donneur_moi: p.donneur === moi.id, ma_cle: maCle, sa_cle: fini ? saCle : null,
        revel: p.revel.map(r => ({ i: r.i, c: r.c, par_moi: r.par === moi.id })),
        histo: (p.histo || []).map(h => ({ ...h, par: undefined, par_moi: h.par === moi.id })), trouves: verts.size, total,
        mes_verts_restants: maCle.filter((c, i) => c === 'V' && !verts.has(i)).length,
        ses_verts_restants: saCle.filter((c, i) => c === 'V' && !verts.has(i)).length };
    },
    async duoNouvelle(moi) {
      const lui = await autre(moi); if (!lui) throw new Refus('Il faut être deux');
      const melange = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const mots = melange(MOTS_DUO).slice(0, 25);
      // répartition officielle : VV×3, VG×5, VN×1, GV×5, NV×1, NN×1, NG×1, GN×1, GG×7 (moi / lui)
      const paires = melange([...Array(3).fill('VV'), ...Array(5).fill('VG'), 'VN', ...Array(5).fill('GV'), 'NV', 'NN', 'NG', 'GN', ...Array(7).fill('GG')]);
      const cles = { [moi.id]: paires.map(x => x[0]), [lui.id]: paires.map(x => x[1]) };
      await q("update bulle_duo set etat = 'abandon', updated_at = now() where couple_id = $1 and etat = 'jeu'", [moi.couple_id]);
      await q('insert into bulle_duo (couple_id, mots, cles, donneur) values ($1, $2, $3, $4)', [moi.couple_id, mots, JSON.stringify(cles), moi.id]);
      await prevenir(moi, 'jeux', `🕵️ ${moi.nom} lance une partie de Duo d’espions`, 'Une nouvelle grille vous attend.', 'jeux');
      return this.duoEtat(moi);
    },
    async duoIndice(moi, { mot, nombre }) {
      const p = await one("select * from bulle_duo where couple_id = $1 order by created_at desc limit 1", [moi.couple_id]);
      if (!p || p.etat !== 'jeu') throw new Refus('Pas de partie en cours');
      if (p.donneur !== moi.id || p.indice) throw new Refus('Ce n’est pas à toi de donner un indice');
      mot = txt(mot, 40); nombre = Math.max(0, Math.min(9, parseInt(nombre, 10) || 0));
      if (!mot || /\s/.test(mot)) throw new Refus('Un seul mot pour l’indice');
      if (p.mots.some(m => simple(m) === simple(mot))) throw new Refus('L’indice ne peut pas être un mot de la grille');
      await q("update bulle_duo set indice = $2, nombre = $3, histo = histo || $4::jsonb, updated_at = now() where id = $1", [p.id, mot, nombre, JSON.stringify([{ t: 'indice', par: moi.id, mot, nombre, a: new Date(now()).toISOString() }])]);
      await prevenir(moi, 'jeux', `🕵️ Indice de ${moi.nom} : ${mot} ${nombre}`, 'À toi de trouver les agents !', 'jeux');
      return this.duoEtat(moi);
    },
    async duoDeviner(moi, { i, passer }) {
      const p = await one("select * from bulle_duo where couple_id = $1 order by created_at desc limit 1", [moi.couple_id]);
      if (!p || p.etat !== 'jeu') throw new Refus('Pas de partie en cours');
      if (p.donneur === moi.id || !p.indice) throw new Refus('Attends l’indice');
      const lui = await autre(moi), cleDonneur = p.cles[p.donneur], maCle = p.cles[moi.id];
      let revel = p.revel, etat = 'jeu', finTour = !!passer, res = null;
      if (!passer) {
        i = parseInt(i, 10); if (!(i >= 0 && i < 25)) throw new Refus('Carte inconnue');
        if (revel.some(r => r.i === i && (r.c !== 'G' || r.par === moi.id))) throw new Refus('Carte déjà jouée');
        res = cleDonneur[i]; revel = [...revel, { i, par: moi.id, c: res }];
        if (res === 'N') etat = 'perdu'; else if (res === 'G') finTour = true;
      }
      const verts = new Set(revel.filter(r => r.c === 'V').map(r => r.i));
      const reste = cle => cle.some((c, k) => c === 'V' && !verts.has(k));
      if (etat === 'jeu' && !reste(p.cles[moi.id]) && !reste(p.cles[lui.id])) etat = 'gagne';
      let { donneur, indice, nombre, tours } = p;
      if (etat === 'jeu' && finTour) {
        tours -= 1; indice = null; nombre = null;
        // on alterne, sauf si l'un n'a plus d'agents à faire trouver sur sa clé
        donneur = reste(maCle) ? moi.id : lui.id;
        if (!reste(p.cles[donneur])) donneur = donneur === moi.id ? lui.id : moi.id;
        if (tours <= 0) etat = 'perdu';
      }
      const h = { t: passer ? 'stop' : 'carte', par: moi.id, a: new Date(now()).toISOString(), ...(passer ? {} : { i, mot: p.mots[i], c: res }) };
      await q('update bulle_duo set revel = $2, etat = $3, donneur = $4, indice = $5, nombre = $6, tours = $7, histo = histo || $8::jsonb, updated_at = now() where id = $1',
        [p.id, JSON.stringify(revel), etat, donneur, indice, nombre, tours, JSON.stringify([h])]);
      if (etat !== 'jeu') await prevenir(moi, 'jeux', etat === 'gagne' ? '🕵️ Mission réussie ! 🎉' : '🕵️ Mission échouée…', etat === 'gagne' ? 'Tous les agents sont trouvés.' : res === 'N' ? `${moi.nom} a touché un assassin.` : 'Plus de tours.', 'jeux');
      else if (finTour) await prevenir(moi, 'jeux', '🕵️ À toi de donner un indice', `${moi.nom} a fini son tour.`, 'jeux');
      return { ...(await this.duoEtat(moi)), res };
    },

    async tachesDuJour(heure) {   // heure = 'HH:MM' à Paris
      const j = today(), envoyes = [];
      const fait = async (m, quoi) => !!(await one('insert into bulle_push_fait values ($1, $2, $3) on conflict do nothing returning 1', [m.id, quoi, j]));
      const membres = await all('select * from bulle_membres');
      if (heure >= '20:30') for (const m of membres) {
        if (await one('select 1 from bulle_reponses where membre_id = $1 and jour = $2', [m.id, j])) continue;
        if (!prefs(m).rappel || !(await fait(m, 'rappel'))) continue;
        const lui = membres.find(x => x.couple_id === m.couple_id && x.id !== m.id);
        const sienne = lui && await one('select 1 from bulle_reponses where membre_id = $1 and jour = $2', [lui.id, j]);
        await notifier(m, 'rappel', '❓ La question du jour t’attend', sienne ? `${lui.nom} a déjà répondu : réponds pour voir sa réponse.` : questionDuJour(j)); envoyes.push(['rappel', m.nom]);
      }
      if (heure >= '09:00') for (const m of membres) {
        const r = await one('select count(*)::int as n from bulle_mots where couple_id = $1 and auteur_id <> $2 and ouvrir_le = $3', [m.couple_id, m.id, j]);
        if (r.n && prefs(m).mot && await fait(m, 'mot_scelle')) { await notifier(m, 'mot', '💌 Un mot scellé s’ouvre aujourd’hui', 'Viens le lire !'); envoyes.push(['mot_scelle', m.nom]); }
      }
      if (heure >= '08:00') for (const m of membres) {
        if (!prefs(m).nouveau_jour || !(await fait(m, 'nouveau_jour'))) continue;
        await notifier(m, 'nouveau_jour', '☀️ Nouveau jour, nouveaux jeux', `${questionDuJour(j)} · Wordle et quiz du jour t’attendent.`); envoyes.push(['nouveau_jour', m.nom]);
      }
      return envoyes;
    },

    // ---------- Journal : ce qu'on a fait, jour par jour (30 jours par page, du plus récent au plus ancien) ----------
    async journal(moi, { avant } = {}) {
      const lui = await autre(moi), ids = [moi.id, lui?.id].filter(Boolean), tz = process.env.BULLE_TZ || 'Europe/Paris';
      const fin = okJour(avant) || today(), debut = (() => { let d = fin; for (let i = 0; i < 29; i++) d = veille(d); return d; })();
      const qui = id => id === moi.id ? 'moi' : 'lui', J = {}, TZ = tz.replace(/'/g, '');
      const H = col => `to_char(${col} at time zone '${TZ}', 'HH24:MI')`;   // heure de Paris, ou null pour les anciennes lignes
      const jour = d => (J[d] ||= { jour: d, question: {}, heures: {}, humeurs: {}, wordle: {}, quiz: {}, blind: [], mots: [], avoir: [] });
      const entre = 'between $2 and $3', a = [ids, debut, fin];
      for (const r of await all(`select jour::text, membre_id, ${H('created_at')} as h from bulle_reponses where membre_id = any($1) and jour ${entre}`, a)) { jour(r.jour).question[qui(r.membre_id)] = true; jour(r.jour).heures[qui(r.membre_id)] = r.h; }
      for (const r of await all(`select jour::text, membre_id, emoji from bulle_humeurs where membre_id = any($1) and jour ${entre}`, a)) jour(r.jour).humeurs[qui(r.membre_id)] = r.emoji;
      const finiMoi = {};
      for (const r of await all(`select jour::text, membre_id, cardinality(essais) as nb, fini, gagne, ${H('fini_a')} as h from bulle_wordle where membre_id = any($1) and jour ${entre} and cardinality(essais) > 0`, a)) {
        jour(r.jour).wordle[qui(r.membre_id)] = { nb: r.nb, fini: r.fini, gagne: r.gagne, h: r.h };
        if (r.membre_id === moi.id) finiMoi[r.jour] = r.fini;
      }
      for (const d in J) if (d === today() && J[d].wordle.lui && !finiMoi[d]) J[d].wordle.lui = { cache: true, h: J[d].wordle.lui.h };   // pas de spoiler du jour
      for (const r of await all(`select c.jour::text, c.membre_id, c.justes, (select count(*) from unnest(c.reponses) x where x >= 0)::int as nb, ${H('c.fini_a')} as h from bulle_culture c where c.membre_id = any($1) and c.jour ${entre}`, a))
        if (r.nb) jour(r.jour).quiz[qui(r.membre_id)] = { justes: r.justes, nb: r.nb, h: r.h };
      for (const r of await all(`select r.fini_jour::text as jour, r.membre_id, r.trouve, cardinality(r.essais) as nb, b.titre, b.artiste, ${H('r.fini_a')} as h from bulle_blind_rep r join bulle_blind b on b.id = r.blind_id where r.membre_id = any($1) and r.fini and r.fini_jour ${entre}`, a))
        jour(r.jour).blind.push({ qui: qui(r.membre_id), trouve: r.trouve, nb: r.nb, titre: r.titre, artiste: r.artiste, h: r.h });
      for (const r of await all(`select (created_at at time zone '${TZ}')::date::text as jour, auteur_id, ${H('created_at')} as h from bulle_mots where couple_id = $4 and (created_at at time zone '${TZ}')::date ${entre} and auteur_id = any($1) order by created_at`, [...a, moi.couple_id]))
        jour(r.jour).mots.push({ qui: qui(r.auteur_id), h: r.h });
      for (const r of await all(`select jour::text, titre, genre, auteur_id, ${H('created_at')} as h from bulle_avoir where couple_id = $4 and jour ${entre} and auteur_id = any($1) order by created_at`, [...a, moi.couple_id]))
        jour(r.jour).avoir.push({ quoi: 'ajout', qui: qui(r.auteur_id), titre: r.titre, genre: r.genre, h: r.h });
      for (const r of await all(`select n.jour::text, n.membre_id, n.note, a.titre, a.genre, a.id, ${H('n.a')} as h from bulle_avoir_note n join bulle_avoir a on a.id = n.item_id where n.membre_id = any($1) and n.jour ${entre}`, a)) {
        const mien = await one('select 1 from bulle_avoir_note where item_id = $1 and membre_id = $2', [r.id, moi.id]);
        jour(r.jour).avoir.push({ quoi: 'note', qui: qui(r.membre_id), titre: r.titre, genre: r.genre, note: r.membre_id === moi.id || mien ? r.note : null, h: r.h });
      }
      const plusAncien = await one(`select least((select min(jour) from bulle_reponses where membre_id = any($1)), (select min(jour) from bulle_wordle where membre_id = any($1)), (select min(jour) from bulle_culture where membre_id = any($1)))::text as d`, [ids]);
      return { jours: Object.values(J).sort((x, y) => x.jour < y.jour ? 1 : -1), suite: plusAncien?.d && plusAncien.d < debut ? veille(debut) : null };
    },

    // ---------- Bilan : l'aperçu de tout ce qu'on a fait ----------
    async bilan(moi) {
      const lui = await autre(moi), ids = [moi.id, lui?.id].filter(Boolean), j = today(), mois = j.slice(0, 7);
      const qui = id => id === moi.id ? 'moi' : 'lui', c = await one('select depuis::text from bulle_couples where id = $1', [moi.couple_id]);
      const vide = () => ({ parties: 0, gagnees: 0, essais: 0, meilleur: null, justes: 0, questions: 0, trouves: 0, morceaux: 0, mots: 0, reponses: 0 });
      const P = { moi: vide(), lui: vide() };
      const duel = () => ({ moi: 0, lui: 0, egal: 0 }), D = { wordle: duel(), quiz: duel(), wordleMois: duel(), quizMois: duel() };
      const parJour = (rows, score, cle) => {   // duels : chaque jour où les deux ont fini, le meilleur score gagne
        const m = {}; for (const r of rows) (m[r.jour] ||= {})[qui(r.membre_id)] = score(r);
        for (const [d, v] of Object.entries(m)) if (v.moi != null && v.lui != null) {
          const k = v.moi === v.lui ? 'egal' : v.moi > v.lui ? 'moi' : 'lui'; D[cle][k]++; if (d.startsWith(mois)) D[cle + 'Mois'][k]++;
        }
      };
      const W = await all('select jour::text, membre_id, cardinality(essais) as nb, gagne from bulle_wordle where membre_id = any($1) and fini order by jour', [ids]);
      for (const r of W) { const p = P[qui(r.membre_id)]; p.parties++; if (r.gagne) { p.gagnees++; p.essais += r.nb; p.meilleur = Math.min(p.meilleur ?? 9, r.nb); } }
      parJour(W, r => r.gagne ? 7 - r.nb : 0, 'wordle');   // moins d'essais = mieux ; raté = 0
      const Q = await all(`select jour::text, membre_id, justes, (select count(*) from unnest(reponses) x where x >= 0)::int as nb, (select bool_and(x >= 0) from unnest(reponses) x) as fini from bulle_culture where membre_id = any($1)`, [ids]);
      for (const r of Q) { const p = P[qui(r.membre_id)]; p.justes += r.justes; p.questions += r.nb; }
      parJour(Q.filter(r => r.fini), r => r.justes, 'quiz');
      for (const r of await all('select membre_id, count(*) filter (where trouve)::int as t, count(*)::int as n from bulle_blind_rep where membre_id = any($1) and fini group by 1', [ids])) Object.assign(P[qui(r.membre_id)], { trouves: r.t, morceaux: r.n });
      for (const r of await all('select auteur_id, count(*)::int as n from bulle_mots where auteur_id = any($1) group by 1', [ids])) P[qui(r.auteur_id)].mots = r.n;
      const R = await all('select jour::text, count(*)::int as n from bulle_reponses where membre_id = any($1) group by 1', [ids]);
      for (const r of await all('select membre_id, count(*)::int as n from bulle_reponses where membre_id = any($1) group by 1', [ids])) P[qui(r.membre_id)].reponses = r.n;
      // Séries : jours consécutifs où les deux ont répondu à la question du jour
      const deux = new Set(R.filter(r => r.n === 2).map(r => r.jour)); let meilleure = 0, courante = 0, n = 0, prev = null;
      for (const d of [...deux].sort()) { n = prev && veille(d) === prev ? n + 1 : 1; meilleure = Math.max(meilleure, n); prev = d; }
      for (let d = deux.has(j) ? j : veille(j); deux.has(d); d = veille(d)) courante++;
      const av = await one(`select count(*) filter (where statut = 'vu')::int as vus, count(*) filter (where statut <> 'vu')::int as a_voir,
          (select count(*) from bulle_avoir a2 where a2.couple_id = $1 and (select count(distinct membre_id) from bulle_avoir_note n where n.item_id = a2.id) = 2)::int as notes_deux,
          (select count(*) from bulle_avoir a3 where a3.couple_id = $1 and (select count(distinct note) from bulle_avoir_note n where n.item_id = a3.id) = 1 and (select count(*) from bulle_avoir_note n where n.item_id = a3.id) = 2)::int as accords
        from bulle_avoir where couple_id = $1`, [moi.couple_id]);
      for (const r of await all('select n.membre_id, round(avg(n.note), 1)::float as m from bulle_avoir_note n join bulle_avoir a on a.id = n.item_id where a.couple_id = $1 group by 1', [moi.couple_id])) if (ids.includes(r.membre_id)) P[qui(r.membre_id)].noteMoyenne = r.m;
      // 14 derniers jours du mot du jour, pour le petit graphique
      const recents = []; for (let d = j, i = 0; i < 14; i++, d = veille(d)) recents.unshift({ jour: d });
      for (const r of W) { const x = recents.find(e => e.jour === r.jour); if (x && !(r.jour === j && !W.some(w => w.jour === j && w.membre_id === moi.id))) x[qui(r.membre_id)] = r.gagne ? r.nb : 7; }
      return { depuis: c.depuis, ensemble: c.depuis ? Math.floor((Date.parse(j) - Date.parse(c.depuis)) / 864e5) : null,
        serie: courante, meilleureSerie: meilleure, joursEnsemble: deux.size, avoir: av, perso: P, duels: D, recents };
    },

    async jeuxEnAttente(moi) {
      const r = await one(`select
        $4 - coalesce((select count(*) from bulle_culture c, unnest(c.reponses) x where c.membre_id = $2 and c.jour = $3 and x >= 0), 0)::int as quiz,
        (select count(*) from bulle_blind b where b.couple_id = $1 and b.auteur_id <> $2 and not exists (select 1 from bulle_blind_rep r where r.blind_id = b.id and r.membre_id = $2 and r.fini))::int as blind,
        (select coalesce(bool_or(fini), false) from bulle_wordle where membre_id = $2 and jour = $3) as wordle_fini`, [moi.couple_id, moi.id, today(), NB_QUIZ]);
      return r;
    },
    async scores(moi) {
      const lui = await autre(moi), ids = [moi.id, lui?.id].filter(Boolean);
      const s = await all(`select m.id,
        (select count(*) from bulle_culture c, unnest(c.reponses) with ordinality x(r, i) where c.membre_id = m.id and x.r >= 0)::int as quiz_nb,
        (select coalesce(sum(justes), 0) from bulle_culture c where c.membre_id = m.id)::int as quiz_ok,
        (select count(*) from bulle_blind_rep r where r.membre_id = m.id and r.trouve)::int as blind_ok,
        (select count(*) from bulle_blind_rep r where r.membre_id = m.id and r.fini)::int as blind_nb,
        (select count(*) from bulle_wordle w where w.membre_id = m.id and w.gagne)::int as wordle_ok,
        (select count(*) from bulle_wordle w where w.membre_id = m.id and w.fini)::int as wordle_nb,
        (select round(avg(cardinality(essais)), 1) from bulle_wordle w where w.membre_id = m.id and w.gagne)::float as wordle_moy
        from bulle_membres m where m.id = any($1)`, [ids]);
      return { moi: s.find(x => x.id === moi.id), lui: lui ? s.find(x => x.id === lui.id) : null };
    },
  };
}
