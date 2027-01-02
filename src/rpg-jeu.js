// La Chronique : moteur de jeu (scène plein écran, marche, bulles, combat aux dés animés sur la scène).
// Le serveur garde l'état partagé (combat, chapitres) ; ici, seulement l'affichage et les animations.
import { PAL, SPRITES, grille, decorEmbuscade, decorCamp, decorCarte } from './rpg-art.js';

const W = 192, H = 108;
const POS_ENNEMIS = [[34, 46], [96, 36], [151, 46], [26, 86]];   // chêne, rocher, pont, fossé

export function creerJeu(racine, rappels) {
  racine.innerHTML = `<div class="jeu-rpg"><canvas width="${W}" height="${H}"></canvas><div class="calque"></div></div>`;
  const cv = racine.querySelector('canvas'), ctx = cv.getContext('2d'), calque = racine.querySelector('.calque');
  ctx.imageSmoothingEnabled = false;
  const J = {
    lieu: 'embuscade', heros: { paladin: { x: 20, y: 66, vx: 20, pv: 1, pvMax: 1 }, druide: { x: 6, y: 68, vx: 6, pv: 1, pvMax: 1 } },
    ennemis: [], effets: [], bulle: null, t: 0, cibleVisee: null, titre: null, fondu: 0, cachesVisibles: false,
  };
  let raf = 0, dernier = performance.now();
  const boucle = now => {
    raf = requestAnimationFrame(boucle);   // en tête : une erreur de dessin ne fige pas le jeu
    const dt = Math.min(50, now - dernier); dernier = now; J.t += dt;
    for (const h of Object.values(J.heros)) { const d = h.vx - h.x; if (Math.abs(d) > .4) { h.x += Math.sign(d) * Math.min(Math.abs(d), dt * .03); h.marche = true; h.dir = Math.sign(d); } else h.marche = false; }
    J.effets = J.effets.filter(f => (f.age += dt) < f.vie);
    dessiner();
  };
  function dessiner() {
    if (J.lieu === 'camp') decorCamp(ctx, Math.floor(J.t / 180)); else if (J.lieu === 'carte') decorCarte(ctx, 0); else decorEmbuscade(ctx);
    if (J.lieu === 'carte') return;
    // brigands
    J.ennemis.forEach((e, i) => {
      const [x, y] = POS_ENNEMIS[i] || [120, 60];
      if (e.pv <= 0) { ctx.fillStyle = '#3b2a1c'; ctx.fillRect(x - 1, y + 18, 16, 2); return; }
      if (!J.cachesVisibles && !e.visible) return;
      const secoue = J.effets.some(f => f.type === 'coup' && f.cible === 'e' + i && f.age < 250) ? (Math.floor(J.t / 40) % 2 ? 1 : -1) : 0;
      grille(ctx, SPRITES.brigand, x + secoue, y, 1, true);
      if (e.entrave) { ctx.fillStyle = '#8fd07a'; for (let k = 0; k < 14; k += 3) ctx.fillRect(x + k, y + 16 + (k % 2), 2, 3); }
      barre(x, y - 3, e.pv, e.pvMax, '#c23a36');
      if (J.cibleVisee === i) { ctx.fillStyle = '#ffe14d'; const b = Math.floor(J.t / 250) % 2; ctx.fillRect(x + 5, y - 8 - b, 4, 2); ctx.fillRect(x + 6, y - 6 - b, 2, 1); }
    });
    // héros
    const camp = J.lieu === 'camp';
    for (const [k, h] of Object.entries(J.heros)) {
      if (h.cache) continue;
      const pas = h.marche ? (Math.floor(J.t / 140) % 2) : 0, inv = J.lieu === 'duel' ? k === 'paladin' : h.dir < 0;
      const secoue = J.effets.some(f => f.type === 'coup' && f.cible === k && f.age < 250) ? (Math.floor(J.t / 40) % 2 ? 1 : -1) : 0;
      ctx.globalAlpha = h.pv <= 0 || h.dort ? .5 : 1;
      grille(ctx, SPRITES[k], Math.round(h.x) + secoue, Math.round(h.y) - pas, 1, inv);
      ctx.globalAlpha = 1;
      if (h.attache) { ctx.fillStyle = '#c9a66b'; for (const dy of [8, 10, 12]) ctx.fillRect(Math.round(h.x) + 1, h.y + dy, 12, 1); ctx.fillStyle = '#5c3a24'; ctx.fillRect(Math.round(h.x) + 6, h.y + 2, 2, 20); }
      if (h.dort) { ctx.fillStyle = '#cfd8ff'; const z = Math.floor(J.t / 400) % 3; ctx.fillRect(h.x + 12 + z, h.y - 4 - z * 2, 2, 2); }
      if (!camp && J.montrerPv) barre(Math.round(h.x), h.y - 3, h.pv, h.pvMax, k === 'paladin' ? '#e2b33c' : '#4fbf64');
    }
    // effets : dé qui roule, chiffres qui montent, éclats
    for (const f of J.effets) {
      const p = f.age / f.vie;
      if (f.type === 'de') {
        const roule = f.age < 520, v = roule ? 1 + Math.floor((J.t / 60) % 20) : f.valeur;
        const y = f.y - 10 - Math.round(6 * Math.sin(Math.min(1, f.age / 520) * Math.PI));
        de20(f.x, y, v, !roule && f.valeur === 20 ? '#f2c94c' : !roule && f.valeur === 1 ? '#a33' : '#e9dcc0');
      } else if (f.type === 'nombre' && f.age > (f.retard || 0)) {
        const q = (f.age - (f.retard || 0)) / (f.vie - (f.retard || 0));
        texte(f.txt, f.x, f.y - 6 - Math.round(q * 10), f.coul);
      } else if (f.type === 'eclat' && f.age > (f.retard || 0)) {
        ctx.fillStyle = f.coul; const r = 2 + Math.round(p * 5);
        for (let a = 0; a < 6; a++) ctx.fillRect(Math.round(f.x + Math.cos(a) * r), Math.round(f.y + Math.sin(a) * r), 1, 1);
      } else if (f.type === 'lune') {
        ctx.fillStyle = `rgba(200,210,255,${.5 * Math.sin(p * Math.PI)})`; ctx.fillRect(0, 0, W, H);
      }
    }
    if (J.titre) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 40, W, 26); texte(J.titre, W / 2 - J.titre.length * 2, 50, '#f3e6a6'); }
  }
  function barre(x, y, v, max, coul) { ctx.fillStyle = '#1c1613'; ctx.fillRect(x, y, 14, 2); ctx.fillStyle = coul; ctx.fillRect(x, y, Math.max(0, Math.round(14 * v / max)), 2); }
  function de20(x, y, v, fond) {
    ctx.fillStyle = '#14101a'; ctx.fillRect(x - 1, y - 1, 11, 11); ctx.fillStyle = fond; ctx.fillRect(x, y, 9, 9);
    ctx.fillStyle = '#14101a'; ctx.fillRect(x, y, 1, 1); ctx.fillRect(x + 8, y, 1, 1); ctx.fillRect(x, y + 8, 1, 1); ctx.fillRect(x + 8, y + 8, 1, 1);
    const s = String(v); texte(s, x + (s.length > 1 ? 1 : 3), y + 2, '#14101a');
  }
  // petite police 3×5 pour les chiffres et quelques lettres
  const F = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000', '-': '000000111000000', ' ': '000000000000000', '!': '010010010000010', '.': '000000000000010' };
  function texte(s, x, y, coul) {
    const lettres = String(s).toUpperCase().split('');
    if (lettres.some(c => !F[c])) { ctx.fillStyle = coul; ctx.font = '6px monospace'; ctx.fillText(s, x, y + 5); return; }
    lettres.forEach((c, i) => { const g = F[c]; for (let k = 0; k < 15; k++) if (g[k] === '1') { ctx.fillStyle = '#14101a'; ctx.fillRect(x + i * 4 + (k % 3) + 1, y + Math.floor(k / 3) + 1, 1, 1); } for (let k = 0; k < 15; k++) if (g[k] === '1') { ctx.fillStyle = coul; ctx.fillRect(x + i * 4 + (k % 3), y + Math.floor(k / 3), 1, 1); } });
  }
  // position (en % du canvas) d'une entité, pour les bulles HTML
  const ancre = qui => { if (qui === 'paladin' || qui === 'druide') { const h = J.heros[qui]; return [h.x + 7, h.y]; } const i = +String(qui).replace('e', ''); const p = POS_ENNEMIS[i] || [100, 40]; return [p[0] + 7, p[1]]; };
  function bulle(qui, txt) {
    return new Promise(fin => {
      calque.innerHTML = ''; const b = document.createElement('div'); b.className = 'bulle-rpg ' + qui;
      if (qui === 'recit') { b.className = 'bulle-rpg recit'; b.textContent = txt; }
      else { const [x, y] = ancre(qui); b.style.left = Math.min(70, Math.max(2, x / W * 100 - 20)) + '%'; b.style.bottom = (100 - y / H * 100 + 2) + '%';
        b.innerHTML = `<b>${qui === 'paladin' ? 'Paladin' : qui === 'druide' ? 'Prêtresse' : 'Brigand'}</b>`; b.append(document.createTextNode(txt)); }
      calque.append(b);
      const suite = () => { calque.removeEventListener('click', suite); b.remove(); fin(); };
      setTimeout(() => calque.addEventListener('click', suite), 250);
    });
  }
  async function dialogue(lignes) { calque.classList.add('actif'); for (const [qui, txt] of lignes) { if (qui === 'brigand') { J.cachesVisibles = true; } await bulle(qui === 'brigand' ? 'e0' : qui, txt); } calque.classList.remove('actif'); }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  // rejoue un tour de combat : dés, dégâts, soins
  async function rejouer(lignes, pvFinaux) {
    for (const l of lignes) {
      if (l.t !== 'jet' && l.t !== 'soin') continue;
      const [x, y] = ancre(l.qui === 'ennemi' ? 'e0' : l.qui);
      if (l.t === 'jet') {
        J.effets.push({ type: 'de', x: x - 4, y, valeur: l.de, age: 0, vie: 1100 });
        if (l.sort) J.effets.push({ type: 'lune', age: 0, vie: 1200 });
        await pause(560);
        const [cx, cy] = ancre(l.cible ?? 'e0');
        if (l.ok && l.dg) { J.effets.push({ type: 'coup', cible: l.cible, age: 0, vie: 400 }, { type: 'nombre', txt: '-' + l.dg, x: cx - 4, y: cy, coul: '#ff6a5a', age: 0, vie: 900 }, { type: 'eclat', x: cx, y: cy + 8, coul: '#fff2b0', age: 0, vie: 300 });
          const cible = l.cible.startsWith('e') ? J.ennemis[+l.cible.slice(1)] : J.heros[l.cible]; if (cible) cible.pv = Math.max(l.cible === 'druide' && J.lieu === 'duel' ? 1 : 0, cible.pv - l.dg); }
        else if (l.ok && l.sort) { J.heros.paladin.dort = true; }
        else if (l.ok) J.effets.push({ type: 'nombre', txt: l.action === 'Racines' ? 'ok' : '!', x: cx - 2, y: cy, coul: '#8fd07a', age: 0, vie: 800 });
        else J.effets.push({ type: 'nombre', txt: l.de === 1 ? '1!' : '-0', x: cx - 4, y: cy, coul: '#cfc6b8', age: 0, vie: 800 });
        await pause(520);
      } else {
        J.effets.push({ type: 'de', x: x - 10, y, valeur: l.des[0], age: 0, vie: 1000 }, { type: 'de', x: x + 2, y, valeur: l.des[1], age: 0, vie: 1000 });
        await pause(560); const [cx, cy] = ancre(l.cible || 'paladin');
        J.effets.push({ type: 'nombre', txt: '+' + (l.gain ?? 0), x: cx - 4, y: cy, coul: '#8fe08a', age: 0, vie: 900 });
        const h = J.heros[l.cible || 'paladin']; if (h) h.pv = Math.min(h.pvMax, h.pv + (l.gain ?? 0));
        await pause(480);
      }
    }
    if (pvFinaux) rappels.majPv?.(pvFinaux);
  }
  function toucher(ev) {
    if (calque.classList.contains('actif')) return;
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
    const i = J.ennemis.findIndex((e, k) => e.pv > 0 && (J.cachesVisibles || e.visible) && POS_ENNEMIS[k] && x >= POS_ENNEMIS[k][0] - 3 && x <= POS_ENNEMIS[k][0] + 17 && y >= POS_ENNEMIS[k][1] - 6 && y <= POS_ENNEMIS[k][1] + 21);
    if (i >= 0) return rappels.viser?.(i);
    rappels.sol?.(x, y);
  }
  cv.addEventListener('click', toucher);
  raf = requestAnimationFrame(boucle);
  const garde = setInterval(() => { if (!document.body.contains(cv)) { cancelAnimationFrame(raf); clearInterval(garde); } }, 1000);
  return { J, dialogue, bulle, rejouer, pause, arreter: () => cancelAnimationFrame(raf) };
}
