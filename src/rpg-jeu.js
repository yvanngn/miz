// La Chronique : moteur de jeu (scène 320 × 180, marche, bulles, combat aux dés animés sur la scène).
// Le serveur garde l'état partagé (combat, chapitres) ; ici, seulement l'affichage et les animations.
import { SW as W, SH as H, perso, decorEmbuscade, decorCamp, decorCarte, decorRoute } from './rpg-art.js';

// pieds des brigands à leurs cachettes : chêne, rocher, pont, fossé
export const POS_ENNEMIS = [[84, 120], [176, 100], [264, 122], [76, 168]];
const ARMES = ['hache', 'dague', 'arc', 'gourdin'], CAPUCHES = ['#4a3020', '#3a3440', '#6b4a2b', '#2e3a2a'];

export function creerJeu(racine, rappels) {
  racine.innerHTML = `<div class="jeu-rpg"><canvas width="${W}" height="${H}"></canvas><div class="calque"></div></div>`;
  const cv = racine.querySelector('canvas'), ctx = cv.getContext('2d'), calque = racine.querySelector('.calque');
  ctx.imageSmoothingEnabled = false;
  const J = {
    lieu: 'embuscade', defil: 0, defile: false,
    heros: { paladin: { x: 40, y: 144, vx: 40, pv: 1, pvMax: 1, dir: 1 }, druide: { x: 14, y: 146, vx: 14, pv: 1, pvMax: 1, dir: 1 } },
    ennemis: [], points: [], effets: [], t: 0, cibleVisee: null, titre: null, montrerPv: false, cachesVisibles: false,
  };
  let raf = 0, dernier = performance.now();
  const boucle = now => {
    raf = requestAnimationFrame(boucle);   // en tête : une erreur de dessin ne fige pas le jeu
    const dt = Math.min(50, now - dernier); dernier = now; J.t += dt;
    if (J.defile) J.defil += dt * .035;
    for (const h of Object.values(J.heros)) { const d = h.vx - h.x; if (Math.abs(d) > .5) { h.x += Math.sign(d) * Math.min(Math.abs(d), dt * .045); h.marche = true; h.dir = Math.sign(d); } else h.marche = J.defile; }
    J.effets = J.effets.filter(f => (f.age += dt) < f.vie);
    try { dessiner(); } catch (err) { console.error(err); }
  };
  const secousse = cle => J.effets.some(f => f.type === 'coup' && f.cible === cle && f.age < 280) ? (Math.floor(J.t / 40) % 2 ? 2 : -2) : 0;
  function dessiner() {
    const L = J.lieu;
    if (L === 'camp') decorCamp(ctx, J.t); else if (L === 'carte') return decorCarte(ctx, 0); else if (L === 'route') decorRoute(ctx, J.t, J.defil); else decorEmbuscade(ctx, J.t);
    // tout ce qui est sur la scène, trié par profondeur (y des pieds)
    const objets = [];
    J.ennemis.forEach((e, i) => { const [x, y] = POS_ENNEMIS[i] || [200, 120];
      if (e.pv <= 0) { if (e.vaincu !== false && (J.cachesVisibles || e.visible || J.montrerPv)) objets.push({ y: y - 30, f: () => { ctx.fillStyle = '#3b2a1c'; ctx.fillRect(x - 10, y - 2, 22, 3); ctx.fillStyle = '#9a2b27'; ctx.fillRect(x - 4, y - 3, 8, 2); crane(x - 4, y - 14); if (J.montrerPv) nom(e.nom, x, y + 2, '#8a8078'); } }); return; }
      if (!J.cachesVisibles && !e.visible) return;
      objets.push({ y, f: () => {
        perso(ctx, 'brigand', x, y, { dir: -1, pas: 0, arme: ARMES[i], capuche: CAPUCHES[i], secoue: secousse('e' + i) });
        if (e.entrave) { ctx.fillStyle = '#5aa866'; for (let k = -8; k < 10; k += 3) { ctx.fillRect(x + k, y - 10 + (k % 2), 2, 10); ctx.fillStyle = k % 2 ? '#8fd07a' : '#5aa866'; } }
        if (J.acteur === 'e' + i) halo(x, y);
        barre(x - 10, y - 48, e.pv, e.pvMax, '#d8453e');
        if (J.montrerPv) { nom(`${e.nom} ${e.pv}/${e.pvMax}`, x, y + 2, J.clignote === 'e' + i && Math.floor(J.t / 90) % 2 ? '#ffffff' : '#e8d9c0');
          const vise = J.intentions?.[i]; if (vise && !J.enTour) intention(x + 12, y - 54, e.entrave ? null : vise); }
        if (J.cibleVisee === i) { const b = Math.floor(J.t / 250) % 2; ctx.fillStyle = '#14101a'; ctx.fillRect(x - 4, y - 59 - b, 9, 5); ctx.fillStyle = '#ffe14d'; ctx.fillRect(x - 3, y - 58 - b, 7, 3); ctx.fillRect(x - 1, y - 55 - b, 3, 2); }
      } });
    });
    for (const [k, h] of Object.entries(J.heros)) {
      if (h.cache) continue;
      objets.push({ y: h.y, f: () => {
        const pas = h.marche ? Math.floor(J.t / 130) % 4 : 0, dir = L === 'duel' ? (k === 'paladin' ? -1 : 1) : h.dir || 1;
        if (h.attache) { ctx.fillStyle = '#3b2818'; ctx.fillRect(h.x - 2, h.y - 50, 5, 52); ctx.fillStyle = '#56402a'; ctx.fillRect(h.x - 2, h.y - 50, 1, 52); }
        if (J.acteur === k) halo(h.x, h.y);
        perso(ctx, k, h.x, h.y, { dir, pas, alpha: h.dort ? .55 : h.pv <= 0 ? .45 : 1, liee: h.liee || h.attache, secoue: secousse(k) });
        if (h.attache) { ctx.fillStyle = '#c9a66b'; for (const dy of [18, 22, 26]) ctx.fillRect(h.x - 8, h.y - 44 + dy, 17, 1); }
        if (h.dort) { ctx.fillStyle = '#cfd8ff'; const z = Math.floor(J.t / 450) % 3; for (let q = 0; q <= z; q++) { ctx.fillRect(h.x + 10 + q * 4, h.y - 46 - q * 5, 3, 1); ctx.fillRect(h.x + 12 + q * 4, h.y - 45 - q * 5, 1, 1); ctx.fillRect(h.x + 10 + q * 4, h.y - 44 - q * 5, 3, 1); } }
        if (J.montrerPv) { barre(h.x - 10, h.y - 48, h.pv, h.pvMax, k === 'paladin' ? '#e2b33c' : '#4fbf64'); nom(`${Math.max(0, h.pv)}/${h.pvMax}`, h.x, h.y + 2, J.clignote === k && Math.floor(J.t / 90) % 2 ? '#ffffff' : k === 'paladin' ? '#f3d67a' : '#a8e6a0'); }
      } });
    }
    objets.sort((a, b) => a.y - b.y).forEach(o => o.f());
    // points de fouille : étincelles qui scintillent
    for (const p of J.points) { if (p.fait) continue; const b = Math.floor(J.t / 180 + p.x) % 4;
      ctx.fillStyle = '#fff6b0'; ctx.fillRect(p.x - 1, p.y - 1 - b, 3, 3); ctx.fillStyle = 'rgba(255,240,150,.5)'; ctx.fillRect(p.x - 4, p.y - b, 9, 1); ctx.fillRect(p.x, p.y - 4 - b, 1, 9);
      ctx.fillStyle = '#ffe14d'; ctx.fillRect(p.x + 4, p.y - 6 + (b % 2), 1, 1); }
    // effets : dés, chiffres, éclats, lueur du sort
    for (const f of J.effets) {
      const p = f.age / f.vie;
      if (f.type === 'de') { const roule = f.age < 540, v = roule ? 1 + Math.floor((J.t / 55) % (f.faces || 20)) : f.valeur, y = f.y - 14 - Math.round(10 * Math.sin(Math.min(1, f.age / 540) * Math.PI));
        de(f.x, y, v, f.faces || 20, !roule && f.valeur === 20 && f.faces !== 6 ? '#f2c94c' : !roule && f.valeur === 1 && f.faces !== 6 ? '#c0403a' : f.faces === 6 ? '#cfe8c8' : '#efe3c6', roule); }
      else if (f.type === 'nombre' && f.age > (f.retard || 0)) { const q = (f.age - (f.retard || 0)) / (f.vie - (f.retard || 0)); texte(f.txt, f.x, f.y - 8 - Math.round(q * 14), f.coul, 3); }
      else if (f.type === 'mot') { const q = p; ctx.font = 'bold 8px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#14101a'; ctx.fillText(f.txt, f.x + 1, f.y - Math.round(q * 8) + 1); ctx.fillStyle = f.coul; ctx.fillText(f.txt, f.x, f.y - Math.round(q * 8)); ctx.textAlign = 'left'; }
      else if (f.type === 'eclat') { const r = 3 + Math.round(p * 9); for (let a = 0; a < 8; a++) { ctx.fillStyle = a % 2 ? f.coul : '#ffffff'; ctx.fillRect(Math.round(f.x + Math.cos(a * .8) * r), Math.round(f.y + Math.sin(a * .8) * r), 2, 2); } }
      else if (f.type === 'lune') { ctx.fillStyle = `rgba(190,205,255,${.55 * Math.sin(p * Math.PI)})`; ctx.fillRect(0, 0, W, H); }
      else if (f.type === 'fondu') { ctx.fillStyle = `rgba(0,0,0,${Math.sin(p * Math.PI)})`; ctx.fillRect(0, 0, W, H); }
    }
    if (J.titre) { ctx.fillStyle = 'rgba(8,5,12,.6)'; ctx.fillRect(0, 70, W, 34); ctx.fillStyle = '#c9a227'; ctx.fillRect(0, 70, W, 1); ctx.fillRect(0, 103, W, 1);
      ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#14101a'; ctx.fillText(J.titre, W / 2 + 1, 93); ctx.fillStyle = '#f3e6a6'; ctx.fillText(J.titre, W / 2, 92); ctx.textAlign = 'left'; }
  }
  function nom(t, x, y, coul) { ctx.font = 'bold 7px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(8,5,12,.75)'; const w = ctx.measureText(t).width; ctx.fillRect(Math.round(x - w / 2 - 2), y, Math.ceil(w + 4), 9); ctx.fillStyle = coul; ctx.fillText(t, x, y + 7); ctx.textAlign = 'left'; }
  function halo(x, y) { const a = .35 + .25 * Math.sin(J.t / 120); ctx.fillStyle = `rgba(255,225,120,${a})`; for (let j = -3; j <= 3; j++) { const w = Math.round(14 * Math.sqrt(1 - (j / 3.5) ** 2)); ctx.fillRect(x - w, y + j, 2 * w, 1); } }
  function crane(x, y) { const g = ['.kkkkkk.', 'kwwwwwwk', 'kwkwwkwk', 'kwwwwwwk', '.kwkkwk.', '..kkkk..']; g.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; ctx.fillStyle = c === 'k' ? '#14101a' : '#e8e0d0'; ctx.fillRect(x + i, y + j, 1, 1); })); }
  // intention d'un brigand : une épée de la couleur de sa cible (or = paladin, vert = prêtresse)
  function intention(x, y, cible) {
    ctx.fillStyle = 'rgba(8,5,12,.8)'; ctx.fillRect(x - 1, y - 1, 11, 11);
    if (!cible) { ctx.fillStyle = '#8fd07a'; ctx.fillRect(x + 1, y + 6, 7, 2); ctx.fillRect(x + 2, y + 2, 1, 4); ctx.fillRect(x + 6, y + 3, 1, 3); return; }
    const c = cible === 'paladin' ? '#f3c94a' : '#6fd47a', b = Math.floor(J.t / 300) % 2;
    ctx.fillStyle = c; for (let k = 0; k < 6; k++) ctx.fillRect(x + 2 + k, y + 7 - k - b, 1, 1); ctx.fillRect(x + 1, y + 6 - b, 3, 1); ctx.fillRect(x + 2, y + 5 - b, 1, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 7, y + 1 - b, 1, 1);
  }
  function barre(x, y, v, max, coul) { ctx.fillStyle = '#14101a'; ctx.fillRect(x - 1, y - 1, 22, 4); ctx.fillStyle = '#3a2a24'; ctx.fillRect(x, y, 20, 2); ctx.fillStyle = coul; ctx.fillRect(x, y, Math.max(0, Math.round(20 * v / max)), 2); }
  function de(x, y, v, faces, fond, roule) {
    const k = '#14101a', s = faces === 6 ? 12 : 14;
    if (faces === 6) { ctx.fillStyle = k; ctx.fillRect(x - 1, y - 1, s + 2, s + 2); ctx.fillStyle = fond; ctx.fillRect(x, y, s, s); }
    else { ctx.fillStyle = k; for (let j = -1; j <= s; j++) { const w = Math.round((s / 2 + 1) * (1 - Math.abs(j - s / 2) / (s / 2 + 1.5))) + 3; ctx.fillRect(x + s / 2 - w, y + j, 2 * w, 1); }
      ctx.fillStyle = fond; for (let j = 0; j < s; j++) { const w = Math.round((s / 2) * (1 - Math.abs(j - s / 2) / (s / 2 + 1.5))) + 2; ctx.fillRect(x + s / 2 - w, y + j, 2 * w, 1); }
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x + s / 2, y + 2, s / 2, s - 3); }
    if (roule) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 2, y + 2, 2, 2); }
    const t = String(v); texte(t, x + s / 2 - t.length * 2 + 1, y + s / 2 - 2, k, 1, true);
  }
  // police 3 × 5
  const F = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000', '-': '000000111000000', '!': '010010010000010', ' ': '000000000000000' };
  function texte(s, x, y, coul, e = 1, sansContour = false) {
    const l = String(s).split(''); if (l.some(c => !F[c])) { ctx.fillStyle = coul; ctx.font = `bold ${6 * e}px monospace`; ctx.fillText(s, x, y + 5 * e); return; }
    for (const passe of sansContour ? [0] : [1, 0]) l.forEach((c, i) => { const g = F[c]; for (let q = 0; q < 15; q++) if (g[q] === '1') { ctx.fillStyle = passe ? '#14101a' : coul; ctx.fillRect(x + (i * 4 + (q % 3)) * e + passe * e, y + Math.floor(q / 3) * e + passe * e, e, e); } });
  }
  const ancre = qui => { if (qui === 'paladin' || qui === 'druide') { const h = J.heros[qui]; return [h.x, h.y - 44]; } const p = POS_ENNEMIS[+String(qui).replace('e', '')] || [200, 110]; return [p[0], p[1] - 44]; };
  function bulle(qui, txt) {
    return new Promise(fin => {
      calque.innerHTML = ''; const b = document.createElement('div');
      if (qui === 'recit') { b.className = 'bulle-rpg recit'; b.textContent = txt; }
      else { const [x, y] = ancre(qui); b.className = 'bulle-rpg ' + (x > W * .6 ? 'gauche' : '');
        b.style.left = (x > W * .6 ? '' : Math.max(1, x / W * 100 - 10) + '%'); b.style.right = x > W * .6 ? Math.max(1, 100 - x / W * 100 - 10) + '%' : '';
        b.style.bottom = (100 - y / H * 100 + 3) + '%';
        b.innerHTML = `<b>${qui === 'paladin' ? 'Paladin' : qui === 'druide' ? 'Prêtresse' : 'Brigand'}</b>`; b.append(document.createTextNode(txt)); }
      calque.append(b);
      const suite = () => { calque.removeEventListener('click', suite); b.remove(); fin(); };
      setTimeout(() => calque.addEventListener('click', suite), 250);
    });
  }
  async function dialogue(lignes) { calque.classList.add('actif'); for (const [qui, txt] of lignes) { if (qui === 'brigand') J.cachesVisibles = true; await bulle(qui === 'brigand' ? 'e0' : qui, txt); } calque.classList.remove('actif'); }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  async function fondu(milieu) { J.effets.push({ type: 'fondu', age: 0, vie: 900 }); await pause(450); milieu?.(); await pause(450); }
  // raconte un tour action par action : bandeau de texte, acteur qui s'avance, cible qui clignote
  let accelere = false;
  const attendre = ms => accelere ? pause(Math.min(ms, 120)) : pause(ms);
  function bandeau(html) { let b = calque.querySelector('.bandeau-combat'); if (!b) { b = document.createElement('div'); b.className = 'bandeau-combat'; calque.append(b); } b.innerHTML = html; return b; }
  async function avancer(qui, vers) {
    const h = J.heros[qui]; if (!h) return () => {};
    const x0 = h.x, dx = vers ? Math.sign(ancre(vers)[0] - h.x) * 10 : 8; h.vx = x0 + dx; await attendre(220);
    return async () => { h.vx = x0; await attendre(160); };
  }
  async function rejouer(lignes, { texte: tx = () => '' } = {}) {
    accelere = false; J.enTour = true; calque.classList.add('tour');
    const passer = () => { accelere = true; }; calque.addEventListener('click', passer);
    for (const l of lignes) {
      if (l.t === 'fin') continue;
      if (l.t === 'info') { J.acteur = /^e/.test(l.qui) ? l.qui : l.qui; bandeau(tx(l)); await attendre(1100); J.acteur = null; continue; }
      if (l.t !== 'jet' && l.t !== 'soin') continue;
      const acteur = l.qui === 'ennemi' ? 'e0' : l.qui; J.acteur = acteur; J.clignote = l.cible || null;
      bandeau(tx(l, 'avant'));
      const retour = await avancer(acteur, l.cible);
      const [x, y] = ancre(acteur);
      if (l.t === 'jet') {
        J.effets.push({ type: 'de', x: x - 7, y, valeur: l.de, age: 0, vie: 1300 }); if (l.sort) J.effets.push({ type: 'lune', age: 0, vie: 1400 });
        await attendre(650);
        const [cx, cy] = ancre(l.cible ?? 'e0');
        if (l.ok && l.dg) { J.effets.push({ type: 'coup', cible: l.cible, age: 0, vie: 400 }, { type: 'nombre', txt: '-' + l.dg, x: cx - 8, y: cy + 8, coul: l.crit ? '#ffd24a' : '#ff6a5a', age: 0, vie: 1500 }, { type: 'eclat', x: cx, y: cy + 22, coul: '#fff2b0', age: 0, vie: 320 });
          if (l.crit) J.effets.push({ type: 'mot', txt: 'CRITIQUE !', x: cx, y: cy - 4, coul: '#ffd24a', age: 0, vie: 1500 });
          const c = String(l.cible).startsWith('e') ? J.ennemis[+String(l.cible).slice(1)] : J.heros[l.cible]; if (c) c.pv = Math.max(l.cible === 'druide' && J.lieu === 'duel' ? 1 : 0, c.pv - l.dg);
          if (c && c.pv <= 0 && String(l.cible).startsWith('e')) J.effets.push({ type: 'mot', txt: 'VAINCU', x: cx, y: cy + 4, coul: '#ff9a8a', age: 0, vie: 1500 }); }
        else if (l.ok && l.sort) J.heros.paladin.dort = true;
        else if (l.ok) { const e = J.ennemis[+String(l.cible).slice(1)]; if (e) e.entrave = 2; J.effets.push({ type: 'mot', txt: 'ENTRAVÉ', x: cx, y: cy + 4, coul: '#8fd07a', age: 0, vie: 1400 }); }
        else J.effets.push({ type: 'mot', txt: l.de === 1 ? 'ÉCHEC !' : 'RATÉ', x: cx, y: cy + 4, coul: '#d8d0c4', age: 0, vie: 1300 });
        bandeau(tx(l, 'apres'));
        await attendre(1000);
      } else {
        if (!l.objet) { J.effets.push({ type: 'de', faces: 6, x: x - 14, y, valeur: l.des[0], age: 0, vie: 1100 }, { type: 'de', faces: 6, x: x + 2, y, valeur: l.des[1], age: 0, vie: 1100 }); await attendre(650); } else await attendre(250);
        const [cx, cy] = ancre(l.cible || 'paladin');
        J.effets.push({ type: 'nombre', txt: '+' + (l.gain ?? 0), x: cx - 8, y: cy + 8, coul: '#8fe08a', age: 0, vie: 1500 }, { type: 'eclat', x: cx, y: cy + 22, coul: '#8fe08a', age: 0, vie: 400 });
        const h = J.heros[l.cible || 'paladin']; if (h) h.pv = Math.min(h.pvMax, h.pv + (l.gain ?? 0));
        bandeau(tx(l, 'apres')); await attendre(1000);
      }
      await retour(); J.acteur = null; J.clignote = null;
    }
    calque.removeEventListener('click', passer); calque.classList.remove('tour'); calque.querySelector('.bandeau-combat')?.remove(); J.enTour = false;
  }
  // carte de bilan : reste jusqu'à ce qu'on la ferme
  function bilan(html) {
    return new Promise(fin => { const d = document.createElement('div'); d.className = 'bilan-tour'; d.innerHTML = html + '<button class="plein">Continuer</button>'; calque.append(d); calque.classList.add('actif');
      d.querySelector('button').onclick = ev => { ev.stopPropagation(); d.remove(); calque.classList.remove('actif'); fin(); }; });
  }
  function toucher(ev) {
    if (calque.classList.contains('actif')) return;
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
    const pt = J.points.findIndex(p => !p.fait && Math.abs(x - p.x) < 14 && Math.abs(y - p.y) < 14); if (pt >= 0) return rappels.point?.(J.points[pt].id);
    const i = J.ennemis.findIndex((e, k) => e.pv > 0 && (J.cachesVisibles || e.visible) && POS_ENNEMIS[k] && Math.abs(x - POS_ENNEMIS[k][0]) < 16 && y > POS_ENNEMIS[k][1] - 50 && y < POS_ENNEMIS[k][1] + 6);
    if (i >= 0) return rappels.viser?.(i);
    rappels.sol?.(x, y);
  }
  cv.addEventListener('click', toucher);
  raf = requestAnimationFrame(boucle);
  const garde = setInterval(() => { if (!document.body.contains(cv)) { cancelAnimationFrame(raf); clearInterval(garde); } }, 1000);
  function jet(x, y, valeur) { J.effets.push({ type: 'de', x: x - 7, y, valeur, age: 0, vie: 1400 }); return pause(900); }
  function gain(x, y, txt, coul = '#ffe14d') { J.effets.push({ type: 'nombre', txt, x: x - 6, y, coul, age: 0, vie: 1200 }, { type: 'eclat', x, y: y + 8, coul, age: 0, vie: 400 }); }
  return { J, dialogue, bulle, rejouer, bilan, pause, fondu, jet, gain, W, H };
}
