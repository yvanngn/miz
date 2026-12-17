// Pour nous — interface (une seule page, mobile d'abord)
import { api, get, connecte, setJeton, urlAvecJeton } from './api.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app'), tabs = $('#tabs');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nl = s => e(s).replace(/\n/g, '<br>');
const HUMEURS = ['🥰', '😊', '😌', '🥱', '😔', '😤', '🤒', '🤩'];
const EMOJIS = ['🗡️', '🔮', '🛡️', '🏹', '🐉', '🦉', '🌙', '🦊', '🐻', '🐼', '🐱', '🐶', '🐰', '🦁', '🐸', '🐧', '🦄', '🌻', '🌙'];
const S = { acc: null, tab: 'jour' };

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400); }
async function essai(fn) { try { return await fn(); } catch (err) { toast(err.message); } }
const dateFr = (j, opts = { day: 'numeric', month: 'long' }) => new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', opts);
const jourLocal = () => new Date().toLocaleDateString('en-CA');

// ---------------------------------------------------------------- Entrée
function entree(choisi = null) {
  tabs.hidden = true;
  essai(async () => {
    const profils = await api('profils');
    const p = profils.find(x => x.nom === choisi);
    app.innerHTML = `<div class="accueil-entree pile apparait">
      <div class="blason">⚜</div>
      <h1 class="titre-entree">Pour nous</h1>
      <p class="doux" style="text-align:center">Qui franchit le portail ?</p>
      
      <div class="heros">${profils.map(x => `<button class="heros-carte ${x.nom === choisi ? 'choisi' : ''}" data-nom="${e(x.nom)}"><span class="portrait">${e(x.emoji)}</span><b>${e(x.nom)}</b><span class="doux">${(x.titre || '').split(' · ').map(e).join('<br>')}</span></button>`).join('')}</div>
      ${p ? `<form class="carte pile" id="f"><label>${p.pin ? 'Ton code secret' : 'Choisis ton code secret (4 chiffres)'}</label>
        <input name="pin" inputmode="numeric" pattern="\\d{4}" maxlength="4" required placeholder="••••" autofocus>
        <button class="plein">Entrer</button></form>` : ''}
    </div>`;
    $$('[data-nom]').forEach(b => b.onclick = () => entree(b.dataset.nom));
    $('#f')?.addEventListener('submit', ev => {
      ev.preventDefault();
      essai(async () => { const r = await api('entrer', { nom: p.nom, pin: ev.target.pin.value }); setJeton(r.token); demarrer(); });
    });
  });
}

// ---------------------------------------------------------------- Navigation
function aller(tab, sous) {
  S.tab = tab; S.sous = sous || null;
  $$('#tabs button').forEach(b => b.classList.toggle('actif', b.dataset.tab === tab));
  window.scrollTo(0, 0);
  ({ jour: vueJour, jeux: vueJeux, journal: vueJournal, souvenirs: vueSouvenirs, nous: vueNous })[tab]();
}
$$('#tabs button').forEach(b => b.onclick = () => aller(b.dataset.tab));
const retour = (tab, txt = 'Retour') => `<button class="leger retour" data-retour="${tab}">← ${txt}</button>`;
const brancherRetour = () => $$('[data-retour]').forEach(b => b.onclick = () => aller(b.dataset.retour));

async function chargerAccueil() {
  S.acc = await api('accueil');
  const j = S.acc.jeux, n = j.quiz + j.blind + (j.wordle_fini ? 0 : 1);
  $('#tabs .pastille').hidden = !n;
  return S.acc;
}

// ---------------------------------------------------------------- Aujourd'hui
function compteARebours(iso) {
  const ms = Date.parse(iso) - Date.now();
  if (!(ms > 0)) return null;
  const j = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  return `<div class="compte"><div><b>${j}</b><span>jours</span></div><div><b>${h}</b><span>heures</span></div><div><b>${m}</b><span>min</span></div><div><b>${s}</b><span>sec</span></div></div>`;
}

