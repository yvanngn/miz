// Le « Mot secret » (façon Cémantix) : proximité de sens entre mots, calculée sur le serveur.
// Modèle : frWac de Jean-Philippe Fauconnier (CC-BY 3.0, https://fauconnier.github.io), préparé par tools/semantix-prepare.mjs.
import { readFileSync, existsSync } from 'node:fs';

export function chargerModele(dossier) {
  if (!existsSync(`${dossier}/vecteurs.bin`)) return null;
  const { d } = JSON.parse(readFileSync(`${dossier}/info.json`, 'utf8'));
  const mots = readFileSync(`${dossier}/mots.txt`, 'utf8').split('\n'), brut = readFileSync(`${dossier}/vecteurs.bin`), vecs = new Int8Array(brut.buffer, brut.byteOffset, brut.length);
  const secrets = readFileSync(`${dossier}/secrets.txt`, 'utf8').split('\n').filter(Boolean);
  const normes = new Float32Array(mots.length);
  for (let i = 0; i < mots.length; i++) { let s = 0; for (let k = 0; k < d; k++) { const v = vecs[i * d + k]; s += v * v; } normes[i] = Math.sqrt(s) || 1; }
  const index = new Map(), sansAccent = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  mots.forEach((m, i) => { if (!index.has(m)) index.set(m, i); });
  const approx = new Map(); mots.forEach((m, i) => { const k = sansAccent(m); if (!approx.has(k)) approx.set(k, i); });
  const cos = (a, b) => { let s = 0; const A = a * d, B = b * d; for (let k = 0; k < d; k++) s += vecs[A + k] * vecs[B + k]; return s / (normes[a] * normes[b]); };
  const cacheJour = new Map();
  // mot du jour : le même pour tout le monde, mélange fixe de la liste des secrets
  // ordre fixe des mots secrets (mélange à graine constante) : aucun mot ne revient avant d'avoir fait le tour de la liste
  const ordre = [...secrets]; let g = 20270102; const alea = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let i = ordre.length - 1; i > 0; i--) { const k = Math.floor(alea() * (i + 1)); [ordre[i], ordre[k]] = [ordre[k], ordre[i]]; }
  const motDuJour = jour => { const n = Math.floor(Date.parse(jour + 'T12:00:00Z') / 864e5); return ordre[((n % ordre.length) + ordre.length) % ordre.length]; };
  function proches(jour) {
    if (cacheJour.has(jour)) return cacheJour.get(jour);
    const s = index.get(motDuJour(jour)), sc = new Float32Array(mots.length);
    for (let i = 0; i < mots.length; i++) sc[i] = cos(s, i);
    const ordre = [...sc.keys()].sort((a, b) => sc[b] - sc[a]).slice(0, 1000);   // ordre[0] = le mot lui-même
    const rang = new Map(ordre.map((i, r) => [i, 1000 - r]));
    const r = { secret: s, sc, ordre, rang }; cacheJour.clear(); cacheJour.set(jour, r); return r;
  }
  const trouverMot = brut => { const m = String(brut || '').trim().toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-'); return index.get(m) ?? approx.get(sansAccent(m)); };
  return {
    n: mots.length, motDuJour,
    essai(jour, brut) {
      const i = trouverMot(brut); if (i == null) return null;
      const p = proches(jour), t = Math.round(p.sc[i] * 10000) / 100;
      return { mot: mots[i], temp: t, rang: p.rang.get(i) || null, trouve: i === p.secret };
    },
    indice(jour, meilleurRang) {   // un mot proche, un peu plus chaud que ton meilleur
      const p = proches(jour), cible = meilleurRang ? Math.min(999, Math.max(meilleurRang + 1, Math.round(meilleurRang + (1000 - meilleurRang) / 3))) : 700;
      const i = p.ordre[Math.max(1, Math.min(p.ordre.length - 1, 1000 - cible))]; return { mot: mots[i], temp: Math.round(p.sc[i] * 10000) / 100, rang: p.rang.get(i) };
    },
  };
}
