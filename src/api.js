// Accès au serveur (même dossier que la page : /bulle/ → /bulle/api/)
const BASE = new URL('api/', location.href).pathname;
const CLE = 'bulle.jeton';
let jeton = null;
try { jeton = localStorage.getItem(CLE); } catch {}

export const connecte = () => !!jeton;
export const urlAvecJeton = chemin => BASE + chemin + (chemin.includes('?') ? '&' : '?') + 't=' + encodeURIComponent(jeton || '');
export function setJeton(t) { jeton = t; try { t ? localStorage.setItem(CLE, t) : localStorage.removeItem(CLE); } catch {} }

export async function api(fn, args = {}) {
  let r;
  try {
    r = await fetch(BASE + fn, { method: 'POST', headers: { 'content-type': 'application/json', ...(jeton ? { authorization: 'Bearer ' + jeton } : {}) }, body: JSON.stringify(args) });
  } catch { throw new Error('Pas de connexion au serveur'); }
  const d = await r.json().catch(() => ({ ok: false, error: 'Réponse illisible' }));
  if (r.status === 401) { setJeton(null); location.reload(); }
  if (!d.ok) throw new Error(d.error || 'Erreur');
  return d.data;
}
export async function get(chemin) {
  const r = await fetch(urlAvecJeton(chemin));
  const d = await r.json();
  if (!d.ok) throw new Error(d.error || 'Erreur');
  return d.data;
}