async function vueJour() {
  const a = await essai(chargerAccueil); if (!a || S.tab !== 'jour') return;
  const lui = a.lui, q = a.question, h = a.humeurs;
  const ensemble = a.couple.depuis ? Math.floor((Date.parse(a.jour) - Date.parse(a.couple.depuis)) / 864e5) : null;
  app.innerHTML = `<div class="pile apparait">
    <div class="entete"><div><div class="etiquette">${e(dateFr(a.jour, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${e(a.couple.nom)}</h1></div>
      <div class="duo" title="${e(a.moi.nom)}${lui ? ' & ' + e(lui.nom) : ''}">${e(a.moi.emoji)}${lui ? e(lui.emoji) : ''}</div></div>

    ${S.nouveau || !lui ? `<div class="carte menthe pile"><h3>Invite ta moitié 💌</h3><p>Envoie-lui ce code pour qu’il ou elle te rejoigne :</p>
      <div class="ligne entre"><h2>${e(a.couple.code)}</h2><button class="contour" id="partager">Partager</button></div></div>` : ''}

    ${a.couple.retrouvailles && compteARebours(a.couple.retrouvailles) ? `<div class="carte rose"><div class="etiquette">Avant de se retrouver</div><div id="compte">${compteARebours(a.couple.retrouvailles)}</div></div>` : ''}

    <div class="ligne entre">${a.serie ? `<span class="serie">🔥 ${a.serie} jour${a.serie > 1 ? 's' : ''} de suite</span>` : '<span class="doux">Répondez tous les deux pour lancer une série 🔥</span>'}
      ${ensemble !== null && ensemble >= 0 ? `<span class="doux">${ensemble} jours ensemble</span>` : ''}</div>

    <section class="carte"><div class="etiquette">Question du jour</div><p class="question">${e(q.texte)}</p>
      ${q.mienne ? `<div class="pile"><div class="bulle-rep"><div class="qui">${e(a.moi.emoji)} Toi</div>${nl(q.mienne)}</div>
        ${q.sienne ? `<div class="bulle-rep"><div class="qui">${e(lui.emoji)} ${e(lui.nom)}</div>${nl(q.sienne)}</div>` : `<p class="verrou">⏳ ${lui ? e(lui.nom) + ' n’a pas encore répondu' : 'En attente de ta moitié'}</p>`}
        <button class="leger" id="modif">Modifier ma réponse</button></div>`
      : `<form id="frep" class="pile"><textarea name="texte" placeholder="Ta réponse…" required></textarea>
        <button class="plein">Répondre</button>
        <p class="doux" style="text-align:center">${q.sienne ? `🔒 ${e(lui.nom)} a répondu, réponds pour découvrir sa réponse` : 'Sa réponse s’affichera quand vous aurez répondu tous les deux'}</p></form>`}
    </section>

    <section class="carte pile"><div class="etiquette">Météo du cœur</div>
      ${lui ? `<div class="deux-humeurs"><div><div class="e">${h.moi ? e(h.moi.emoji) : '…'}</div><div class="doux">Toi${h.moi?.mot ? ' · ' + e(h.moi.mot) : ''}</div></div>
        <div><div class="e">${h.lui ? e(h.lui.emoji) : '…'}</div><div class="doux">${e(lui.nom)}${h.lui?.mot ? ' · ' + e(h.lui.mot) : ''}</div></div></div>` : ''}
      <div class="humeurs" id="hum">${HUMEURS.map(x => `<button class="${h.moi?.emoji === x ? 'choisi' : ''}">${x}</button>`).join('')}</div>
      <input id="motHum" maxlength="30" placeholder="En un mot ? (facultatif)" value="${e(h.moi?.mot || '')}">
    </section>

    ${a.jeux.quiz + a.jeux.blind || !a.jeux.wordle_fini ? `<section class="carte pile"><div class="etiquette">À jouer aujourd’hui</div>
      ${!a.jeux.wordle_fini ? `<button class="contour plein" data-jeu="wordle">🟩 Le mot du jour</button>` : ''}
      ${a.jeux.quiz ? `<button class="contour plein" data-jeu="quiz">🧠 Quiz du jour · ${a.jeux.quiz} question${a.jeux.quiz > 1 ? 's' : ''}</button>` : ''}
      ${a.jeux.blind ? `<button class="contour plein" data-jeu="blind">🎧 ${a.jeux.blind} blind test${a.jeux.blind > 1 ? 's' : ''} à deviner</button>` : ''}</section>` : ''}

    <section class="carte pile"><div class="ligne entre"><div class="etiquette">Petits mots</div><button class="leger" id="ecrire">+ Écrire</button></div>
      <form id="fmot" class="pile" hidden><textarea name="texte" placeholder="Un mot doux, un encouragement…" required></textarea>
        <div><label>À ouvrir le (facultatif)</label><input type="date" name="ouvrir_le" min="${a.jour}"></div>
        <button class="plein">Déposer le mot 💌</button></form>
      ${a.mots.length ? a.mots.slice(0, 6).map(m => m.scelle
        ? `<div class="mot scelle">💌 Un mot scellé · à ouvrir le ${e(dateFr(m.ouvrir_le))}</div>`
        : `<div class="mot ${m.de_moi ? 'de-moi' : ''}">${nl(m.texte)}<div class="doux">${m.de_moi ? 'De toi' : 'De ' + e(lui?.nom)}${m.ouvrir_le ? ' · scellé jusqu’au ' + e(dateFr(m.ouvrir_le)) : ''}</div></div>`).join('')
        : '<p class="doux">Aucun mot pour l’instant.</p>'}
    </section>

    ${a.hasard ? `<section class="carte pile" id="hasard" style="cursor:pointer"><div class="etiquette">Il y a quelque temps…</div>
      ${a.hasard.photo ? `<img class="apercu-photo" src="${urlAvecJeton('photo/' + a.hasard.photo)}" alt="">` : ''}
      <h3>${e(a.hasard.titre)}</h3><p class="doux">${e(dateFr(a.hasard.jour, { day: 'numeric', month: 'long', year: 'numeric' }))}</p></section>` : ''}
  </div>`;

  $('#partager')?.addEventListener('click', () => {
    const t = `Rejoins-moi sur Pour nous ⚜ ${location.href} · code : ${a.couple.code}`;
    if (navigator.share) navigator.share({ text: t }).catch(() => {}); else navigator.clipboard?.writeText(t).then(() => toast('Copié !'));
    S.nouveau = null;
  });
  $('#frep')?.addEventListener('submit', ev => { ev.preventDefault(); essai(async () => { await api('repondre', { texte: ev.target.texte.value }); vueJour(); }); });
  $('#modif')?.addEventListener('click', () => { S.acc.question.mienne = null; const t = q.mienne; vueJourModif(t); });
  const envoyerHumeur = emoji => essai(async () => { await api('humeur', { emoji, mot: $('#motHum').value }); toast('Humeur partagée'); vueJour(); });
  $$('#hum button').forEach(b => b.onclick = () => envoyerHumeur(b.textContent));
  $('#motHum').onchange = () => h.moi && envoyerHumeur(h.moi.emoji);
  $$('[data-jeu]').forEach(b => b.onclick = () => aller('jeux', b.dataset.jeu));
  $('#ecrire').onclick = () => { $('#fmot').hidden = !$('#fmot').hidden; };
  $('#fmot').onsubmit = ev => { ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); essai(async () => { await api('mot', f); toast('Mot déposé 💌'); vueJour(); }); };
  $('#hasard')?.addEventListener('click', () => aller('souvenirs'));
  if ($('#compte')) { clearInterval(S.chrono); S.chrono = setInterval(() => { const c = $('#compte'); if (!c) return clearInterval(S.chrono); const x = compteARebours(a.couple.retrouvailles); if (x) c.innerHTML = x; }, 1000); }
}
function vueJourModif(t) {
  const sec = $('.question').parentElement;
  sec.querySelector('.pile')?.remove();
  sec.insertAdjacentHTML('beforeend', `<form id="frep2" class="pile"><textarea name="texte" required>${e(t)}</textarea><button class="plein">Enregistrer</button></form>`);
  $('#frep2').onsubmit = ev => { ev.preventDefault(); essai(async () => { await api('repondre', { texte: ev.target.texte.value }); vueJour(); }); };
}

