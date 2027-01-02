// La Chronique : tout le pixel art, dessiné en code (grilles de lettres → couleurs), rendu sur <canvas> en basse résolution.
export const PAL = {
  '.': null, k: '#14101a', K: '#2a2230',           // contour, ombre
  s: '#7a6bb0', S: '#5a4d8c', z: '#a393d6',           // peau elfe de la nuit (lilas), ombre, lumière
  w: '#eef0f6', W: '#b8bfd0',                         // cheveux blancs (paladin)
  h: '#1f7a72', H: '#135650',                         // cheveux sarcelle (druide)
  a: '#c9ced9', A: '#8a91a3', q: '#f4f6fb',           // armure argent, ombre, reflet
  g: '#e2b33c', G: '#a47a1c',                         // or
  b: '#2f4fa8', B: '#1d3270',                         // cape bleue
  v: '#3f8f4e', V: '#27633a', l: '#8fd07a',           // robe verte, ombre, feuille
  m: '#6b4a2b', M: '#452f1b', n: '#8c6a45',           // bois / cuir
  r: '#9a2b27', R: '#5f1917',                         // rouge
  c: '#3a3a3a', C: '#5a5650', y: '#f3e6a6', e: '#ffe14d', p: '#c05fa0', x: '#7fd4ff',
  o: '#8a5a3a', O: '#5c3a24', t: '#b08d5c', T: '#7a5f3a', u: '#4a4a52', U: '#2e2e34',
};
// Personnages en pied, 14 × 20 (vue de 3/4, regard à droite)
export const SPRITES = {
  paladin: [
    '.....kkkk.....',
    '....kwwwwk....',
    '...kwwwwwwk...',
    '..kzkssssksk..',
    '...ksskskssk..',
    '...kssssssk...',
    '....ksssSk....',
    '..kkaqaaaakk..',
    '.kbaaqgaaaakb.',
    'kbbkaagggaakbk',
    'kbkaaagGgaakBk',
    'kbkqakaaaAkkmk',
    'kbkskkaaAkknak',
    'kBk..kaaAk.kmk',
    '.kk..kAkAk..kk',
    '.kb..kakak..k.',
    '.kb..kakak....',
    '..k..kAkAk....',
    '....kkAkAkk...',
    '....kkk.kkk...'],
  druide: [
    '.....kkkk.....',
    '....khhhhk....',
    '...khhhhhhk...',
    '..kzkhssskhk..',
    '...khskskshk..',
    '..khhsssssk.n.',
    '..khhkssSk..m.',
    '..khkvvlvvk.m.',
    '..khvvvlvvvkm.',
    '...kvvvgvvvsm.',
    '...kvVvvvVvkm.',
    '...kvVvvvVvkm.',
    '..kvvVvvvVvvm.',
    '..kvvVvvvVvvm.',
    '..kvVVvvvVVvm.',
    '.kvvVvvvvvVvk.',
    '.kvVVvvvvvVVk.',
    '.kVVVVVVVVVVk.',
    '..kkkkkkkkkk..',
    '..............'],
  brigand: [
    '....kkkkk.....',
    '...kOOOOOk....',
    '..kOOOOOOOk...',
    '..kOkkkkkOk...',
    '..kOkyckyOk...',
    '..kOrrrrrOk...',
    '...kkrrrkk....',
    '..kooooooook..',
    '.koooMooooook.',
    'kooktttttkook.',
    'kok.tMMMMt.kok',
    'kyk.ttttt..kyk',
    '.k..tTTTt...k.',
    '....kTkTk.....',
    '....kckck.....',
    '....kckck.....',
    '....kckck.....',
    '...kkckckk....',
    '...kkk.kkk....',
    '..............'],
};
// Portraits de dialogue, 20 × 20
export const PORTRAITS = {
  paladin: [
    '......kkkkkkk.......',
    '....kkwwwwwwwkk.....',
    '...kwwwwwwwwwwwk....',
    '..kwwwwqwwwwwwwwk...',
    '..kwwkkkkkkkkwwwk...',
    'kzkwksssssssskwkzk..',
    'kzzksssssssssskzzk..',
    '.kzsskkssskksssszk..',
    '..kssxkssskxksssk...',
    '..kssssssSssssssk...',
    '..kssssssSssssssk...',
    '...kssssSSsssssk....',
    '...ksssskkksssk.....',
    '....kssssssssk......',
    '.....kkSSSSkk.......',
    '...kkaaaaaaaakk.....',
    '..kaaqaaggaaaaak....',
    '.kbaaqaagGaaaaAbk...',
    'kbbaaaaaggaaaaAbbk..',
    'kbbkaaaaaaaaaAkbbk..'],
  druide: [
    '......kkkkkkk.......',
    '....kkhhhhhhhkk.....',
    '...khhhhhhhhhhhk....',
    '..khhhhhhhhhhhhhk...',
    '..khhkkkkkkkkhhhk...',
    'kzkhksssssssskhkzk..',
    'kzzksssssssssskzzk..',
    '.kzsskkssskksssszk..',
    '..kssekssskekssshk..',
    '..kssssssSsssssshk..',
    '.khsspssSsssspsshhk.',
    '.khhksssSSsssssshhk.',
    '.khhkssskpksssskhhk.',
    '.khhhkssssssssk.hhk.',
    '.khhh.kkSSSSkk..hhk.',
    '.khhkkvvvvvvvvkkhhk.',
    '..khvvvlvvvvlvvvhk..',
    '..kvvvvvlgglvvvvvk..',
    '.kvvvvvvvggvvvvvvvk.',
    '.kVVvvvvvvvvvvvvVVk.'],
  brigand: [
    '.....kkkkkkkk.......',
    '....kOOOOOOOOk......',
    '...kOOOOOOOOOOk.....',
    '..kOOOOOOOOOOOOk....',
    '..kOOkkkkkkkkOOk....',
    '..kOkttttttttkOk....',
    '..kOkkktttkkkkOk....',
    '..kOkyckttkcykOk....',
    '..kOkttttTttttkOk...',
    '..kOrrrrrrrrrrrOk...',
    '..kOrRrrrrrrrRrOk...',
    '...krrrrrrrrrrrk....',
    '....kkrrrrrrrkk.....',
    '.....kkkTTTkk.......',
    '...kkoooooooookk....',
    '..koooooooooooook...',
    '.koooMoooooooMoook..',
    '.kooooooooooooooook.',
    'kooooooooooooooooook',
    'kOOOOOOOOOOOOOOOOOOk'],
};
// Objets d'inventaire, 10 × 10
export const OBJETS = {
  epee: ['........kk', '.......kqk', '......kqak', '.....kqak.', '....kqak..', 'kk.kqak...', 'kgkqak....', '.kgGk.....', '.kmkgk....', 'kmk.kk....'],
  bouclier: ['.kkkkkkkk.', 'kaqaggaaak', 'kaqagGaaAk', 'kagggggggk', 'kaaagGaaAk', 'kaaagGaaAk', '.kaagGaAk.', '.kaaagaAk.', '..kaaaAk..', '...kkkk...'],
  potion: ['...kkkk...', '...kmmk...', '....kk....', '...kqqk...', '..kqrrrk..', '.kqrrrrrk.', '.krrrrrrk.', '.krRrrrrk.', '..kRRRRk..', '...kkkk...'],
  herbes: ['....kk....', '...klk.kk.', '..klVkklk.', '..kllkllk.', '.kkVlllVk.', 'klllVllk..', 'kVlllVk...', '.kVVlk....', '..kmk.....', '..kmk.....'],
  calice: ['..kkkkkk..', '.kgGgggGk.', 'kkgxgpgkk.', 'kgkgggggkk', 'kGkgggggkG', '.kkgegGgk.', '...kgggk..', '....kgk...', '...kgggk..', '..kkkkkkk.'],
  bourse: ['....kk....', '...kyyk...', '..kkttkk..', '.kttttttk.', 'ktttgtttk.', 'kttgGgttTk', 'kttttgttTk', 'ktTttttTTk', '.kTTTTTTk.', '..kkkkkk..'],
  baton: ['....kk....', '...klVk...', '...kllk...', '....kmk...', '....kmk...', '....kmk...', '....kmk...', '....kmk...', '....kMk...', '....kk....'],
  dague: ['.......kk.', '......kqk.', '.....kqak.', '....kqak..', '...kqak...', '..kgak....', '.kgGk.....', 'kmkk......', 'kk........', '..........'],
  arc: ['..kk......', '.kmnk.....', 'kmk.kk....', 'kmk..yk...', 'kmk...yk..', 'kmk...yk..', 'kmk..yk...', 'kmk.kk....', '.kmnk.....', '..kk......'],
};
export function grille(ctx, g, x, y, px = 1, inverse = false) {
  for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) {
    const c = PAL[g[j][inverse ? g[j].length - 1 - i : i]]; if (!c) continue;
    ctx.fillStyle = c; ctx.fillRect(x + i * px, y + j * px, px, px);
  }
}
export function imageObjet(nom, px = 4) {
  const g = OBJETS[nom] || OBJETS.bourse, c = document.createElement('canvas'); c.width = c.height = 10 * px;
  grille(c.getContext('2d'), g, 0, 0, px); return c.toDataURL();
}
export function imagePortrait(nom, px = 4, inverse = false) {
  const g = PORTRAITS[nom], c = document.createElement('canvas'); c.width = c.height = 20 * px;
  grille(c.getContext('2d'), g, 0, 0, px, inverse); return c.toDataURL();
}

