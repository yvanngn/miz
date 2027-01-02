// Pour nous — serveur (Node.js + PostgreSQL). Nginx transmet /miz/api/ ici (port 3300 sur le VPS, 3001 par défaut en local).
//   POST /api/<fonction>   corps JSON, en-tête Authorization: Bearer <jeton>   → { ok, data | error }
//   GET  /api/deezer/search?q=…&t=<jeton>    recherche de morceaux (pour créer un blind test)
//   GET  /api/deezer/ecoute/<id>?t=<jeton>   extrait frais d'un blind test (les liens Deezer expirent)
import http from 'node:http';
import { createDb, Refus } from './db.js';

const PORT = +(process.env.PORT || 3001), HOST = process.env.HOST || '127.0.0.1';
const LIBRE = new Set(['creer', 'rejoindre', 'profils', 'entrer', 'push_cle']);   // possibles sans être connecté

export function createServer({ db, fetchFn = fetch, log = console.log, vapidPublic = null }) {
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
    sem: m => db.semEtat(m),
    sem_essai: (m, b) => db.semEssai(m, b),
    sem_indice: m => db.semIndice(m),
    rpg: m => db.rpgEtat(m),
    rpg_sceau: m => db.rpgSceau(m),
    rpg_debloquer: (m, b) => db.rpgDebloquer(m, b),
    rpg_commencer: m => db.rpgCommencer(m),
    rpg_agir: (m, b) => db.rpgAgir(m, b),
    rpg_fouiller: (m, b) => db.rpgFouiller(m, b),
    rpg_continuer: m => db.rpgContinuer(m),
    rpg_camp: (m, b) => db.rpgCamp(m, b),
    duo: m => db.duoEtat(m),
    duo_nouvelle: m => db.duoNouvelle(m),
    duo_indice: (m, b) => db.duoIndice(m, b),
    duo_deviner: (m, b) => db.duoDeviner(m, b),
    blind_deviner: (m, a) => db.blindDeviner(m, a),
    scores: m => db.scores(m),
    journal: (m, a) => db.journal(m, a),
    bilan: m => db.bilan(m),
    avoir_liste: m => db.avoirListe(m),
    avoir_ajouter: (m, a) => db.avoirAjouter(m, a),
    avoir_statut: (m, a) => db.avoirStatut(m, a),
    avoir_noter: (m, a) => db.avoirNoter(m, a),
    avoir_supprimer: (m, a) => db.avoirSupprimer(m, a),
    evenements: (m, a) => db.evenements(m, a),
    evenement_enregistrer: (m, a) => db.evenementEnregistrer(m, a),
    evenement_supprimer: (m, a) => db.evenementSupprimer(m, a),
    notifs: m => db.notifsReglages(m),
    notifs_changer: (m, a) => db.notifsChanger(m, a),
    push_cle: () => vapidPublic,
    push_abonner: (m, a) => db.pushAbonner(m, a),
    push_desabonner: (m, a) => db.pushDesabonner(m, a),
    push_test: m => db.pushTest(m),
  };

  const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
  async function lireCorps(req, max = 2e5) {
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
      if (req.method === 'GET' && p === '/api/etat') return json(res, 200, { ok: true, data: { push: !!vapidPublic } });   // public : le serveur répond-il, les notifications sont-elles prêtes ?
      if (req.method === 'GET' && p.startsWith('/api/')) {
        const moi = await db.qui(token);
        if (!moi) return json(res, 401, { ok: false, error: 'Connexion requise' });
        let m;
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

// Notifications : web-push si le module est là ; clés VAPID créées au premier démarrage et gardées en base
async function preparerPush(db) {
  let webpush;
  try { webpush = (await import('web-push')).default; } catch { console.log('web-push absent : pas de notifications'); return { push: null, cle: null }; }
  const k = await db.cleVapid(() => webpush.generateVAPIDKeys());
  webpush.setVapidDetails('https://zedtk.com/miz/', k.publicKey, k.privateKey);
  return { push: (sub, contenu) => webpush.sendNotification(sub, contenu, { TTL: 12 * 3600 }), cle: k.publicKey };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pool = new (await import('pg')).default.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
  const base = createDb(pool);
  await base.migrate();
  const { push, cle } = await preparerPush(base);
  const db = createDb(pool, { push });
  // Chaque minute : rappel du soir et mots scellés du jour (heure de Paris)
  const tz = process.env.BULLE_TZ || 'Europe/Paris';
  setInterval(() => {
    const h = new Intl.DateTimeFormat('fr-FR', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    db.tachesDuJour(h).catch(e => console.log('tâches', e.message));
  }, 60000);
  createServer({ db, vapidPublic: cle }).listen(PORT, HOST, () => console.log(`Pour nous : http://${HOST}:${PORT}`));
}
