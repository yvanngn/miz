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

// ----- décors (canvas 192 × 108) -----
const R = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
function graine(n) { let s = n; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function arbre(ctx, x, y, t = 1) {
  R(ctx, '#3b2a1c', x - 1, y - 6 * t, 3, 6 * t);
  for (const [dx, dy, r, c] of [[0, -12, 7, '#1f4a2e'], [-4, -9, 5, '#1a3d27'], [4, -9, 5, '#24573a'], [0, -16, 5, '#2b6443']]) {
    ctx.fillStyle = c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) ctx.fillRect(x + dx * t + i * t, y + dy * t + j * t, t, t);
  }
}
export function decorEmbuscade(ctx) {
  // ciel de crépuscule
  const ciel = ['#1b1430', '#2a1a3e', '#3d2347', '#5a2d47', '#7a3a45'];
  ciel.forEach((c, i) => R(ctx, c, 0, i * 9, 192, 9));
  const rnd = graine(7); ctx.fillStyle = '#f3e6a6'; for (let i = 0; i < 18; i++) ctx.fillRect(Math.floor(rnd() * 192), Math.floor(rnd() * 26), 1, 1);
  ctx.fillStyle = '#e8d9a0'; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j <= 25) ctx.fillRect(160 + i, 12 + j, 1, 1);
  // collines lointaines
  ctx.fillStyle = '#2a2440'; for (let x = 0; x < 192; x++) { const h = 40 + Math.round(5 * Math.sin(x / 13) + 3 * Math.sin(x / 5)); ctx.fillRect(x, h, 1, 60); }
  for (let x = 4; x < 192; x += 9) arbre(ctx, x + (x % 3), 50, 1);
  // herbe
  R(ctx, '#27402a', 0, 52, 192, 56); const rn = graine(3);
  for (let i = 0; i < 260; i++) { ctx.fillStyle = rn() < .5 ? '#2f4d31' : '#213a25'; ctx.fillRect(Math.floor(rn() * 192), 52 + Math.floor(rn() * 56), 1, 2); }
  // route de terre
  for (let y = 66; y < 92; y++) { const w = 192; R(ctx, y % 4 ? '#6b5338' : '#5f4a31', 0, y, w, 1); }
  ctx.fillStyle = '#4e3c28'; for (let i = 0; i < 90; i++) ctx.fillRect(Math.floor(rn() * 192), 66 + Math.floor(rn() * 26), 2, 1);
  // fossé (bas)
  R(ctx, '#1a2a1c', 0, 96, 70, 12); R(ctx, '#13201a', 0, 100, 70, 8); R(ctx, '#2c4a52', 6, 103, 58, 3);
  // pont de bois sur le ruisseau (droite)
  R(ctx, '#2c4a52', 150, 52, 14, 56); R(ctx, '#3d6670', 152, 52, 3, 56);
  for (let x = 146; x < 170; x += 3) { R(ctx, '#7a5a36', x, 64, 2, 30); R(ctx, '#4e3a22', x + 2, 64, 1, 30); }
  R(ctx, '#4e3a22', 145, 62, 26, 2); R(ctx, '#4e3a22', 145, 93, 26, 2);
  // grand chêne (gauche)
  arbre(ctx, 18, 64, 2);
  // rocher (milieu haut)
  ctx.fillStyle = '#5a5a62'; for (let j = 0; j < 12; j++) for (let i = 0; i < 20 - Math.abs(j - 6); i++) ctx.fillRect(92 + i + Math.abs(j - 6) / 2, 52 + j, 1, 1);
  R(ctx, '#77777f', 96, 53, 6, 2); R(ctx, '#3c3c44', 96, 62, 16, 2);
}
export function decorCarte(ctx, etape) {
  R(ctx, '#d8c49a', 0, 0, 192, 108); const rn = graine(11);
  for (let i = 0; i < 400; i++) { ctx.fillStyle = rn() < .5 ? '#cdb585' : '#e4d3ad'; ctx.fillRect(Math.floor(rn() * 192), Math.floor(rn() * 108), 2, 1); }
  R(ctx, '#8a6b3c', 0, 0, 192, 2); R(ctx, '#8a6b3c', 0, 106, 192, 2); R(ctx, '#8a6b3c', 0, 0, 2, 108); R(ctx, '#8a6b3c', 190, 0, 2, 108);
  // forêt
  for (let i = 0; i < 26; i++) { const x = 40 + Math.floor(rn() * 80), y = 30 + Math.floor(rn() * 50); ctx.fillStyle = '#4f6b3a'; ctx.fillRect(x, y, 3, 3); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillStyle = '#5a3f24'; ctx.fillRect(x + 1, y + 3, 1, 1); }
  // rivière
  ctx.fillStyle = '#5f8fa3'; for (let y = 2; y < 106; y++) ctx.fillRect(132 + Math.round(4 * Math.sin(y / 9)), y, 3, 1);
  // montagnes et donjon
  for (const [x, y] of [[160, 30], [172, 36], [150, 40]]) { ctx.fillStyle = '#7d6a52'; for (let j = 0; j < 10; j++) ctx.fillRect(x - j, y + j, 2 * j + 1, 1); ctx.fillStyle = '#f0e8d8'; ctx.fillRect(x - 1, y + 1, 3, 2); }
  R(ctx, '#3a3340', 166, 56, 12, 16); R(ctx, '#3a3340', 164, 52, 3, 6); R(ctx, '#3a3340', 177, 52, 3, 6); R(ctx, '#1b1620', 170, 64, 4, 8); R(ctx, '#9a2b27', 171, 48, 1, 6); R(ctx, '#9a2b27', 172, 48, 3, 2);
  // village en cendres (gauche)
  for (const x of [16, 24, 32]) { R(ctx, '#4a3a2e', x, 72, 6, 5); R(ctx, '#2c2320', x + 1, 69, 4, 3); }
  ctx.fillStyle = '#8a8078'; for (let i = 0; i < 8; i++) ctx.fillRect(18 + i * 3, 62 - (i % 3) * 2, 2, 2);
  // chemin en pointillés
  const pts = [[30, 80], [50, 74], [70, 66], [90, 60], [110, 58], [132, 60], [150, 62], [168, 66]];
  pts.forEach(([x, y], i) => { ctx.fillStyle = i <= etape * 2 + 2 ? '#7a1f1d' : '#8a6b3c'; ctx.fillRect(x, y, 2, 2); });
  // repère de l'embuscade
  ctx.fillStyle = '#7a1f1d'; for (let i = -2; i <= 2; i++) { ctx.fillRect(100 + i, 56 + i, 1, 1); ctx.fillRect(100 + i, 56 - i, 1, 1); }
}
export function decorCamp(ctx, t = 0) {
  ['#0e0b1a', '#151028', '#1c1433', '#221838'].forEach((c, i) => R(ctx, c, 0, i * 12, 192, 12));
  const rnd = graine(5); ctx.fillStyle = '#f3e6a6'; for (let i = 0; i < 30; i++) ctx.fillRect(Math.floor(rnd() * 192), Math.floor(rnd() * 40), 1, 1);
  for (let x = -4; x < 200; x += 11) arbre(ctx, x + (x % 5), 56, 1.5 | 0 || 1);
  for (let x = 2; x < 196; x += 14) arbre(ctx, x, 62, 2);
  R(ctx, '#1d2a1c', 0, 62, 192, 46); const rn = graine(9);
  for (let i = 0; i < 160; i++) { ctx.fillStyle = rn() < .5 ? '#243423' : '#172216'; ctx.fillRect(Math.floor(rn() * 192), 62 + Math.floor(rn() * 46), 1, 2); }
  // lueur du feu
  for (let r = 40; r > 0; r -= 8) { ctx.fillStyle = `rgba(255,150,60,${0.05})`; for (let j = -r / 2; j <= r / 2; j++) ctx.fillRect(96 - r + Math.abs(j) , 86 + j, 2 * (r - Math.abs(j)), 1); }
  // broche et sanglier
  R(ctx, '#452f1b', 80, 72, 2, 18); R(ctx, '#452f1b', 112, 72, 2, 18); R(ctx, '#6b4a2b', 78, 74, 38, 1);
  ctx.fillStyle = '#7a4a2a'; for (let j = -4; j <= 4; j++) { const w = Math.round(12 * Math.sqrt(1 - (j / 5) ** 2)); ctx.fillRect(97 - w, 75 + j, 2 * w, 1); }
  R(ctx, '#5c3520', 85, 77, 24, 2); R(ctx, '#a8683a', 90, 72, 10, 1); R(ctx, '#7a4a2a', 106, 73, 5, 4); R(ctx, '#f0e0c0', 110, 76, 2, 1); R(ctx, '#3a2414', 88, 79, 2, 3); R(ctx, '#3a2414', 103, 79, 2, 3);
  // feu (flammes qui bougent avec t)
  R(ctx, '#3b2a1c', 88, 90, 18, 2); R(ctx, '#2a1e14', 90, 88, 14, 2);
  const fl = [[92, 4], [95, 7], [98, 5], [101, 6]]; fl.forEach(([x, h], i) => { const hh = h + ((t + i) % 3); R(ctx, '#e8522a', x, 88 - hh, 3, hh); R(ctx, '#f7b13c', x + 1, 88 - hh + 2, 1, hh - 2); });
  R(ctx, '#ffe14d', 96, 85, 2, 3);
  // rondins
  R(ctx, '#5c3a24', 124, 90, 20, 4); R(ctx, '#7a5a36', 124, 90, 20, 1); R(ctx, '#8c6a45', 142, 90, 2, 4);
}
function pose(ctx, nom, x, y, inverse = false, attache = false) {
  grille(ctx, SPRITES[nom], x, y, 1, inverse);
  if (attache) { ctx.fillStyle = '#c9a66b'; for (const dy of [8, 10, 12]) ctx.fillRect(x + 1, y + dy, 12, 1); R(ctx, '#5c3a24', x + 6, y + 2, 2, 20); }
}
export function dessinerScene(canvas, { lieu = 'embuscade', etape = 0, heros = {}, ennemis = [], touches = {} } = {}) {
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
  if (lieu === 'carte') { decorCarte(ctx, etape); return; }
  if (lieu === 'camp') { decorCamp(ctx, Math.floor(Date.now() / 200)); pose(ctx, 'paladin', 56, 66, false, true); pose(ctx, 'druide', 128, 70, true); return; }
  decorEmbuscade(ctx);
  if (lieu === 'duel') {
    [['druide', 64, 68, false], ['paladin', 104, 66, true]].forEach(([k, x, y, inv]) => { const h = heros[k]; if (h?.pv <= 0) ctx.globalAlpha = .45; grille(ctx, SPRITES[k], x, y, 1, inv); ctx.globalAlpha = 1;
      if (h) { R(ctx, '#1c1613', x, y - 3, 14, 2); R(ctx, k === 'paladin' ? '#c9a227' : '#4f9a5b', x, y - 3, Math.round(14 * Math.max(0, h.pv) / h.pvMax), 2); } });
    ctx.fillStyle = '#3b2a1c'; for (const [x, y] of [[30, 66], [100, 56], [150, 60], [26, 100]]) ctx.fillRect(x, y, 12, 2);
    return;
  }
  const pos = [[34, 46], [96, 36], [151, 46], [26, 86]];   // chêne, rocher, pont, fossé
  ennemis.forEach((e, i) => { if (e.pv <= 0) { R(ctx, '#3b2a1c', pos[i][0] - 2, pos[i][1] + 18, 16, 2); return; }
    const [x, y] = pos[i], dx = touches['e' + i] ? 2 : 0; grille(ctx, SPRITES.brigand, x + dx, y, 1, true);
    if (e.entrave) { ctx.fillStyle = '#8fd07a'; for (let k = 0; k < 14; k += 3) ctx.fillRect(x + k, y + 16 + (k % 2), 2, 3); }
    R(ctx, '#1c1613', x, y - 3, 14, 2); R(ctx, '#c23a36', x, y - 3, Math.round(14 * e.pv / e.pvMax), 2); });
  [['paladin', 80, 66], ['druide', 62, 68]].forEach(([k, x, y]) => { const h = heros[k]; if (!h) return;
    if (h.pv <= 0) { ctx.globalAlpha = .45; }
    grille(ctx, SPRITES[k], x - (touches[k] ? 2 : 0), y); ctx.globalAlpha = 1;
    R(ctx, '#1c1613', x, y - 3, 14, 2); R(ctx, k === 'paladin' ? '#c9a227' : '#4f9a5b', x, y - 3, Math.round(14 * Math.max(0, h.pv) / h.pvMax), 2); });
}