// =====================================================================================
// Scènes en 320 × 180 : décors en plusieurs plans, personnages ombrés dessinés en code.
// =====================================================================================
export const SW = 320, SH = 180;
const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function graine(n) { let s = n; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function disque(ctx, c, cx, cy, r, ry = r) { ctx.fillStyle = c; for (let j = -ry; j <= ry; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); ctx.fillRect(Math.round(cx - w), Math.round(cy + j), 2 * w + 1, 1); } }
// ciel en bandes tramées (dithering) entre plusieurs couleurs
function ciel(ctx, couleurs, h) {
  const n = couleurs.length - 1;
  for (let y = 0; y < h; y++) { const t = y / h * n, i = Math.min(n - 1, Math.floor(t)), f = t - i;
    for (let x = 0; x < SW; x += 1) { const trame = ((x + y * 2) % 4) / 4; px(ctx, f > trame ? couleurs[i + 1] : couleurs[i], x, y); } }
}
function etoiles(ctx, t, n = 40, hmax = 60, s = 7) { const r = graine(s); for (let i = 0; i < n; i++) { const x = Math.floor(r() * SW), y = Math.floor(r() * hmax), b = (Math.floor(t / 300) + i) % 7 === 0; px(ctx, b ? '#ffffff' : '#cfc7e8', x, y); if (b) { px(ctx, '#8d84b8', x - 1, y); px(ctx, '#8d84b8', x + 1, y); } } }
function lune(ctx, x, y) { for (let r = 16; r > 9; r -= 2) disque(ctx, `rgba(240,230,190,${.05})`, x, y, r); disque(ctx, '#efe4b8', x, y, 8); disque(ctx, '#d9cc98', x + 2, y + 2, 3); disque(ctx, '#d9cc98', x - 3, y - 1, 2); }
function montagnes(ctx, base, amp, coul, f, ph) { ctx.fillStyle = coul; for (let x = 0; x < SW; x++) { const h = base - amp * (Math.abs(Math.sin((x + ph) / f)) * .7 + .3 * Math.sin((x + ph) / (f / 3))); ctx.fillRect(x, Math.round(h), 1, SH); } }
function sapin(ctx, x, y, h, c1, c2) { for (let j = 0; j < h; j++) { const w = Math.round((j / h) * h * .38) + 1; px(ctx, j % 3 === 0 ? c2 : c1, x - w, y - h + j, 2 * w + 1, 1); } px(ctx, '#2a1d14', x - 1, y, 2, 3); }
function foret(ctx, y, coulA, coulB, pas, hmin, hvar, s, dx = 0) { const r = graine(s); for (let x = -20; x < SW + 20; x += pas) { const h = hmin + Math.floor(r() * hvar), xx = ((x + dx) % (SW + 40) + SW + 40) % (SW + 40) - 20; sapin(ctx, xx, y + Math.floor(r() * 4), h, coulA, coulB); } }
function chene(ctx, x, y) {
  // tronc noueux
  for (let j = 0; j < 34; j++) { const w = 4 + (j > 26 ? (j - 26) : 0); px(ctx, '#3b2a1c', x - w, y - j, 2 * w, 1); px(ctx, '#56402a', x - w + 1, y - j, 2, 1); px(ctx, '#241810', x + w - 2, y - j, 2, 1); }
  px(ctx, '#3b2a1c', x - 14, y - 22, 10, 3); px(ctx, '#3b2a1c', x + 4, y - 26, 12, 3);
  // feuillage en grappes, lumière de lune à droite
  const g = [[0, -52, 20], [-18, -42, 14], [18, -44, 15], [-8, -64, 14], [12, -62, 13], [-24, -56, 10], [26, -56, 10], [0, -36, 12]];
  for (const [dx, dy, r] of g) disque(ctx, '#173522', x + dx, y + dy + 2, r);
  for (const [dx, dy, r] of g) disque(ctx, '#1f4a2e', x + dx, y + dy, r - 1);
  for (const [dx, dy, r] of g) disque(ctx, '#2b6443', x + dx + 3, y + dy - 3, Math.max(2, r - 6));
  const rn = graine(x); for (let i = 0; i < 60; i++) px(ctx, rn() < .5 ? '#3b7d52' : '#123021', x - 30 + rn() * 60, y - 74 + rn() * 46);
}
function herbe(ctx, y0, y1, s, c1, c2, c3) { const r = graine(s); for (let i = 0; i < 700; i++) { const x = Math.floor(r() * SW), y = y0 + Math.floor(r() * (y1 - y0)); px(ctx, r() < .5 ? c1 : c2, x, y, 1, 2); }
  for (let i = 0; i < 60; i++) { const x = Math.floor(r() * SW), y = y0 + Math.floor(r() * (y1 - y0)); px(ctx, c3, x, y - 2, 1, 3); px(ctx, c3, x - 1, y - 1); px(ctx, c3, x + 1, y - 1); }
  for (let i = 0; i < 14; i++) { const x = Math.floor(r() * SW), y = y0 + Math.floor(r() * (y1 - y0)); px(ctx, ['#c9a0dc', '#e8d36b', '#d96a6a'][i % 3], x, y); } }
