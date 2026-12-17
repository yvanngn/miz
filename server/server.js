// Pour nous — serveur (Node.js + PostgreSQL). Nginx transmet /miz/api/ ici (port 3300 sur le VPS, 3001 par défaut en local).
//   POST /api/<fonction>   corps JSON, en-tête Authorization: Bearer <jeton>   → { ok, data | error }
//   GET  /api/photo/<nom>?t=<jeton>          photo d'un souvenir (seulement pour les membres de la bulle)
//   GET  /api/deezer/search?q=…&t=<jeton>    recherche de morceaux (pour créer un blind test)
//   GET  /api/deezer/ecoute/<id>?t=<jeton>   extrait frais d'un blind test (les liens Deezer expirent)
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync, createReadStream, existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { createDb, Refus } from './db.js';

const PORT = +(process.env.PORT || 3001), HOST = process.env.HOST || '127.0.0.1';
const PHOTOS = process.env.PHOTOS_DIR || './photos';
const LIBRE = new Set(['creer', 'rejoindre', 'profils', 'entrer']);   // possibles sans être connecté

export function createServer({ db, photos = PHOTOS, fetchFn = fetch, log = console.log }) {
  mkdirSync(photos, { recursive: true });
  const FN = {
    profils: () => db.profils(),
    entrer: (m, a) => db.entrer(a),
    creer: (m, a) => db.creer(a),
    rejoindre: (m, a) => db.rejoindre(a),
    accueil: m => db.accueil(m),
    repondre: (m, a) => db.repondre(m, a),
    historique: m => db.historique(m),
    humeur: (m, a) => db.humeur(m, a),
    humeurs_mois: (m, a) => db.humeursMois(m, a),
    mot: (m, a) => db.mot(m, a),
    reglages: (m, a) => db.reglages(m, a),
    wordle: m => db.wordle(m),
    wordle_essai: (m, a) => db.wordleEssai(m, a),
    culture: m => db.culture(m),
    culture_repondre: (m, a) => db.cultureRepondre(m, a),
    blind_creer: (m, a) => db.blindCreer(m, a),
    blind_liste: m => db.blindListe(m),
    blind_deviner: (m, a) => db.blindDeviner(m, a),
    scores: m => db.scores(m),
    journal: (m, a) => db.journal(m, a),
    bilan: m => db.bilan(m),
    souvenirs: m => db.souvenirs(m),
    stockage: m => db.stockage(m),
    souvenir_creer: async (m, a) => {
      let photo = null, taille = 0;
      const d = /^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(a.photo_data || ''));
      if (a.photo_data && !d) throw new Refus('Photo illisible');
      if (d) {
        const buf = Buffer.from(d[2], 'base64');
        if (buf.length > 2e6) throw new Refus('Photo trop lourde');
        const st = await db.stockage(m);
        if (st.utilise + buf.length > st.quota) throw new Refus('Plus de place pour les photos : supprime-en ou ajoute un lien à la place');
        photo = randomBytes(12).toString('hex') + (d[1] === 'webp' ? '.webp' : '.jpg');
        writeFileSync(join(photos, photo), buf); taille = buf.length;
      }
      try { return await db.souvenirCreer(m, { ...a, photo, taille }); }
      catch (e) { if (photo) unlinkSync(join(photos, photo)); throw e; }
    },
    souvenir_supprimer: async (m, a) => { const p = await db.souvenirSupprimer(m, a); if (p && existsSync(join(photos, p))) unlinkSync(join(photos, p)); return true; },
  };

  const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
  async function lireCorps(req, max = 6e6) {
    let n = 0; const parts = [];
    for await (const c of req) { n += c.length; if (n > max) throw new Refus('Envoi trop lourd'); parts.push(c); }
    try { return JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { throw new Refus('Requête illisible'); }
  }
  const deezer = async path => { const r = await fetchFn('https://api.deezer.com' + path); if (!r.ok) throw new Refus('Deezer ne répond pas'); return r.json(); };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), p = url.pathname.replace(/^\/[\w-]+(?=\/api\/)/, '');   // /miz/api/… → /api/…
    const token = (req.headers.authorization || '').replace(/^Bearer /, '') || url.searchParams.get('t');
    try {
      if (req.method === 'POST' && p.startsWith('/api/')) {
        const fn = p.slice(5), f = FN[fn];
        if (!f) return json(res, 404, { ok: false, error: 'Fonction inconnue' });
        const moi = LIBRE.has(fn) ? null : await db.qui(token);
        if (!LIBRE.has(fn) && !moi) return json(res, 401, { ok: false, error: 'Connexion requise' });
        return json(res, 200, { ok: true, data: await f(moi, await lireCorps(req)) });
      }
      if (req.method === 'GET' && p.startsWith('/api/')) {
        const moi = await db.qui(token);
        if (!moi) return json(res, 401, { ok: false, error: 'Connexion requise' });
        let m;
        if ((m = /^\/api\/photo\/([a-f0-9]{24}\.(?:jpg|webp))$/.exec(p))) {
          if (!(await db.photoAutorisee(moi, m[1])) || !existsSync(join(photos, m[1]))) return json(res, 404, { ok: false, error: 'Photo introuvable' });
          res.writeHead(200, { 'content-type': m[1].endsWith('.webp') ? 'image/webp' : 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' });
          return createReadStream(join(photos, m[1])).pipe(res);
        }
        if (p === '/api/deezer/search') {
          const qq = String(url.searchParams.get('q') || '').slice(0, 100);
          if (!qq.trim()) return json(res, 200, { ok: true, data: [] });
          const d = await deezer('/search?limit=12&q=' + encodeURIComponent(qq));
          return json(res, 200, { ok: true, data: (d.data || []).filter(x => x.preview).map(x => ({ id: x.id, titre: x.title, artiste: x.artist?.name, pochette: x.album?.cover_medium, preview: x.preview })) });
        }
        if ((m = /^\/api\/deezer\/ecoute\/([0-9a-f-]{36})$/.exec(p))) {
          const id = await db.deezerId(moi, { id: m[1] }), t = await deezer('/track/' + id);
          if (!t.preview) throw new Refus('Extrait indisponible');
          res.writeHead(302, { location: t.preview, 'cache-control': 'no-store' }); return res.end();
        }
      }
      json(res, 404, { ok: false, error: 'Introuvable' });
    } catch (e) {
      if (!(e instanceof Refus)) log('erreur', p, e.message);
      json(res, e instanceof Refus ? 400 : 500, { ok: false, error: e instanceof Refus ? e.message : 'Erreur du serveur' });
    }
  });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = createDb(process.env.DATABASE_URL);
  await db.migrate();
  createServer({ db }).listen(PORT, HOST, () => console.log(`Pour nous : http://${HOST}:${PORT}`));
}