// ---------------------------------------------------------------- Jeux
async function vueJeux() {
  if (S.sous === 'wordle') return vueWordle();
  if (S.sous === 'quiz') return vueQuiz();
  if (S.sous === 'blind') return vueBlind();
  const [a, sc] = await Promise.all([essai(chargerAccueil), essai(() => api('scores'))]); if (!a || S.tab !== 'jeux') return;
  const j = a.jeux, lui = a.lui;
  const ligne = (t, f) => `<span>${t}</span><b>${f(sc.moi)}</b><b>${sc.lui ? f(sc.lui) : '–'}</b>`;
  app.innerHTML = `<div class="pile apparait"><h1>Jeux</h1>
    <div class="tuiles">
      <button class="tuile large" data-jeu="wordle"><span class="ic">🟩</span><div><b>Le mot du jour</b><div class="doux">${j.wordle_fini ? 'Fait ! Reviens demain' : 'Le même mot pour vous deux, 6 essais'}</div></div>${j.wordle_fini ? '' : '<i class="badge">1</i>'}</button>
      <button class="tuile" data-jeu="quiz"><span class="ic">🧠</span><div><b>Quiz du jour</b><div class="doux">Culture générale</div></div>${j.quiz ? `<i class="badge">${j.quiz}</i>` : ''}</button>
      <button class="tuile" data-jeu="blind"><span class="ic">🎧</span><div><b>Blind test</b><div class="doux">Devine le morceau</div></div>${j.blind ? `<i class="badge">${j.blind}</i>` : ''}</button>
    </div>
    ${sc ? `<section class="carte pile"><div class="etiquette">Tableau des scores</div>
      <div class="scores"><span></span><span class="t">${e(a.moi.emoji)} Toi</span><span class="t">${lui ? e(lui.emoji) + ' ' + e(lui.nom) : ''}</span>
      ${ligne('Mots trouvés', s => `${s.wordle_ok}/${s.wordle_nb}`)}
      ${ligne('Essais en moyenne', s => s.wordle_moy ?? '–')}
      ${ligne('Bonnes réponses au quiz', s => `${s.quiz_ok}/${s.quiz_nb}`)}
      ${ligne('Morceaux devinés', s => `${s.blind_ok}/${s.blind_nb}`)}</div></section>` : ''}
  </div>`;
  $$('[data-jeu]').forEach(b => b.onclick = () => aller('jeux', b.dataset.jeu));
}

// Wordle
const CLAVIER = ['AZERTYUIOP', 'QSDFGHJKLM', '⏎WXCVBN⌫'];
async function vueWordle() {
  let w = await essai(() => api('wordle')); if (!w || S.tab !== 'jeux') return;
  let saisie = '', anime = -1;
  function dessiner() {
    const etat = {};
    for (const x of w.essais) x.mot.split('').forEach((l, i) => { etat[l] = Math.max(etat[l] ?? -1, x.c[i]); });
    const rangees = [];
    for (let r = 0; r < 6; r++) {
      const x = w.essais[r], txt = x ? x.mot : (r === w.essais.length && !w.fini ? saisie : '');
      rangees.push(`<div class="rangee">${[0, 1, 2, 3, 4].map(i => `<div class="case ${x ? 'c' + x.c[i] + (r === anime ? ' revele' : '') : txt[i] ? 'pleine' : ''}" ${r === anime ? `style="animation-delay:${i * 90}ms"` : ''}>${e(txt[i] || '')}</div>`).join('')}</div>`);
    }
    const l = w.lui;
    app.innerHTML = `<div class="apparait">${retour('jeux', 'Jeux')}
      <div class="ligne entre"><h2>Le mot du jour</h2><span class="doux">${e(dateFr(w.jour))}</span></div>
      <div class="grille">${rangees.join('')}</div>
      ${w.fini ? `<div class="carte pile" style="text-align:center"><h3>${w.gagne ? `Bravo ! ${w.essais.length}/6 🎉` : 'Raté pour aujourd’hui'}</h3>
        <p>Le mot était <b>${e(w.mot)}</b></p>
        ${l ? (l.fini ? `<p class="doux">${e(S.acc?.lui?.nom || 'Ta moitié')} : ${l.gagne ? l.nb + '/6' : 'raté'}</p>
          <div class="mini-grille">${l.grille.map(g => `<div class="rangee">${g.map(c => `<i class="c${c}"></i>`).join('')}</div>`).join('')}</div>`
          : `<p class="doux">${e(S.acc?.lui?.nom || 'Ta moitié')} n’a pas encore fini (${l.nb} essai${l.nb > 1 ? 's' : ''})</p>`) : ''}</div>`
      : `<div class="clavier">${CLAVIER.map(r => `<div class="r">${[...r].map(k => `<button class="${k === '⏎' || k === '⌫' ? 'large' : ''} ${etat[k] !== undefined ? 'c' + etat[k] : ''}" data-k="${k}">${k === '⏎' ? 'Entrer' : k}</button>`).join('')}</div>`).join('')}</div>`}
    </div>`;
    anime = -1;
    brancherRetour();
    $$('[data-k]').forEach(b => b.onclick = () => touche(b.dataset.k));
  }
  async function touche(k) {
    if (w.fini) return;
    if (k === '⌫') saisie = saisie.slice(0, -1);
    else if (k === '⏎') {
      if (saisie.length < 5) return toast('5 lettres !');
      const r = await essai(() => api('wordle_essai', { mot: saisie }));
      if (!r) return;
      w = r; saisie = ''; anime = w.essais.length - 1;
      if (w.fini) { $('#tabs .pastille').hidden = true; toast(w.gagne ? 'Trouvé ! 🎉' : 'Dommage…'); }
    } else if (saisie.length < 5) saisie += k;
    dessiner();
  }
  document.onkeydown = ev => {
    if (S.sous !== 'wordle') return (document.onkeydown = null);
    if (ev.key === 'Enter') touche('⏎'); else if (ev.key === 'Backspace') touche('⌫');
    else if (/^[a-zA-Z]$/.test(ev.key)) touche(ev.key.toUpperCase());
  };
  dessiner();
}