function route(ctx, y0, y1, s, dx = 0) {
  for (let y = y0; y < y1; y++) px(ctx, y === y0 ? '#8a7050' : y === y1 - 1 ? '#4e3c28' : '#6b5338', 0, y, SW, 1);
  const r = graine(s); for (let i = 0; i < 160; i++) { const x = ((Math.floor(r() * SW) + dx) % SW + SW) % SW, y = y0 + 2 + Math.floor(r() * (y1 - y0 - 4)); px(ctx, r() < .6 ? '#5a4530' : '#8a7152', x, y, r() < .3 ? 2 : 1, 1); }
  for (let x = 0; x < SW; x++) { const xx = (x + dx) % 40; if (xx < 26) { px(ctx, '#5d4731', x, y0 + 8); px(ctx, '#5d4731', x, y1 - 9); } }
}
function lucioles(ctx, t, n, y0, y1, s) { const r = graine(s); for (let i = 0; i < n; i++) { const bx = r() * SW, by = y0 + r() * (y1 - y0), ph = r() * 6; const x = bx + Math.sin(t / 900 + ph) * 8, y = by + Math.cos(t / 700 + ph) * 4, on = Math.sin(t / 400 + ph * 3) > .2;
  if (on) { px(ctx, 'rgba(230,255,140,.35)', x - 1, y - 1, 3, 3); px(ctx, '#eaff9a', x, y); } } }
