// Prépare le modèle du « Mot secret » à partir de frWac (Jean-Philippe Fauconnier, CC-BY 3.0, https://fauconnier.github.io).
// Usage : node tools/semantix-prepare.mjs modele.bin dossier_sortie
// Sortie : mots.txt (un mot par ligne, du plus fréquent au moins fréquent), vecteurs.bin (int8, normalisés), secrets.txt (mots à deviner).
import { openSync, readSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const [, , entree, sortie] = process.argv;
const GARDER = 60000, SECRETS_DANS = 25000;
const fd = openSync(entree, 'r'), tampon = Buffer.alloc(1 << 20); let pos = 0, fin = 0, lu = 0;
const octet = () => { if (pos >= fin) { fin = readSync(fd, tampon, 0, tampon.length, lu); lu += fin; pos = 0; if (!fin) return -1; } return tampon[pos++]; };
const lireJusqua = stop => { const o = []; let c; while ((c = octet()) !== -1 && c !== stop) o.push(c); return Buffer.from(o).toString('utf8'); };
const [n, d] = lireJusqua(10).trim().split(/\s+/).map(Number);
console.log(`modèle : ${n} mots, ${d} dimensions`);
const ok = /^[a-zàâäçéèêëîïôöùûüÿœæ]+(?:-[a-zàâäçéèêëîïôöùûüÿœæ]+)?$/;
const mots = [], vecs = new Int8Array(GARDER * d), f = new Float32Array(d), brut = Buffer.alloc(4 * d);
for (let i = 0; i < n && mots.length < GARDER; i++) {
  let mot = lireJusqua(32); if (mot.startsWith('\n')) mot = mot.slice(1); mot = mot.trim();
  for (let k = 0; k < 4 * d; k++) brut[k] = octet();
  if (!ok.test(mot) || mot.length < 2) continue;
  for (let k = 0; k < d; k++) f[k] = brut.readFloatLE(4 * k);
  let nrm = 0; for (let k = 0; k < d; k++) nrm += f[k] * f[k]; nrm = Math.sqrt(nrm) || 1;
  let mx = 0; for (let k = 0; k < d; k++) mx = Math.max(mx, Math.abs(f[k] / nrm));
  const base = mots.length * d; for (let k = 0; k < d; k++) vecs[base + k] = Math.round(f[k] / nrm / mx * 127);
  mots.push(mot);
}
mkdirSync(sortie, { recursive: true });
writeFileSync(`${sortie}/mots.txt`, mots.join('\n'));
writeFileSync(`${sortie}/vecteurs.bin`, Buffer.from(vecs.buffer, 0, mots.length * d));
writeFileSync(`${sortie}/info.json`, JSON.stringify({ n: mots.length, d, source: 'frWac (J.-P. Fauconnier, CC-BY 3.0)' }));
// mots à deviner : les noms courants de la liste du Duo d'espions présents dans le vocabulaire fréquent
const sansAccent = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const index = new Map(); mots.slice(0, SECRETS_DANS).forEach(m => { const k = sansAccent(m); if (!index.has(k)) index.set(k, m); });
const src = readFileSync(new URL('../server/contenu.js', import.meta.url), 'utf8').match(/MOTS_DUO = `([^`]*)`/)[1].split(/\s+/);
const secrets = [...new Set(src.map(w => index.get(sansAccent(w))).filter(m => m && m.length >= 4 && !m.includes('-')))];
writeFileSync(`${sortie}/secrets.txt`, secrets.join('\n'));
console.log(`${mots.length} mots gardés, ${secrets.length} mots secrets possibles`);