// Quiz de culture générale du jour (les mêmes questions pour les deux)
async function vueQuiz() {
  const c = await essai(() => api('culture')); if (!c || S.tab !== 'jeux') return;
  const lui = S.acc?.lui, nomLui = e(lui?.nom || 'ta moitié');
  app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}
    <div class="ligne entre"><h2>Quiz du jour</h2><span class="doux">${e(dateFr(c.jour))}</span></div>
    ${c.fini ? `<div class="carte rose" style="text-align:center"><div class="etiquette">Résultat</div>
      <div class="compte" style="grid-template-columns:1fr 1fr"><div><b>${c.score}/${c.questions.length}</b><span>Toi</span></div>
      <div><b>${c.lui?.fini ? c.lui.score + '/' + c.questions.length : '…'}</b><span>${nomLui}${c.lui && !c.lui.fini ? ` (${c.lui.nb}/${c.questions.length})` : ''}</span></div></div></div>`
      : `<p class="doux">${c.questions.length} questions de culture générale, les mêmes pour vous deux. Tu verras les réponses de ${nomLui} quand tu auras fini.</p>`}
    ${c.questions.map((q, i) => `<div class="carte" data-i="${i}"><div class="etiquette">Question ${i + 1}</div><span class="badge-cat">${e(q.categorie || '')}</span><p class="question" style="font-size:18px">${e(q.question)}</p>
      <div class="choix-quiz">${q.choix.map((t, k) => `<button data-k="${k}" ${q.rep !== null ? 'disabled' : ''} class="${q.bonne === k ? 'bon' : q.rep === k ? 'faux' : ''}">${e(t)}${q.lui === k ? ` <span class="doux">· ${e(lui?.emoji || '')} ${nomLui}</span>` : ''}</button>`).join('')}</div></div>`).join('')}
    <p class="doux" style="text-align:center;font-size:12px">Questions traduites et adaptées d’<a href="https://opentdb.com" style="color:inherit">Open Trivia DB</a>, licence CC BY-SA 4.0</p>
  </div>`;
  brancherRetour();
  $$('.choix-quiz button:not([disabled])').forEach(b => b.onclick = () => {
    const carte = b.closest('[data-i]');
    essai(async () => {
      const r = await api('culture_repondre', { i: +carte.dataset.i, choix: +b.dataset.k });
      toast(r.correct ? 'Bonne réponse ! ✨' : 'Raté…');
      if ($$('.choix-quiz button:not([disabled])').length <= 4) return vueQuiz();   // dernière question : on affiche le résultat
      $$('button', carte).forEach((x, k) => { x.disabled = true; if (k === r.bonne) x.classList.add('bon'); });
      if (!r.correct) b.classList.add('faux');
    });
  });
}

// Blind test (extraits Deezer de 30 s)
let audio = null;
function jouer(src, bouton) {
  if (audio && audio.dataset.src === src && !audio.paused) { audio.pause(); bouton.textContent = '▶'; return; }
  audio?.pause(); $$('.lecteur, [data-ecoute]').forEach(b => b.textContent = '▶');
  audio = new Audio(src); audio.dataset.src = src;
  bouton.textContent = '⏸'; audio.play().catch(() => toast('Lecture impossible'));
  audio.onended = () => { bouton.textContent = '▶'; };
}
async function vueBlind(creation = false) {
  const lui = S.acc?.lui;
  if (creation) {
    let choisi = null;
    app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<h2>Choisis un morceau</h2>
      <p class="doux">${e(lui?.nom || 'Ta moitié')} entendra 30 secondes et aura 3 essais pour trouver le titre.</p>
      <form id="fs" class="ligne"><input name="q" placeholder="Titre, artiste…" required><button>🔎</button></form>
      <div id="res" class="pile"></div>
      <form id="fb" class="carte pile" hidden><div><label>Un indice ? (facultatif)</label><input name="indice" maxlength="120" placeholder="La chanson de notre premier été"></div><button class="plein">Envoyer le blind test 🎧</button></form></div>`;
    brancherRetour();
    $('#fs').onsubmit = ev => {
      ev.preventDefault();
      essai(async () => {
        const r = await get('deezer/search?q=' + encodeURIComponent(ev.target.q.value));
        $('#res').innerHTML = r.length ? r.map((x, i) => `<div class="resultat-deezer" data-i="${i}"><img src="${e(x.pochette)}" alt=""><div class="corps" style="flex:1;min-width:0"><div class="titre" style="font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(x.titre)}</div><div class="doux">${e(x.artiste)}</div></div>
          <button class="contour" data-ecoute="${i}">▶</button><button data-choisir="${i}">Choisir</button></div>`).join('') : '<p class="doux">Rien trouvé.</p>';
        $$('[data-ecoute]').forEach(b => b.onclick = () => jouer(r[b.dataset.ecoute].preview, b));
        $$('[data-choisir]').forEach(b => b.onclick = () => { choisi = r[b.dataset.choisir]; $$('.resultat-deezer').forEach(x => x.classList.toggle('choisi', x === b.parentElement)); $('#fb').hidden = false; $('#fb').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      });
    };
    $('#fb').onsubmit = ev => {
      ev.preventDefault(); if (!choisi) return;
      essai(async () => { await api('blind_creer', { deezer_id: choisi.id, titre: choisi.titre, artiste: choisi.artiste, pochette: choisi.pochette, indice: ev.target.indice.value }); audio?.pause(); toast('Blind test envoyé 🎧'); vueBlind(); });
    };
    return;
  }
  const liste = await essai(() => api('blind_liste')); if (!liste || S.tab !== 'jeux') return;
  const aFaire = liste.filter(b => !b.de_moi && !b.fini), faits = liste.filter(b => !b.de_moi && b.fini), miens = liste.filter(b => b.de_moi);
  app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}
    <div class="ligne entre"><h2>Blind test</h2><button id="nouv">+ Morceau</button></div>
    ${aFaire.length ? aFaire.map(b => `<div class="carte pile" data-id="${b.id}"><div class="ligne"><button class="lecteur" data-src="${e(urlAvecJeton('deezer/ecoute/' + b.id))}">▶</button>
      <div><b>Quel est ce morceau ?</b>${b.indice ? `<div class="doux">Indice : ${e(b.indice)}</div>` : ''}<div class="doux">${3 - b.essais.length} essai${3 - b.essais.length > 1 ? 's' : ''} restant${3 - b.essais.length > 1 ? 's' : ''}${b.essais.length ? ' · déjà tenté : ' + b.essais.map(e).join(', ') : ''}</div></div></div>
      <form class="ligne"><input name="essai" placeholder="Le titre…" required autocomplete="off"><button>OK</button></form></div>`).join('')
      : `<div class="vide"><div class="ic">🎧</div>Aucun morceau à deviner. Envoie-en un !</div>`}
    ${miens.length ? `<div class="etiquette">Tes morceaux</div>${miens.map(b => `<div class="item"><img class="pochette" src="${e(b.pochette)}" alt=""><div class="corps"><div class="titre">${e(b.titre)}</div><div class="doux">${e(b.artiste)}</div></div>
      <div>${b.fini ? (b.trouve ? `✅ ${b.essais.length}/3` : '❌') : b.essais.length ? `${b.essais.length}/3…` : '⏳'}</div></div>`).join('')}` : ''}
    ${faits.length ? `<div class="etiquette">Déjà joués</div>${faits.map(b => `<div class="item"><img class="pochette" src="${e(b.pochette)}" alt=""><div class="corps"><div class="titre">${e(b.titre)}</div><div class="doux">${e(b.artiste)}</div></div><div>${b.trouve ? '✅' : '❌'}</div></div>`).join('')}` : ''}
  </div>`;
  brancherRetour();
  $('#nouv').onclick = () => vueBlind(true);
  $$('.lecteur').forEach(b => b.onclick = () => jouer(b.dataset.src, b));
  $$('[data-id] form').forEach(f => f.onsubmit = ev => {
    ev.preventDefault(); const id = f.closest('[data-id]').dataset.id;
    essai(async () => {
      const r = await api('blind_deviner', { id, essai: f.essai.value });
      if (r.fini) { audio?.pause(); toast(r.trouve ? `Trouvé ! ${r.titre} 🎉` : `C’était « ${r.titre} »`); vueBlind(); }
      else { toast(`Non… encore ${r.restants} essai${r.restants > 1 ? 's' : ''}`); f.essai.value = ''; }
    });
  });
}

// ---------------------------------------------------------------- Souvenirs
// Photo réduite sur le téléphone avant l'envoi : 1280 px, WebP (≈ 120 Ko), ou JPEG si le navigateur ne sait pas faire de WebP
function reduirePhoto(fichier, max = 1280) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      const w = c.toDataURL('image/webp', 0.8);
      ok(w.startsWith('data:image/webp') ? w : c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => ko(new Error('Photo illisible'));
    img.src = URL.createObjectURL(fichier);
  });
}
async function vueSouvenirs(creation = false) {
  if (creation) {
    let photo = null;
    app.innerHTML = `<div class="pile apparait">${retour('souvenirs', 'Souvenirs')}<h2>Nouveau souvenir</h2>
      <form id="fs" class="carte pile">
        <label class="bouton contour" style="text-align:center;margin:0">📷 Ajouter une photo<input type="file" accept="image/*" id="fichier" hidden></label>
        <img id="apercu" class="apercu-photo" hidden alt="">
        <div><label>Titre</label><input name="titre" maxlength="80" required placeholder="Notre premier appel de 4 h"></div>
        <div><label>Date</label><input type="date" name="jour" value="${jourLocal()}" required></div>
        <div><label>Lieu (facultatif)</label><input name="lieu" maxlength="80"></div>
        <div><label>Raconte (facultatif)</label><textarea name="texte" maxlength="2000"></textarea></div>
        <div><label>Lien vers une vidéo (facultatif)</label><input name="lien" type="url" inputmode="url" placeholder="https://photos.app.goo.gl/…">
          <p class="doux" style="margin-top:4px">Les vidéos restent sur Google Photos, YouTube (non répertoriée)… : colle ici le lien de partage.</p></div>
        <button class="plein">Garder ce souvenir 💛</button></form></div>`;
    brancherRetour();
    $('#fichier').onchange = ev => { const f = ev.target.files[0]; if (f) essai(async () => { photo = await reduirePhoto(f); $('#apercu').src = photo; $('#apercu').hidden = false; }); };
    $('#fs').onsubmit = ev => {
      ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); const b = $('button.plein', ev.target); b.disabled = true;
      essai(async () => { await api('souvenir_creer', { ...f, photo_data: photo }); toast('Souvenir gardé 💛'); vueSouvenirs(); }).finally(() => { b.disabled = false; });
    };
    return;
  }
  const liste = await essai(() => api('souvenirs')); if (!liste || S.tab !== 'souvenirs') return;
  let annee = null;
  app.innerHTML = `<div class="pile apparait"><div class="ligne entre"><h1>Souvenirs</h1><button id="nouv">+ Ajouter</button></div>
    ${liste.length ? `<div class="frise">${liste.map(s => {
      const y = s.jour.slice(0, 4), entete = y !== annee ? `<div class="annee">${y}</div>` : ''; annee = y;
      return `${entete}<article class="souvenir carte"><div class="doux">${e(dateFr(s.jour))}${s.lieu ? ' · 📍 ' + e(s.lieu) : ''}</div><h3>${e(s.titre)}</h3>
        ${s.photo ? `<img loading="lazy" src="${urlAvecJeton('photo/' + s.photo)}" alt="">` : ''}${s.texte ? `<p style="margin-top:6px">${nl(s.texte)}</p>` : ''}
        ${s.lien ? `<a class="bouton contour lien-video" href="${e(s.lien)}" target="_blank" rel="noopener">▶ Voir la vidéo</a>` : ''}
        ${s.de_moi ? `<button class="leger" data-suppr="${s.id}" style="padding:6px 0;min-height:0;font-size:13px">Supprimer</button>` : ''}</article>`;
    }).join('')}</div>` : `<div class="vide"><div class="ic">📸</div>Votre frise est vide. Ajoutez votre premier souvenir !</div>`}</div>`;
  $('#nouv').onclick = () => vueSouvenirs(true);
  $$('[data-suppr]').forEach(b => b.onclick = () => {
    if (b.dataset.ok) return essai(async () => { await api('souvenir_supprimer', { id: b.dataset.suppr }); vueSouvenirs(); });
    b.dataset.ok = 1; b.textContent = 'Appuie encore pour confirmer';
  });
}

// ---------------------------------------------------------------- Journal : aperçu + historique jour par jour
const essaisTxt = w => !w ? '–' : w.cache ? '🤫' : !w.fini ? 'en cours' : w.gagne ? `${w.nb}/6` : 'raté';
const classeEssais = n => n == null ? '' : n <= 3 ? 'top' : n <= 5 ? 'ok' : n === 6 ? 'juste' : 'rate';
function barreDuel(d, nomLui) {
  const t = d.moi + d.lui + d.egal;
  if (!t) return '<p class="doux">Pas encore de duel : il faut que vous ayez fini tous les deux le même jour.</p>';
  const pc = x => (x / t * 100).toFixed(1) + '%';
  return `<div class="duel"><i class="d-moi" style="width:${pc(d.moi)}"></i><i class="d-egal" style="width:${pc(d.egal)}"></i><i class="d-lui" style="width:${pc(d.lui)}"></i></div>
    <div class="ligne entre doux"><span><b class="or">${d.moi}</b> pour toi</span>${d.egal ? `<span>${d.egal} égalité${d.egal > 1 ? 's' : ''}</span>` : ''}<span><b class="or">${d.lui}</b> pour ${nomLui}</span></div>`;
}
async function vueJournal(plus = false) {
  const a = S.acc || await essai(chargerAccueil); if (!a) return;
  if (!plus) {
    const [b, j] = await Promise.all([essai(() => api('bilan')), essai(() => api('journal'))]);
    if (!b || !j || S.tab !== 'journal') return;
    S.journal = j.jours; S.suite = j.suite; S.bilan = b;
  }
  const b = S.bilan, lui = a.lui, nomLui = e(lui?.nom || 'ta moitié'), P = b.perso;
  const moy = p => p.gagnees ? (p.essais / p.gagnees).toFixed(1).replace('.', ',') : '–';
  const pct = (x, n) => n ? Math.round(x / n * 100) + ' %' : '–';
  const ligne = (t, f) => `<span>${t}</span><b>${f(P.moi)}</b><b>${f(P.lui)}</b>`;
  const cellule = n => `<i class="w ${classeEssais(n)}">${n == null ? '' : n === 7 ? '✗' : n}</i>`;
  const jour = d => {
    const l = [], q = d.question, w = d.wordle, z = d.quiz, h = d.humeurs;
    if (q.moi || q.lui) l.push(`❓ Question du jour : ${q.moi ? '✅' : '⏳'} toi · ${q.lui ? '✅' : '⏳'} ${nomLui}`);
    if (w.moi || w.lui) l.push(`🟩 Mot du jour : toi <b>${essaisTxt(w.moi)}</b> · ${nomLui} <b>${essaisTxt(w.lui)}</b>`);
    if (z.moi || z.lui) l.push(`🧠 Quiz : toi <b>${z.moi ? z.moi.justes + '/' + z.moi.nb : '–'}</b> · ${nomLui} <b>${z.lui ? z.lui.justes + '/' + z.lui.nb : '–'}</b>`);
    for (const x of d.blind) l.push(`🎧 ${x.qui === 'moi' ? 'Tu as' : nomLui + ' a'} ${x.trouve ? 'trouvé' : 'séché sur'} « ${e(x.titre)} » de ${e(x.artiste)}${x.trouve ? ` (${x.nb} essai${x.nb > 1 ? 's' : ''})` : ''}`);
    if (d.mots.moi) l.push(`💌 Tu as laissé ${d.mots.moi > 1 ? d.mots.moi + ' petits mots' : 'un petit mot'}`);
    if (d.mots.lui) l.push(`💌 ${nomLui} a laissé ${d.mots.lui > 1 ? d.mots.lui + ' petits mots' : 'un petit mot'}`);
    for (const s of d.souvenirs) l.push(`📜 Souvenir : « ${e(s.titre)} »${s.photo ? ' 📷' : ''}`);
    return `<article class="carte jour-journal"><div class="ligne entre"><h3>${e(dateFr(d.jour, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>
      <span class="duo-hum">${h.moi ? e(h.moi) : ''}${h.lui ? e(h.lui) : ''}</span></div><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></article>`;
  };
  app.innerHTML = `<div class="pile apparait"><h1>Journal</h1>
    <section class="carte rose"><div class="etiquette">Aperçu</div>
      <div class="compte" style="grid-template-columns:repeat(3,1fr)"><div><b>${b.serie}</b><span>jours de suite 🔥</span></div>
      <div><b>${b.meilleureSerie}</b><span>meilleure série</span></div><div><b>${b.joursEnsemble}</b><span>questions à deux</span></div></div>
      <p class="doux" style="text-align:center;margin-top:8px">${b.ensemble != null ? `${b.ensemble} jours ensemble · ` : ''}${b.souvenirs.n} souvenir${b.souvenirs.n > 1 ? 's' : ''} · ${P.moi.mots + P.lui.mots} petit${P.moi.mots + P.lui.mots > 1 ? 's' : ''} mot${P.moi.mots + P.lui.mots > 1 ? 's' : ''}</p></section>

    <section class="carte pile"><div class="etiquette">Duels</div>
      <div><h3>🟩 Mot du jour</h3>${barreDuel(b.duels.wordle, nomLui)}<p class="doux">Ce mois-ci : toi ${b.duels.wordleMois.moi} – ${b.duels.wordleMois.lui} ${nomLui}</p></div>
      <div><h3>🧠 Quiz du jour</h3>${barreDuel(b.duels.quiz, nomLui)}<p class="doux">Ce mois-ci : toi ${b.duels.quizMois.moi} – ${b.duels.quizMois.lui} ${nomLui}</p></div></section>

    <section class="carte pile"><div class="etiquette">Mot du jour · 14 derniers jours</div>
      <div class="mini-histo"><span class="doux">Toi</span>${b.recents.map(r => cellule(r.moi)).join('')}
        <span class="doux">${nomLui}</span>${b.recents.map(r => cellule(r.lui)).join('')}
        <span></span>${b.recents.map((r, i) => `<i class="jour-lettre">${i % 2 ? '' : new Date(r.jour + 'T12:00:00').getDate()}</i>`).join('')}</div>
      <p class="doux">Nombre d’essais pour trouver le mot (✗ = raté).</p></section>

    <section class="carte pile"><div class="etiquette">Fiches</div>
      <div class="scores"><span></span><span class="t">${e(a.moi.emoji)} Toi</span><span class="t">${lui ? e(lui.emoji) + ' ' + nomLui : ''}</span>
      ${ligne('Mots trouvés', p => `${p.gagnees}/${p.parties}`)}
      ${ligne('Essais en moyenne', moy)}
      ${ligne('Meilleur mot', p => p.meilleur ? p.meilleur + ' essai' + (p.meilleur > 1 ? 's' : '') : '–')}
      ${ligne('Quiz : bonnes réponses', p => `${p.justes}/${p.questions}`)}
      ${ligne('Quiz : réussite', p => pct(p.justes, p.questions))}
      ${ligne('Morceaux devinés', p => `${p.trouves}/${p.morceaux}`)}
      ${ligne('Questions du jour', p => p.reponses)}
      ${ligne('Petits mots', p => p.mots)}</div></section>

    <h2 style="margin-top:22px">Historique</h2>
    ${S.journal.length ? S.journal.map(jour).join('') : '<div class="vide"><div class="ic">📖</div>Rien encore : répondez à la question du jour ou jouez au mot du jour, et ça s’affichera ici.</div>'}
    ${S.suite ? '<button class="contour plein" id="plusAncien">Voir les 30 jours d’avant</button>' : ''}
  </div>`;
  $('#plusAncien')?.addEventListener('click', () => essai(async () => {
    const y = window.scrollY, j = await api('journal', { avant: S.suite });
    S.journal = [...S.journal, ...j.jours]; S.suite = j.suite; await vueJournal(true); window.scrollTo(0, y);
  }));
}

// ---------------------------------------------------------------- Nous
async function vueNous() {
  const a = S.acc || await essai(chargerAccueil); if (!a) return;
  const mois = S.mois || a.jour.slice(0, 7);
  const [hum, hist, st] = await Promise.all([essai(() => api('humeurs_mois', { mois })), essai(() => api('historique')), essai(() => api('stockage'))]);
  if (S.tab !== 'nous') return;
  const [y, m] = mois.split('-').map(Number), premier = (new Date(y, m - 1, 1).getDay() + 6) % 7, nb = new Date(y, m, 0).getDate();
  const cases = [];
  for (let i = 0; i < premier; i++) cases.push('<div></div>');
  for (let d = 1; d <= nb; d++) {
    const j = `${mois}-${String(d).padStart(2, '0')}`, mm = (hum || []).find(h => h.jour === j && h.qui === 'moi'), ll = (hum || []).find(h => h.jour === j && h.qui === 'lui');
    cases.push(`<div class="j" title="${e([mm?.mot, ll?.mot].filter(Boolean).join(' / '))}"><span class="e">${mm ? e(mm.emoji) : ''}${ll ? e(ll.emoji) : ''}</span>${mm || ll ? '' : d}</div>`);
  }
  const decal = n => { const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const retro = a.couple.retrouvailles ? new Date(a.couple.retrouvailles) : null;
  const retroLocal = retro ? new Date(retro - retro.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '';
  app.innerHTML = `<div class="pile apparait"><h1>Nous</h1>
    <section class="carte pile"><div class="etiquette">Calendrier des humeurs</div>
      <div class="ligne entre"><button class="leger" id="mPrec">‹</button><h3>${e(new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h3><button class="leger" id="mSuiv">›</button></div>
      <div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<div class="t">${x}</div>`).join('')}${cases.join('')}</div></section>

    <form id="fr" class="carte pile"><div class="etiquette">Nos réglages</div>
      <div><label>Nom affiché</label><input name="nom" maxlength="30" value="${e(a.couple.nom)}"></div>
      <div><label>Ensemble depuis le</label><input type="date" name="depuis" value="${e(a.couple.depuis || '')}"></div>
      <div><label>Prochaines retrouvailles</label><input type="datetime-local" name="retrouvailles" value="${retroLocal}"></div>
      <div><label>Mon emoji</label><div class="humeurs" id="emo">${EMOJIS.map(x => `<button type="button" class="${a.moi.emoji === x ? 'choisi' : ''}">${x}</button>`).join('')}</div></div>
      <button class="plein">Enregistrer</button></form>

    ${hist?.length ? `<section class="carte pile"><div class="etiquette">Nos réponses passées</div>${hist.slice(0, 30).map(h => `<div class="pile" style="border-top:1px solid var(--ligne);padding-top:12px">
      <div class="doux">${e(dateFr(h.jour))}</div><b>${e(h.question)}</b>
      ${h.moi ? `<div class="bulle-rep"><div class="qui">${e(a.moi.emoji)} Toi</div>${nl(h.moi)}</div>` : ''}${h.lui ? `<div class="bulle-rep"><div class="qui">${e(a.lui?.emoji)} ${e(a.lui?.nom)}</div>${nl(h.lui)}</div>` : ''}</div>`).join('')}</section>` : ''}

    ${st ? `<section class="carte pile"><div class="etiquette">Place des photos</div>
      <div class="jauge"><i style="width:${Math.min(100, st.utilise / st.quota * 100).toFixed(1)}%"></i></div>
      <p class="doux">${st.photos} photo${st.photos > 1 ? 's' : ''} · ${(st.utilise / 1048576).toFixed(1)} Mo sur ${Math.round(st.quota / 1048576)} Mo</p></section>` : ''}

    <section class="carte pile"><div class="etiquette">Code d’accès</div><div class="ligne entre"><h3>${e(a.couple.code)}</h3><span class="doux">pour un nouvel appareil</span></div>
      <button class="contour plein" id="deco">Se déconnecter de ce téléphone</button></section>
  </div>`;
  let emoji = a.moi.emoji;
  $('#mPrec').onclick = () => { S.mois = decal(-1); vueNous(); };
  $('#mSuiv').onclick = () => { S.mois = decal(1); vueNous(); };
  $$('#emo button').forEach(b => b.onclick = () => { $$('#emo button').forEach(x => x.classList.remove('choisi')); b.classList.add('choisi'); emoji = b.textContent; });
  $('#fr').onsubmit = ev => {
    ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target));
    essai(async () => { await api('reglages', { ...f, emoji, retrouvailles: f.retrouvailles ? new Date(f.retrouvailles).toISOString() : null }); S.acc = null; await chargerAccueil(); toast('Enregistré'); vueNous(); });
  };
  $('#deco').onclick = ev => { if (!ev.target.dataset.ok) { ev.target.dataset.ok = 1; ev.target.textContent = 'Appuie encore pour confirmer'; return; } setJeton(null); location.reload(); };
}

// ---------------------------------------------------------------- Démarrage
function demarrer() {
  if (!connecte()) return entree();
  tabs.hidden = false;
  aller('jour');
}
// Rafraîchit l'écran du jour quand on revient sur l'application (l'autre a peut-être répondu)
document.addEventListener('visibilitychange', () => { if (!document.hidden && connecte() && S.tab === 'jour' && !$('textarea:focus, input:focus')) vueJour(); });
demarrer();