// --------- décors ----------
export function decorRoute(ctx, t = 0, defil = 0) {   // route de forêt qui défile (marche de l'intro)
  ciel(ctx, ['#140f26', '#231840', '#3b2452', '#62314f', '#8a4250'], 86); etoiles(ctx, t, 50, 56, 3); lune(ctx, 262, 26);
  montagnes(ctx, 84, 22, '#2c2347', 38, defil * .1);
  montagnes(ctx, 94, 16, '#231c3a', 24, defil * .2 + 40);
  foret(ctx, 104, '#15301f', '#1c3d27', 11, 18, 14, 4, -defil * .4);
  px(ctx, '#1f3a24', 0, 104, SW, 14); foret(ctx, 118, '#18382a', '#234a33', 17, 24, 16, 9, -defil * .7);
  px(ctx, '#27402a', 0, 116, SW, 64); herbe(ctx, 116, 180, 5, '#2f4d31', '#213a25', '#3d6b3f');
  route(ctx, 128, 160, 8, -defil);
  // buissons au premier plan qui défilent vite
  const r = graine(21); for (let i = 0; i < 6; i++) { const x = ((i * 70 - defil * 1.3) % 420 + 420) % 420 - 50; disque(ctx, '#102418', x, 176, 18, 10); disque(ctx, '#173522', x + 4, 174, 12, 7); }
  lucioles(ctx, t, 10, 90, 130, 2);
}
export function decorEmbuscade(ctx, t = 0) {
  ciel(ctx, ['#140f26', '#231840', '#3b2452', '#62314f', '#8a4250'], 86); etoiles(ctx, t, 50, 56); lune(ctx, 262, 26);
  montagnes(ctx, 84, 22, '#2c2347', 38, 0); montagnes(ctx, 94, 16, '#231c3a', 24, 40);
  foret(ctx, 104, '#15301f', '#1c3d27', 11, 18, 14, 4);
  px(ctx, '#27402a', 0, 100, SW, 80); herbe(ctx, 100, 180, 5, '#2f4d31', '#213a25', '#3d6b3f');
  route(ctx, 120, 152, 8);
  // ruisseau et pont (droite)
  for (let y = 100; y < 180; y++) { const x = 250 + Math.round(3 * Math.sin(y / 11)); px(ctx, '#24434d', x, y, 22, 1); px(ctx, (y + Math.floor(t / 200)) % 6 ? '#2f5863' : '#5f95a3', x + 4 + (y % 5), y, 3, 1); }
  for (let x = 240; x < 286; x += 3) { px(ctx, '#7a5a36', x, 118, 2, 36); px(ctx, '#4e3a22', x + 2, 118, 1, 36); }
  px(ctx, '#3b2a18', 238, 116, 50, 2); px(ctx, '#3b2a18', 238, 153, 50, 2);
  for (const x of [240, 262, 284]) { px(ctx, '#5c4128', x, 106, 3, 12); px(ctx, '#5c4128', x, 150, 3, 10); } px(ctx, '#6e5030', 240, 107, 47, 2); px(ctx, '#6e5030', 240, 151, 47, 2);
  // fossé (bas gauche)
  disque(ctx, '#142016', 60, 172, 64, 12); disque(ctx, '#1d3a40', 58, 174, 48, 6); for (let i = 0; i < 8; i++) px(ctx, '#4f7f8c', 30 + i * 8, 173 + (i % 2), 4, 1);
  for (let i = 0; i < 14; i++) { const x = 8 + i * 9; px(ctx, '#3d6b3f', x, 158 - (i % 3) * 2, 1, 8); px(ctx, '#6b5a3a', x, 156 - (i % 3) * 2, 1, 2); }
  // rocher (milieu)
  disque(ctx, '#3c3c46', 172, 104, 22, 12); disque(ctx, '#55555f', 168, 101, 18, 9); disque(ctx, '#70707a', 162, 97, 8, 4); px(ctx, '#2a2a32', 152, 112, 40, 2);
  for (let i = 0; i < 6; i++) px(ctx, '#3a6b3c', 156 + i * 5, 93 + (i % 2) * 2, 3, 1);
  chene(ctx, 58, 118);
  lucioles(ctx, t, 12, 80, 140, 2);
}
export function decorCamp(ctx, t = 0) {
  ciel(ctx, ['#0b0818', '#140f26', '#1c1433', '#241a3c'], 70); etoiles(ctx, t, 60, 60, 5);
  foret(ctx, 92, '#0f2217', '#15301f', 10, 22, 16, 6); px(ctx, '#142a1b', 0, 92, SW, 16); foret(ctx, 110, '#12281b', '#193825', 14, 28, 14, 12);
  px(ctx, '#1d2a1c', 0, 106, SW, 74); herbe(ctx, 106, 180, 9, '#243423', '#172216', '#2f4d31');
  // lumière du feu (halo tramé)
  const fx = 160, fy = 150;
  for (let r = 90; r > 0; r -= 10) { const a = .07 * (1 - r / 100); disque(ctx, `rgba(255,140,50,${a})`, fx, fy - 6, r, r * .55); }
  // broche et sanglier
  px(ctx, '#3b2818', 132, 118, 3, 34); px(ctx, '#3b2818', 186, 118, 3, 34); px(ctx, '#2a1c10', 129, 118, 9, 2); px(ctx, '#2a1c10', 183, 118, 9, 2); px(ctx, '#8c6a45', 126, 124, 70, 2);
  disque(ctx, '#5c3520', 160, 126, 20, 9); disque(ctx, '#8a4f2a', 158, 124, 18, 7); disque(ctx, '#b06a38', 154, 121, 9, 3);
  px(ctx, '#6b3d22', 178, 120, 9, 8); px(ctx, '#8a4f2a', 179, 121, 6, 5); px(ctx, '#f0e0c0', 186, 126, 3, 1); px(ctx, '#f0e0c0', 186, 123, 2, 1); px(ctx, '#2a1408', 182, 122, 1, 1);
  for (const x of [146, 152, 166, 172]) px(ctx, '#4a2814', x, 132, 3, 7);
  // feu : bûches, braises, flammes animées et étincelles
  px(ctx, '#3b2a1c', 144, 152, 32, 4); px(ctx, '#2a1e14', 148, 150, 24, 3); px(ctx, '#56402a', 144, 152, 32, 1);
  for (let i = 0; i < 10; i++) px(ctx, (i + Math.floor(t / 150)) % 3 ? '#e8522a' : '#ffb347', 148 + i * 2.4, 149, 2, 1);
  const k = Math.floor(t / 110);
  [[150, 10], [155, 16], [160, 20], [165, 15], [170, 11]].forEach(([x, h], i) => { const hh = h + ((k + i * 2) % 4) - 1;
    for (let j = 0; j < hh; j++) { const w = Math.max(1, Math.round(3 * (1 - j / hh))); px(ctx, j < hh * .4 ? '#f7b13c' : j < hh * .75 ? '#e8522a' : '#a8281c', x - w + ((k + j + i) % 3 === 0 ? 1 : 0), 149 - j, 2 * w, 1); }
    px(ctx, '#ffe9a0', x, 146, 1, 2); });
  const r = graine(k); for (let i = 0; i < 4; i++) px(ctx, '#ffd070', 150 + r() * 20, 120 + r() * 22);
  // rondins
  px(ctx, '#4a3020', 214, 152, 36, 7); px(ctx, '#6e4c30', 214, 152, 36, 2); disque(ctx, '#8c6a45', 250, 155, 3, 4); disque(ctx, '#5c3a24', 250, 155, 1, 2);
  lucioles(ctx, t, 8, 90, 140, 4);
}
export function decorCarte(ctx, etape = 0) {
  // parchemin vieilli
  ctx.fillStyle = '#d9c497'; ctx.fillRect(0, 0, SW, SH); const r = graine(11);
  for (let i = 0; i < 1400; i++) px(ctx, r() < .5 ? '#cfb785' : '#e6d6ae', r() * SW, r() * SH, 2, 1);
  for (let i = 0; i < 18; i++) disque(ctx, 'rgba(140,100,50,.06)', r() * SW, r() * SH, 10 + r() * 20, 6 + r() * 10);
  for (let x = 0; x < SW; x++) { px(ctx, 'rgba(90,60,30,.35)', x, 0, 1, 3 + Math.round(2 * Math.sin(x / 7))); px(ctx, 'rgba(90,60,30,.35)', x, SH - 3 - Math.round(2 * Math.sin(x / 9)), 1, 4); }
  for (let y = 0; y < SH; y++) { px(ctx, 'rgba(90,60,30,.35)', 0, y, 3 + Math.round(2 * Math.sin(y / 6)), 1); px(ctx, 'rgba(90,60,30,.35)', SW - 4, y, 4, 1); }
  const ink = '#4a3420', ink2 = '#7a5a36';
  // mer / lac en haut à gauche
  disque(ctx, '#9bb4ab', 34, 28, 30, 16); for (let i = 0; i < 5; i++) px(ctx, '#7f9d94', 18 + i * 7, 24 + (i % 2) * 6, 4, 1);
  // montagnes (haut droite)
  for (const [x, y, h] of [[230, 56, 24], [252, 48, 30], [276, 56, 22], [296, 50, 26], [212, 62, 16]]) { for (let j = 0; j < h; j++) { px(ctx, '#a68d6a', x - j * .9, y - h + j, 1 + j * .9, 1); px(ctx, '#8a7252', x, y - h + j, j * .9, 1); } px(ctx, '#f2ead6', x - 3, y - h + 1, 6, 3); px(ctx, ink, x - h * .9, y, h * 1.8, 1); }
  // forêt centrale (petits arbres dessinés)
  for (let i = 0; i < 70; i++) { const x = 70 + r() * 120, y = 70 + r() * 70; if (Math.hypot(x - 130, y - 110) < 14) continue; px(ctx, '#4f6b3a', x - 2, y - 4, 5, 3); px(ctx, '#5f7d45', x - 1, y - 6, 3, 2); px(ctx, '#3a5229', x - 2, y - 1, 5, 1); px(ctx, '#5a3f24', x, y, 1, 2); }
  // rivière sinueuse avec pont
  for (let y = 4; y < SH - 4; y++) { const x = 206 + Math.round(8 * Math.sin(y / 14)); px(ctx, '#6f97a8', x, y, 4, 1); px(ctx, '#8fb3c2', x + 1, y, 1, 1); }
  const yb = 118, xb = 206 + Math.round(8 * Math.sin(yb / 14)); px(ctx, '#6b4a2b', xb - 3, yb - 1, 10, 3); px(ctx, ink, xb - 3, yb - 2, 10, 1); px(ctx, ink, xb - 3, yb + 2, 10, 1);
  // village en cendres (gauche bas)
  for (const [x, y] of [[30, 140], [44, 146], [24, 152], [52, 136]]) { px(ctx, '#6a5446', x, y, 9, 6); px(ctx, '#3a2c24', x + 1, y - 4, 7, 4); px(ctx, '#2a201a', x + 3, y + 2, 3, 4); }
  for (let i = 0; i < 10; i++) disque(ctx, 'rgba(90,80,75,.45)', 34 + i * 2, 128 - i * 3, 3 + i * .4);
  // donjon du seigneur
  px(ctx, '#4a4048', 262, 98, 26, 30); px(ctx, '#5d5260', 264, 100, 8, 26); for (let i = 0; i < 6; i++) px(ctx, '#4a4048', 260 + i * 5, 94, 3, 4);
  px(ctx, '#4a4048', 256, 84, 9, 44); px(ctx, '#4a4048', 285, 84, 9, 44); for (const x of [256, 260, 285, 289]) px(ctx, '#4a4048', x, 80, 3, 4);
  px(ctx, '#1b1620', 270, 114, 8, 14); px(ctx, '#e8c050', 259, 96, 2, 2); px(ctx, '#e8c050', 288, 96, 2, 2);
  px(ctx, '#3a2c24', 289, 68, 1, 12); px(ctx, '#9a2b27', 290, 68, 8, 5); px(ctx, '#7a1f1d', 290, 71, 6, 2);
  // chemin en pointillés : village → forêt (embuscade) → rivière → donjon
  const pts = []; for (let k = 0; k <= 60; k++) { const u = k / 60; pts.push([48 + u * 222 + Math.sin(u * 7) * 6, 138 - u * 24 - Math.sin(u * 3.2) * 18]); }
  const fait = Math.min(60, 22 + etape * 14);
  pts.forEach(([x, y], k) => { if (k % 2) return; px(ctx, k <= fait ? '#8e1f22' : ink2, x, y, 2, 2); });
  const [ex, ey] = pts[22]; for (let i = -3; i <= 3; i++) { px(ctx, '#8e1f22', ex + i, ey - 6 + i, 1, 1); px(ctx, '#8e1f22', ex + i, ey - 6 - i, 1, 1); }
  // personnages sur la carte (petit jeton)
  const [hx, hy] = pts[Math.min(60, fait)]; disque(ctx, '#2a1d14', hx + 1, hy - 3, 4); disque(ctx, '#e2b33c', hx + 1, hy - 4, 3); px(ctx, '#2f4fa8', hx, hy - 5, 2, 2);
  // rose des vents
  const cx = 290, cy = 154; for (let i = -10; i <= 10; i++) { px(ctx, ink, cx + i, cy); px(ctx, ink, cx, cy + i); } for (let i = -4; i <= 4; i++) { px(ctx, ink2, cx + i, cy + i); px(ctx, ink2, cx + i, cy - i); }
  disque(ctx, '#8e1f22', cx, cy, 2); px(ctx, ink, cx - 2, cy - 17, 5, 1); px(ctx, ink, cx - 2, cy - 16, 1, 3); px(ctx, ink, cx + 2, cy - 16, 1, 3); px(ctx, ink, cx - 1, cy - 15, 1, 1); px(ctx, ink, cx + 1, cy - 14, 1, 1);
  // étiquettes
  ctx.fillStyle = ink; ctx.font = 'bold 8px Georgia, serif';
  ctx.lineWidth = 3; ctx.strokeStyle = '#e2d2a6'; for (const [t, x, y] of [['Village', 20, 168], ['Forêt', 108, 64], ['Embuscade', ex - 22, ey - 14], ['Donjon du seigneur', 230, 144], ['Monts gris', 228, 20]]) { ctx.strokeText(t, x, y); ctx.fillText(t, x, y); }
  ctx.font = 'italic 10px Georgia, serif'; ctx.fillText('La route du donjon', 90, 16);
}

// --------- personnages (dessinés en code, ombrés, marche en 4 temps) ----------
const CORPS = {
  paladin: { peau: ['#8a7cc4', '#6a5ca6', '#a698de'], cheveux: ['#eef0f6', '#b8bfd0'], long: true },
  druide: { peau: ['#8a7cc4', '#6a5ca6', '#a698de'], cheveux: ['#22887e', '#135650'], long: true },
  brigand: { peau: ['#b08d5c', '#8a6a42', '#c9a673'] },
};
const cache = new Map();
function silhouette(type, pas, opts) {
  const cle = type + pas + JSON.stringify(opts); if (cache.has(cle)) return cache.get(cle);
  const c = document.createElement('canvas'); c.width = 30; c.height = 44; const g = c.getContext('2d'), P = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const C = CORPS[type], [pk, pS, pL] = C.peau, K = '#14101a';
  const jambe = [[0, 0], [2, -1], [0, 0], [-2, -1]][pas % 4], jambe2 = [-jambe[0], jambe[1] ? 0 : 0];
  const dos = opts.dos;
  // ---- jambes et bottes ----
  const bas = type === 'paladin' ? ['#8a91a3', '#c9ced9'] : type === 'druide' ? null : ['#4a3a30', '#5e4a3c'];
  if (bas) {
    for (const [dx, lift, col] of [[jambe2[0], 0, bas[0]], [jambe[0], jambe[1], bas[1]]]) { P(K, 11 + dx, 30 + lift, 5, 10); P(col, 12 + dx, 30 + lift, 3, 9); P(type === 'paladin' ? '#3a3f4c' : '#2a1d14', 11 + dx, 38 + lift, 6, 3); P(K, 11 + dx, 41 + lift, 6, 1); }
  }
  // ---- cape (derrière) ----
  if (type === 'paladin') { P(K, 7, 17, 4, 21); P('#1d3270', 8, 18, 3, 20); P('#2f4fa8', 8, 18, 1, 18); }
  // ---- buste ----
  if (type === 'paladin') {
    P(K, 9, 16, 12, 16); P('#c9ced9', 10, 17, 10, 14); P('#8a91a3', 17, 17, 3, 14); P('#f4f6fb', 11, 18, 2, 6);
    P('#2f4fa8', 12, 21, 6, 11); P('#1d3270', 16, 21, 2, 11); P('#e2b33c', 14, 23, 2, 6); P('#e2b33c', 13, 25, 4, 1); P('#a47a1c', 12, 31, 6, 1);   // tabard et croix d'or
    P(K, 8, 15, 6, 5); P('#dfe3ec', 9, 16, 4, 3); P(K, 17, 15, 6, 5); P('#aeb5c4', 18, 16, 4, 3);   // épaulières
    P('#6b4a2b', 10, 29, 10, 2); P('#e2b33c', 14, 29, 2, 2);   // ceinture
  } else if (type === 'druide') {
    const s = pas % 2 ? 1 : 0;
    P(K, 9, 16, 12, 27); P('#3f8f4e', 10, 17, 10, 25); P('#27633a', 16, 17, 4, 25); P('#5aa866', 11, 18, 2, 10);
    P('#8fd07a', 10, 17, 1, 1); P('#8fd07a', 14, 19, 2, 1); for (let y = 24; y < 42; y += 4) P('#27633a', 12 + s, y, 1, 3);
    P('#e2b33c', 14, 20, 2, 2); P('#a47a1c', 10, 27, 10, 1);   // pendentif, ceinture
    P('#8fd07a', 10, 41, 10, 1); P(K, 9, 42, 12, 1);
  } else {
    P(K, 9, 17, 12, 15); P('#8a5a3a', 10, 18, 10, 13); P('#5c3a24', 17, 18, 3, 13); P('#b08d5c', 11, 19, 1, 6); P('#3a2414', 10, 27, 10, 2); P('#c9a227', 14, 27, 2, 2);
  }
  // ---- bras ----
  const bras = type === 'paladin' ? '#aeb5c4' : type === 'druide' ? '#3f8f4e' : '#7a4a2a';
  if (opts.liee) { P(K, 11, 24, 8, 4); P(bras, 12, 25, 6, 2); P('#c9a66b', 13, 24, 4, 4); P('#8a6a3a', 14, 24, 1, 4); }
  else { P(K, 19, 18 + (pas % 2), 4, 11); P(bras, 20, 19 + (pas % 2), 2, 9); P(pk, 20, 28 + (pas % 2), 2, 2); P(K, 7, 18 - (pas % 2), 4, 11); P(bras, 8, 19 - (pas % 2), 2, 9); P(pk, 8, 28 - (pas % 2), 2, 2); }
  // ---- arme / objet ----
  if (type === 'paladin' && !opts.liee) { P(K, 21, 14, 3, 18); P('#f4f6fb', 22, 15, 1, 14); P('#c9ced9', 22, 15, 1, 1); P('#e2b33c', 20, 28, 5, 1); P('#6b4a2b', 22, 29, 1, 3); }
  if (type === 'druide' && !opts.liee) { P('#452f1b', 22, 8, 2, 34); P('#6b4a2b', 22, 8, 1, 34); P('#8fd07a', 21, 6, 4, 3); P('#5aa866', 20, 7, 1, 2); P('#eaff9a', 23, 5, 1, 1); }
  if (type === 'brigand') {
    const a = opts.arme;
    if (a === 'hache') { P('#452f1b', 22, 14, 2, 18); P('#8a91a3', 23, 12, 5, 6); P('#c9ced9', 26, 12, 2, 6); }
    else if (a === 'arc') { P('#6b4a2b', 23, 10, 1, 22); P('#6b4a2b', 22, 9, 1, 2); P('#6b4a2b', 22, 31, 1, 2); P('#e6dcc0', 21, 11, 1, 20); }
    else if (a === 'gourdin') { P('#5c3a24', 22, 14, 3, 16); P('#452f1b', 21, 12, 5, 5); }
    else { P('#c9ced9', 22, 22, 1, 7); P('#e2b33c', 21, 29, 3, 1); }
  }
  // ---- tête ----
  P(K, 9, 5, 12, 12); P(pk, 10, 6, 10, 10); P(pS, 17, 6, 3, 10); P(pL, 11, 7, 3, 2);
  if (type !== 'brigand') {   // oreilles d'elfe longues
    P(K, 3, 8, 7, 3); P(pk, 4, 9, 6, 1); P(pL, 4, 9, 2, 1); P(K, 2, 7, 2, 1);
    P(K, 20, 8, 7, 3); P(pS, 20, 9, 6, 1); P(K, 26, 7, 2, 1);
  }
  if (!dos) { P('#ffffff', 16, 10, 2, 2); P(type === 'druide' ? '#e8d36b' : type === 'paladin' ? '#7fd4ff' : '#2a1d14', 17, 10, 1, 2); P('#ffffff', 12, 10, 2, 2); P(type === 'druide' ? '#e8d36b' : type === 'paladin' ? '#7fd4ff' : '#2a1d14', 13, 10, 1, 2);
    P(pS, 14, 13, 2, 1); if (type === 'druide') { P('#c05fa0', 11, 12, 1, 1); P('#c05fa0', 18, 12, 1, 1); } }
  // cheveux / capuche
  if (type === 'brigand') {
    const col = opts.capuche || '#5c3a24'; P(K, 8, 3, 14, 6); P(col, 9, 4, 12, 4); P(K, 8, 8, 2, 8); P(col, 8, 8, 1, 7); P(K, 20, 8, 2, 8); P(col, 21, 8, 1, 7);
    P('#9a2b27', 10, 12, 10, 4); P('#5f1917', 10, 15, 10, 1); P('#ffffff', 12, 10, 2, 1); P('#ffffff', 16, 10, 2, 1);
  } else {
    const [h1, h2] = C.cheveux;
    P(K, 9, 3, 13, 5); P(h1, 10, 4, 11, 4); P(h2, 17, 4, 4, 4); P(h1, 9, 7, 3, 2); P('#ffffff', 12, 4, 3, 1);
    P(K, 8, 7, 3, type === 'druide' ? 20 : 12); P(h1, 8, 8, 2, type === 'druide' ? 18 : 10); P(K, 20, 7, 3, type === 'druide' ? 20 : 12); P(h2, 21, 8, 1, type === 'druide' ? 18 : 10);
    if (type === 'druide') { P('#8fd07a', 18, 4, 2, 2); P('#e8d36b', 19, 4, 1, 1); }   // fleur dans les cheveux
  }
  cache.set(cle, c); return c;
}
// dessine un personnage, pieds au point (x, y). dir : 1 regarde à droite, -1 à gauche
export function perso(ctx, type, x, y, { dir = 1, pas = 0, alpha = 1, liee = false, arme, capuche, secoue = 0 } = {}) {
  const c = silhouette(type, pas, { liee, arme, capuche });
  ctx.save(); ctx.globalAlpha = alpha;
  disque(ctx, 'rgba(0,0,0,.35)', x, y, 8, 2);   // ombre portée
  if (dir < 0) { ctx.translate(Math.round(x + 15 + secoue), Math.round(y - 43)); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); }
  else ctx.drawImage(c, Math.round(x - 15 + secoue), Math.round(y - 43));
  ctx.restore();
}
export function dessinerScene(canvas, { lieu = 'embuscade', etape = 0 } = {}) {
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
  if (lieu === 'carte') return decorCarte(ctx, etape);
  if (lieu === 'camp') return decorCamp(ctx, 0);
  decorEmbuscade(ctx, 0);
}
