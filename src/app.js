// Pour nous — interface (une seule page, mobile d'abord)
import { dessinerScene, imagePortrait, imageObjet } from './rpg-art.js';
import { creerJeu } from './rpg-jeu.js';
import { api, get, connecte, setJeton, urlAvecJeton } from './api.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app'), tabs = $('#tabs');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nl = s => e(s).replace(/\n/g, '<br>');
const HUMEURS = ['🥰', '😊', '😌', '🥱', '😔', '😤', '🤒', '🤩'];
const EMOJIS = ['🛡️', '🗡️', '⚔️', '🏹', '🪓', '🔱', '🔮', '🪄', '📜', '🧪', '🌿', '🍄', '🌙', '⭐', '🔥', '💎', '👑', '🏰', '🐉', '🐺', '🦉', '🦅', '🦄', '🐈‍⬛', '🧝', '🧝‍♀️', '🧙', '🧙‍♀️', '🧚', '🧛', '🧌', '💀'];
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
      <div data-slot-install="entree"></div>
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
const memoriserPage = () => { try { history.replaceState(null, '', '#' + S.tab + (S.sous ? '/' + S.sous : '')); } catch {} };
function aller(tab, sous) {
  S.tab = tab; S.sous = sous || null; marquerVu(tab); majPastilles(); memoriserPage();
  $$('#tabs button').forEach(b => b.classList.toggle('actif', b.dataset.tab === tab));
  window.scrollTo(0, 0);
  ({ jour: vueJour, jeux: vueJeux, journal: vueJournal, avoir: vueAvoir, nous: vueNous })[tab]();
}
$$('#tabs button').forEach(b => b.onclick = () => aller(b.dataset.tab));
const retour = (tab, txt = 'Retour') => `<button class="leger retour" data-retour="${tab}">← ${txt}</button>`;
const brancherRetour = () => $$('[data-retour]').forEach(b => b.onclick = () => aller(b.dataset.retour));

// Pastilles des onglets : du nouveau de l'autre depuis ma dernière visite de l'onglet (+ jeux à faire)
const cleVu = () => 'bulle_vu_' + (S.acc?.moi?.nom || '');
const vus = () => { try { return JSON.parse(localStorage.getItem(cleVu()) || '{}'); } catch { return {}; } };
function marquerVu(tab) { const v = vus(); v[tab] = Date.now(); if (tab === 'journal') v.journal = Date.now(); try { localStorage.setItem(cleVu(), JSON.stringify(v)); } catch {} }
function majPastilles() {
  if (!S.acc) return;
  const act = S.acc.activite || {}, v = vus(), j = S.acc.jeux || {}, nouveau = t => act[t] && Date.parse(act[t]) > (v[t] || 0);
  const etat = { jour: nouveau('jour'), jeux: nouveau('jeux') || !!(j.quiz || j.blind || !j.wordle_fini || S.acc.duo?.a_moi), avoir: nouveau('avoir'), nous: nouveau('nous') };
  etat.journal = ['jour', 'jeux', 'avoir', 'nous'].some(t => act[t] && Date.parse(act[t]) > (v.journal || 0));
  for (const [t, on] of Object.entries(etat)) { const p = $(`#tabs [data-tab="${t}"] .pastille`); if (p) p.hidden = !on || S.tab === t; }
  const n = Object.values(etat).filter(Boolean).length;
  try { n ? navigator.setAppBadge?.(n).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {}); } catch {}
}
setInterval(() => { if (!document.hidden && connecte()) chargerAccueil().catch(() => {}); }, 60000);

async function chargerAccueil() {
  S.acc = await api('accueil');
  majPastilles();
  return S.acc;
}

// ---------------------------------------------------------------- Aujourd'hui
function compteARebours(iso) {
  const ms = Date.parse(iso) - Date.now();
  if (!(ms > 0)) return null;
  const j = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  return `<div class="compte"><div><b>${j}</b><span>jours</span></div><div><b>${h}</b><span>heures</span></div><div><b>${m}</b><span>min</span></div><div><b>${s}</b><span>sec</span></div></div>`;
}

async function historiquesJournal(a) {
  await questionsPassees(a);
  const d = await essai(() => api('duo')); if (!d?.passees?.length || S.tab !== 'journal') return;
  const w = document.createElement('div'); w.innerHTML = blocDuoParties(d, e(a.lui?.nom || 'ta moitié'), a.moi.nom); $('#histos')?.appendChild(w.firstElementChild);
}
async function questionsPassees(a) {
  const hist = await essai(() => api('historique')); if (!hist?.length || S.tab !== 'journal') return;
  const bloc = document.createElement('details'); bloc.className = 'carte pile nos-parties'; bloc.open = !!S.histoOuvert;
  const MAX = 10, rendre = () => {
    const l = S.histoTout ? hist : hist.slice(0, MAX);
    bloc.innerHTML = `<summary class="etiquette">💬 Questions (${hist.length})</summary>${l.map(h => `<div class="pile" style="border-top:1px solid var(--ligne);padding-top:12px">
      <div class="doux">${e(dateFr(h.jour, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><b>${e(h.question)}</b>
      ${h.moi ? `<div class="bulle-rep"><div class="qui">${e(a.moi.emoji)} Toi</div>${nl(h.moi)}</div>` : '<div class="doux">Tu n’avais pas répondu.</div>'}
      ${h.lui ? `<div class="bulle-rep"><div class="qui">${e(a.lui?.emoji)} ${e(a.lui?.nom)}</div>${nl(h.lui)}</div>` : `<div class="doux">${e(a.lui?.nom || 'L’autre')} n’avait pas répondu.</div>`}</div>`).join('')}
      ${hist.length > MAX ? `<button class="leger" id="histoPlus">${S.histoTout ? 'Masquer les anciennes' : `Voir les ${hist.length - MAX} plus anciennes`}</button>` : ''}`;
    $('#histoPlus', bloc)?.addEventListener('click', () => { S.histoTout = !S.histoTout; rendre(); });
  };
  rendre(); bloc.addEventListener('toggle', () => { S.histoOuvert = bloc.open; });
  $('#histos')?.appendChild(bloc);
}
async function vueJour() {
  const a = await essai(chargerAccueil); if (!a || S.tab !== 'jour') return;
  const lui = a.lui, q = a.question, h = a.humeurs;
  const ensemble = a.couple.depuis ? Math.floor((Date.parse(a.jour) - Date.parse(a.couple.depuis)) / 864e5) : null;
  app.innerHTML = `<div class="pile apparait">
    <div class="entete"><div><div class="etiquette">${e(dateFr(a.jour, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${e(a.couple.nom)}</h1></div>
      <div class="duo" title="${e(a.moi.nom)}${lui ? ' & ' + e(lui.nom) : ''}">${e(a.moi.emoji)}${lui ? e(lui.emoji) : ''}</div></div>

    <div data-slot-install="jour"></div>
    ${S.nouveau || !lui ? `<div class="carte menthe pile"><h3>Invite ta moitié 💌</h3><p>Envoie-lui ce code pour qu’il ou elle te rejoigne :</p>
      <div class="ligne entre"><h2>${e(a.couple.code)}</h2><button class="contour" id="partager">Partager</button></div></div>` : ''}

    ${a.couple.retrouvailles && compteARebours(a.couple.retrouvailles) ? `<div class="carte rose"><div class="etiquette">Avant de se retrouver</div><div id="compte">${compteARebours(a.couple.retrouvailles)}</div></div>` : ''}

    ${a.prochain ? `<section class="carte pile" id="prochain" style="cursor:pointer"><div class="etiquette">Prochain moment</div>
      <h3>📅 ${e(a.prochain.titre)}</h3><p class="doux">${e(periode(a.prochain))} · ${e(a.prochain.debut <= a.jour ? 'en ce moment 💞' : dansJours(a.prochain.debut))}</p></section>` : ''}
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
  $('#prochain')?.addEventListener('click', () => { S.jourChoisi = a.prochain.debut; S.mois = a.prochain.debut.slice(0, 7); aller('nous'); });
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
  if (S.sous === 'sem') return vueSem();
  if (S.sous === 'duo') return vueDuo();
  if (S.sous === 'rpg') return vueRpg();
  if (S.sous === 'sceau' && SCEAU_VISIBLE) return vueSceau();
  const [a, sc] = await Promise.all([essai(chargerAccueil), essai(() => api('scores'))]); if (!a || S.tab !== 'jeux') return;
  const j = a.jeux, lui = a.lui;
  const ligne = (t, f) => `<span>${t}</span><b>${f(sc.moi)}</b><b>${sc.lui ? f(sc.lui) : '–'}</b>`;
  app.innerHTML = `<div class="pile apparait"><h1>Jeux</h1>
    <div class="etiquette">Chaque jour</div>
    <div class="tuiles">
      <button class="tuile large" data-jeu="wordle"><span class="ic">🟩</span><div><b>Le mot du jour</b><div class="doux">${j.wordle_fini ? 'Fait ! Reviens demain' : 'Le même mot pour vous deux, 6 essais'}</div></div>${j.wordle_fini ? '' : '<i class="badge">1</i>'}</button>
      <button class="tuile" data-jeu="quiz"><span class="ic">🧠</span><div><b>Quiz du jour</b><div class="doux">Culture générale</div></div>${j.quiz ? `<i class="badge">${j.quiz}</i>` : ''}</button>
      <button class="tuile" data-jeu="sem"><span class="ic">🌡️</span><div><b>Le mot secret</b><div class="doux">Plus chaud, plus froid…</div></div></button>
    </div>
    <div class="etiquette">L’un pour l’autre</div>
    <div class="tuiles">
      <button class="tuile large" data-jeu="blind"><span class="ic">🎧</span><div><b>Blind test</b><div class="doux">Envoie un morceau, l’autre le devine</div></div>${j.blind ? `<i class="badge">${j.blind}</i>` : ''}</button>
    </div>
    <div class="etiquette">Ensemble, en équipe</div>
    <div class="tuiles">
      ${a.rpg?.cache ? (!SCEAU_VISIBLE ? '' : '<button class="tuile large sceau" data-jeu="sceau"><span class="ic">📜</span><div><b>Un parchemin scellé…</b><div class="doux">Une énigme garde l’entrée d’une aventure</div></div><i class="badge">🔒</i></button>') : `<button class="tuile large" data-jeu="rpg"><span class="ic">⚔️</span><div><b>La Chronique</b><div class="doux">${a.rpg ? (a.rpg.a_moi ? 'Combat en cours : à toi d’agir' : 'Combat en cours : on attend l’autre') : 'Jeu de rôle à deux : paladin et druide'}</div></div>${a.rpg?.a_moi ? '<i class="badge">!</i>' : ''}</button>`}
      <button class="tuile large" data-jeu="duo"><span class="ic">🕵️</span><div><b>Duo d’espions</b><div class="doux">${duoTexte(a.duo)}</div></div>${a.duo?.a_moi ? '<i class="badge">!</i>' : ''}</button>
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

// Le mot secret (façon Cémantix) : température de chaque mot par rapport au mot du jour
const emoSem = x => x.rang === 1000 ? '🥳' : x.rang >= 990 ? '😱' : x.rang >= 900 ? '🔥' : x.rang ? '🥵' : x.temp < 0 ? '🧊' : x.temp < 20 ? '🥶' : '😎';
const ligneSem = (x, dernier) => `<div class="sem-l ${dernier ? 'dernier' : ''} ${x.rang === 1000 ? 'gagne' : ''}"><span class="n">${x.indice ? '💡' : x.n}</span><b>${e(x.mot)}</b><span class="t">${String(x.temp).replace('.', ',')} °C</span><span class="e">${emoSem(x)}</span>
  <span class="r">${x.rang ? `<i style="width:${x.rang / 10}%"></i><em>${x.rang}</em>` : ''}</span></div>`;
async function vueSem(dernier) {
  const d = await essai(() => api('sem')); if (!d || S.tab !== 'jeux' || S.sous !== 'sem') return;
  if (!d.dispo) { app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<h1>Le mot secret</h1><section class="carte"><p class="doux">Le dictionnaire du jeu s’installe sur le serveur… Reviens dans quelques minutes.</p></section></div>`; brancherRetour(); return; }
  const tri = [...d.essais].sort((a, b) => b.temp - a.temp), l = d.lui;
  app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<h1>Le mot secret</h1>
    ${d.trouve ? `<section class="carte rose"><h3>🥳 Trouvé : ${e(d.mot)}</h3><p class="doux">En ${d.essais.length} essai${d.essais.length > 1 ? 's' : ''}${d.indices ? ` et ${d.indices} indice${d.indices > 1 ? 's' : ''}` : ''}.</p></section>`
      : `<form id="fsem" class="carte pile"><p class="doux" style="margin:0">Trouve le mot du jour. Chaque mot proposé reçoit une température : plus il est proche par le sens, plus il est chaud. Dans les 1000 mots les plus proches, tu vois aussi son rang (1000 = le mot).</p>
        <div class="ligne" style="gap:8px"><input name="mot" placeholder="Un mot…" autocomplete="off" autocapitalize="none" required style="flex:1"><button class="plein" style="width:auto;padding:0 18px">Essayer</button></div>
        <div class="ligne entre"><span class="doux" style="font-size:12px">Noms au singulier, verbes à l’infinitif.</span><button type="button" class="leger" id="indice">💡 Indice</button></div></form>`}
    ${dernier && !d.trouve ? `<section class="carte pile"><div class="etiquette">${dernier.indice ? 'Indice' : dernier.deja ? 'Déjà essayé' : 'Ton essai'}</div>${ligneSem(dernier, true)}</section>` : ''}
    ${l ? `<section class="carte sem-lui"><b>${e(l.nom)}</b> <span class="doux">· ${l.n} essai${l.n > 1 ? 's' : ''}${l.meilleure != null ? ` · au plus chaud ${String(l.meilleure).replace('.', ',')} °C${l.meilleurRang ? ` (${l.meilleurRang}/1000)` : ''}` : ''}</span>${l.trouve ? ' · ✅ trouvé !' : ''}</section>` : ''}
    <section class="carte pile"><div class="etiquette">Tes essais (${d.essais.length})</div>${tri.length ? `<div class="sem-liste">${tri.map(x => ligneSem(x, dernier && x.mot === dernier.mot)).join('')}</div>` : '<p class="doux">Lance-toi avec un premier mot, n’importe lequel.</p>'}</section>
    ${l?.essais ? `<details class="carte"><summary><b>Les essais de ${e(l.nom)}</b></summary><div class="sem-liste" style="margin-top:8px">${[...l.essais].sort((a, b) => b.temp - a.temp).map(x => ligneSem(x)).join('')}</div></details>` : ''}
    <p class="doux" style="font-size:12px">Le mot d’hier : <b>${e(d.hier)}</b> · Dictionnaire : frWac, J.-P. Fauconnier (CC-BY)</p></div>`;
  brancherRetour();
  const f = $('#fsem'); if (f) { if (!('ontouchstart' in window)) f.mot.focus();
    f.onsubmit = ev => { ev.preventDefault(); const mot = f.mot.value.trim(); if (!mot) return; essai(async () => { const r = await api('sem_essai', { mot }); if (r.trouve) toast('🥳 Bravo, c’était « ' + r.mot + ' » !'); vueSem(r.dernier); }); }; }
  $('#indice')?.addEventListener('click', ev => { if (!ev.target.dataset.ok) { ev.target.dataset.ok = 1; ev.target.textContent = 'Sûr ? Appuie encore'; return; } essai(async () => { const r = await api('sem_indice'); vueSem(r.dernier); }); });
}

// La Chronique : jeu de rôle coopératif (paladin et druide), dés visibles
const barre = (v, max, cls = '') => `<div class="rj ${cls}"><i style="width:${Math.max(0, Math.min(100, 100 * v / max))}%"></i><span>${v} / ${max}</span></div>`;
function ligneRpg(l, noms) {
  const qui = l.qui === 'paladin' ? `🛡️ ${noms.paladin}` : l.qui === 'druide' ? `🌿 ${noms.druide}` : /^e|ennemi/.test(l.qui) ? '🗡️' : '';
  if (l.t === 'jet') return `<li class="${/^e|ennemi/.test(l.qui) ? 'ennemi' : ''}"><span class="d20 ${l.crit ? 'crit' : l.de === 1 ? 'fumble' : ''}">${l.de}</span><span>${qui} <b>${e(l.action)}</b> ${l.total !== l.de ? `(${l.de} + ${l.total - l.de} = ${l.total} contre ${l.seuil})` : `(contre ${l.seuil})`} : ${e(l.txt)}</span></li>`;
  if (l.t === 'soin') return `<li><span class="d6">${l.des[0]}</span><span class="d6">${l.des[1]}</span><span>${qui} ${e(l.txt)}</span></li>`;
  if (l.t === 'fin') return `<li class="fin">🏆 ${e(l.txt)}</li>`;
  if (l.t === 'recit') return `<li class="doux">${e(l.txt)}</li>`;
  return `<li class="doux">${qui} ${e(l.txt)}</li>`;
}
const SCEAU_VISIBLE = true;   // la tuile du parchemin scellé est visible pour Céline (décision d'Yvan, 02/01)
// Le sceau : logigramme à résoudre pour ouvrir la Chronique (grilles à cocher gardées sur l'appareil)
async function vueSceau() {
  const z = await essai(() => api('rpg_sceau')); if (!z || S.tab !== 'jeux' || S.sous !== 'sceau') return;
  if (z.ouvert) return aller('jeux', 'rpg');
  let marques = {}; try { marques = JSON.parse(localStorage.getItem('bulle_sceau') || '{}'); } catch {}
  const grille = (id, cols, titre) => `<div class="lg"><div class="lg-t">${titre}</div><table><tr><th></th>${cols.map(c => `<th>${e(c)}</th>`).join('')}</tr>
    ${z.brigands.map((b, i) => `<tr><th>${e(b)}</th>${cols.map((c, j) => { const k = `${id}${i}${j}`, m = marques[k]; return `<td data-k="${k}" class="${m === 1 ? 'non' : m === 2 ? 'oui' : ''}">${m === 1 ? '✗' : m === 2 ? '●' : ''}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
  app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<h1>Le parchemin scellé</h1>
    <section class="carte pile parchemin">${z.intro.map(p => `<p>${e(p)}</p>`).join('')}</section>
    <section class="carte pile"><div class="etiquette">Les indices</div><ol class="indices">${z.indices.map(x => `<li>${e(x)}</li>`).join('')}</ol></section>
    <section class="carte pile"><div class="etiquette">Tes grilles</div><p class="doux" style="font-size:12px">Touche une case : ✗ (non), puis ● (oui), puis vide.</p>
      <div class="lgs">${grille('a', z.armes, '⚔️ Armes')}${grille('o', z.or, '🪙 Pièces')}${grille('c', z.cachettes, '🌳 Cachettes')}</div>
      <button class="leger" id="effacer">Tout effacer</button></section>
    <form class="carte pile" id="fsceau"><div class="etiquette">Briser le sceau</div><input name="code" inputmode="numeric" maxlength="4" placeholder="Code à 4 chiffres" autocomplete="off" required><button class="plein">🔓 Essayer</button></form></div>`;
  brancherRetour();
  const sauver = () => { try { localStorage.setItem('bulle_sceau', JSON.stringify(marques)); } catch {} };
  $$('[data-k]').forEach(td => td.onclick = () => { const m = ((marques[td.dataset.k] || 0) + 1) % 3; marques[td.dataset.k] = m; td.className = m === 1 ? 'non' : m === 2 ? 'oui' : ''; td.textContent = m === 1 ? '✗' : m === 2 ? '●' : ''; sauver(); });
  $('#effacer').onclick = () => { marques = {}; sauver(); vueSceau(); };
  $('#fsceau').onsubmit = ev => { ev.preventDefault(); essai(async () => { await api('rpg_debloquer', { code: ev.target.code.value }); toast('🔓 Le sceau se brise !'); S.acc = null; aller('jeux', 'rpg'); }); };
}
async function vueRpg() {
  const r = await essai(() => api('rpg')); if (!r || S.tab !== 'jeux' || S.sous !== 'rpg') return;
  const acc = S.acc || await essai(chargerAccueil), moi = r.role, lui = moi === 'paladin' ? 'druide' : 'paladin', nomLui = e(acc?.lui?.nom || 'l’autre');
  app.innerHTML = `<div class="rpg-ecran apparait">${retour('jeux', 'Jeux')}
    <div class="rpg-hud"><div id="hudP"></div><div class="rpg-icones"><button data-pan="histoire" title="L’histoire">📖</button><button data-pan="sac" title="Inventaire">🎒</button><button data-pan="carte" title="Carte">🗺️</button><button data-pan="des" title="Journal des dés">📜</button></div><div id="hudD"></div></div>
    <div id="jeu"></div><div id="etat" class="rpg-etat"></div><div id="aide" class="rpg-aide"></div><div id="barre" class="rpg-barre"></div><div id="panneau" class="rpg-panneau" hidden></div></div>`;
  brancherRetour();
  const jeu = creerJeu($('#jeu'), { viser: i => { if (S.rpgBesoin !== 'ennemi') return; S.rpgCible = i; jeu.J.cibleVisee = i; barreActions(); }, sol: () => {}, point: id => fouiller(id) });
  const J = jeu.J, vuKey = k => 'bulle_rpg_vu_' + k, dejaVu = k => { try { return !!localStorage.getItem(vuKey(k)); } catch { return true; } }, marquer = k => { try { localStorage.setItem(vuKey(k), '1'); } catch {} };
  let R = r, occupe = false;
  const hud = () => { for (const [id, k] of [['#hudP', 'paladin'], ['#hudD', 'druide']]) { const h = R.heros[k], pv = R.a.combat ? R.a.combat.pv[k] : h.pvMax;
    $(id).innerHTML = `<img src="${imagePortrait(k, 2, k === 'druide')}" alt=""><div><b>${k === moi ? 'Toi' : nomLui}</b> <span>niv. ${h.niveau}</span>${barre(pv, h.pvMax, 'pv')}</div>`; $(id).className = 'hud-h ' + k; } };
  const aide = t => { $('#aide').textContent = t || ''; };
  const nomDe = q => q === moi ? 'Toi' : q === lui ? nomLui : /^e\d/.test(q) ? e(R.a.combat?.ennemis?.[+q.slice(1)]?.nom || R.chapitre?.ennemis?.[+q.slice(1)] || 'Brigand') : q === 'paladin' || q === 'druide' ? (q === moi ? 'toi' : nomLui) : '';
  const cibleTxt = c => c === moi ? 'toi' : c === lui ? nomLui : nomDe(c);
  function resumeTour(l) {
    const out = [];
    for (const x of l) {
      if (x.t === 'jet' && (x.qui === 'paladin' || x.qui === 'druide')) out.push(`${x.combo ? '🤝' : x.qui === moi ? '🫵' : '💬'} <b>${x.combo ? 'Vous deux' : nomDe(x.qui)}</b> : ${e(x.action)} ${x.sort ? '✨' : x.ok ? `→ ${cibleTxt(x.cible)}${x.dg ? ` <span class="dg">−${x.dg}</span>` : ' ✔'}` : '→ raté'}`);
      else if (x.t === 'soin') out.push(`${x.qui === moi ? '🫵' : '💬'} <b>${nomDe(x.qui)}</b> : ${x.objet === 'potion' ? 'Potion' : x.objet === 'herbes' ? 'Herbes' : 'Soin'} → ${cibleTxt(x.cible)} <span class="sn">+${x.gain ?? 0}</span>`);
      else if (x.t === 'info' && (x.qui === 'paladin' || x.qui === 'druide')) out.push(`${x.qui === moi ? '🫵' : '💬'} <b>${nomDe(x.qui)}</b> ${e(x.txt)}`);
    }
    const ennemis = l.filter(x => x.t === 'jet' && /^e\d/.test(x.qui)), touches = ennemis.filter(x => x.ok && x.dg);
    if (ennemis.length) out.push(`🗡️ Brigands : ${touches.length ? touches.map(x => `${nomDe(x.qui)} → ${cibleTxt(x.cible)} <span class="dg">−${x.dg}</span>`).join(', ') : 'tous ratés'}`);
    const fin = l.find(x => x.t === 'fin'); if (fin) out.push(`🏆 ${e(fin.txt)}`);
    return out;
  }
  function resumeNuit(l) { return l.map(x => x.t === 'conf' ? `🤝 Confiance ${x.n > 0 ? '+' : ''}${x.n}` : x.t === 'vote' ? `🔥 ${e(x.q)} → <b>${e(x.choix)}</b>${x.accord ? ' (d’accord !)' : ' (le dé a tranché)'}` : x.t === 'jet' ? `${x.qui === moi ? '🫵' : '💬'} <b>${nomDe(x.qui)}</b> 🎲 ${x.de} : ${e(x.txt)}` : `${x.qui === moi ? '🫵' : '💬'} <b>${nomDe(x.qui)}</b> ${e(x.txt)}`); }
  function etat() {
    const a = R.a, c = a.combat, dernierTour = [...(a.log || [])].reverse().find(x => x.t === 'tour');
    const ch = !c && R.fouille ? 'Après l’embuscade' : !c && R.camp ? '🔥 Le camp' : R.chapitre?.titre || (R.histoire || []).slice(-1)[0]?.titre || '';
    let faire;
    if (R.suite && !c) faire = '📖 Fin des chapitres écrits : à suivre…';
    else if (!c) faire = a.fin === 'defaite' ? '⚔️ Vous êtes tombés : retentez le combat.' : R.lieu === 'duel' ? '⚔️ Le duel vous attend.' : '⚔️ Le combat peut commencer.';
    else if (R.choisi) faire = `⏳ Ton action est choisie. ${nomLui} doit choisir la sienne : les dés seront lancés à ce moment-là.`;
    else faire = `👉 <b>À toi de jouer</b> : choisis ton action${c.choix?.[lui] ? ` (${nomLui} a déjà choisi la sienne, en secret)` : ''}.`;
    if (!c && R.fouille) { const n = R.fouille.restantes[moi]; faire = n ? `🔍 <b>Fouillez l’embuscade</b> : touche les étincelles. Il te reste ${n} fouille${n > 1 ? 's' : ''}.` : `🔍 Tu as fini de fouiller.${R.fouille.restantes[lui] ? ` ${nomLui} peut encore fouiller.` : ''} Reprenez la route quand vous voulez.`; }
    if (!c && R.camp) faire = R.camp.faiteAujourdhui ? `🌙 La nuit est passée. Revenez demain soir pour une nouvelle veillée.` : R.camp.moiChoisi ? `⏳ Ta soirée est choisie. On attend ${nomLui}…` : `🔥 <b>Veillée au camp</b> (nuit ${R.camp.nuit + 1}) : choisis ce que tu fais ce soir${R.camp.luiChoisi ? ` (${nomLui} a déjà choisi)` : ''}.`;
    const vivants = c ? c.ennemis.filter(x => x.pv > 0).length : 0;
    $('#etat').innerHTML = `<div class="ligne entre"><b>${e(ch)}</b><span class="doux">${c ? (c.duel ? `Duel · tour ${c.tour}` : `Tour ${c.tour} · ${vivants}/${c.ennemis.length} brigands debout`) : ''}</span></div>
      <p class="faire">${faire}</p>
      ${c && !c.duel && c.intentions ? `<div class="doux legende">Au-dessus des brigands : <span class="vp">🗡 vise ${moi === 'paladin' ? 'toi' : nomLui}</span> · <span class="vd">🗡 vise ${moi === 'druide' ? 'toi' : nomLui}</span></div>` : ''}
      <div class="confiance" title="Confiance entre vos personnages"><span>🤝 Confiance</span>${barre(R.confiance, 100, 'xp conf')}<span class="doux">${R.confiance}/100${R.confiance >= R.seuilCombinee ? ' · attaque combinée débloquée' : ` · attaque combinée à ${R.seuilCombinee}`}</span></div>
      ${!c && R.fouille ? `<ul class="fouilles">${Object.entries(R.fouille.faits).map(([k, f]) => `<li>${f.ok ? '✅' : '❌'} ${e(R.fouille.lieux[k].nom)} · ${f.par === moi ? 'toi' : nomLui}</li>`).join('')}</ul>` : ''}
      ${!c && R.camp?.journal?.length ? `<details><summary>Dernière nuit (${R.camp.journal[0].nuit})</summary><ul>${resumeNuit(R.camp.journal[0].lignes).map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}
      ${dernierTour && (c || a.fin) ? `<details ${S.rpgResume ? 'open' : ''}><summary>Dernier tour (${dernierTour.n})${dernierTour.a ? ' · ' + e(new Date(dernierTour.a).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })) : ''}</summary><ul>${resumeTour(dernierTour.lignes).map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}`;
    $('#etat details')?.addEventListener('toggle', ev => { S.rpgResume = ev.target.open; });
  }
  const cleTour = 'bulle_rpg_tour_vu', tourVu = () => { try { return +localStorage.getItem(cleTour) || 0; } catch { return 0; } }, marquerTour = n => { try { localStorage.setItem(cleTour, String(n)); } catch {} };
  function placer() {
    const a = R.a, c = a.combat, lieu = R.lieu; J.lieu = lieu; J.titre = null; J.montrerPv = !!c; J.cibleVisee = S.rpgCible ?? null;
    const P = J.heros.paladin, D = J.heros.druide; P.attache = D.cache = P.dort = false; J.defile = false; D.liee = lieu === 'embuscade' && !c && !dejaVu('avant' + a.chapitre) && a.chapitre === 0;
    const pv = k => c ? c.pv[k] : R.heros[k].pvMax; P.pv = pv('paladin'); P.pvMax = R.heros.paladin.pvMax; D.pv = pv('druide'); D.pvMax = R.heros.druide.pvMax;
    J.noms = { [moi]: 'Toi', [lui]: acc?.lui?.nom || 'L’autre' }; J.intentions = c?.intentions || null;
    if (c) J.ennemis = c.ennemis.map(x => ({ ...x, visible: true }));
    else if (lieu === 'embuscade' && R.chapitre) J.ennemis = R.chapitre.ennemis.map((n, i) => ({ nom: n, pv: 1, pvMax: 1, visible: dejaVu('avant' + a.chapitre) }));
    else J.ennemis = lieu === 'duel' ? [] : J.ennemis.map(x => ({ ...x, pv: 0 }));
    J.cachesVisibles = false;
    if (lieu === 'duel') { D.x = D.vx = 120; D.y = 146; P.x = P.vx = 200; P.y = 144; J.ennemis = [0, 1, 2, 3].map(() => ({ pv: 0, pvMax: 1 })); }
    else if (lieu === 'camp') { P.x = P.vx = 100; P.y = 152; P.attache = true; D.x = D.vx = 236; D.y = 154; D.dir = -1; J.ennemis = []; }
    else if (c || dejaVu('avant' + a.chapitre)) { P.x = P.vx = 172; P.y = 142; D.x = D.vx = 146; D.y = 148; P.dir = D.dir = 1; }
    else if (!J.enMarche) { P.x = P.vx = -12; P.y = 142; D.x = D.vx = -34; D.y = 148; }
    if (R.suite && !c && !R.camp) J.titre = 'À suivre…';
    if (a.fin === 'defaite' && !c) J.titre = 'Vous êtes tombés…';
  }
  function barreActions() {
    etat();
    const a = R.a, c = a.combat, b = $('#barre');
    J.points = !c && R.fouille ? Object.entries(R.fouille.lieux).map(([id, x]) => ({ id, x: x.pos[0], y: x.pos[1], fait: !!R.fouille.faits[id]?.ok })) : [];
    if (!c && R.fouille) { b.innerHTML = '<button class="plein" id="continuer">➜ Reprendre la route</button>'; aide(R.fouille.restantes[moi] ? '👆 Touche une étincelle pour fouiller' : '');
      $('#continuer').onclick = ev => { if (!ev.target.dataset.ok && R.fouille.restantes[moi] + R.fouille.restantes[lui] > 0) { ev.target.dataset.ok = 1; ev.target.textContent = 'Il reste des fouilles : sûr ? Appuie encore'; return; }
        essai(async () => { R = await api('rpg_continuer'); placer(); hud(); barreActions(); if (R.lieu === 'duel' && R.chapitre && !dejaVu('avant' + R.a.chapitre)) { occupe = true; await jeu.dialogue(R.chapitre.avant); marquer('avant' + R.a.chapitre); occupe = false; barreActions(); } }); };
      return; }
    if (!c && R.camp) {
      if (R.camp.faiteAujourdhui || R.camp.moiChoisi) { b.innerHTML = ''; aide(''); return; }
      const qf = R.camp.question;
      b.innerHTML = `<div class="etiquette">Ce soir, tu…</div><div class="rpg-acts">${Object.entries(R.camp.activites).map(([k, x]) => `<button class="${S.rpgCamp === k ? 'actif' : ''}" data-camp="${k}" title="${e(x.aide)}"><span>${x.nom.split(' ')[0]}</span><small>${e(x.nom.split(' ').slice(1).join(' '))}</small></button>`).join('')}</div>
        <div class="etiquette">🔥 ${e(qf.q)}</div><div class="votes">${qf.o.map((o, i) => `<button class="contour ${S.rpgVote === i ? 'actif' : ''}" data-vote="${i}">${e(o)}</button>`).join('')}</div>
        <p class="doux" style="font-size:12px;margin:0">Vote en secret : si vous répondez pareil, la confiance monte.</p>
        <button class="plein" id="nuit" ${S.rpgCamp && S.rpgVote != null ? '' : 'disabled'}>🌙 Passer la soirée</button>`;
      aide(S.rpgCamp ? R.camp.activites[S.rpgCamp].aide : 'Choisis ton activité et ta réponse');
      $$('[data-camp]').forEach(x => x.onclick = () => { S.rpgCamp = x.dataset.camp; barreActions(); });
      $$('[data-vote]').forEach(x => x.onclick = () => { S.rpgVote = +x.dataset.vote; barreActions(); });
      $('#nuit').onclick = () => essai(async () => { occupe = true; b.innerHTML = ''; const x = await api('rpg_camp', { activite: S.rpgCamp, vote: S.rpgVote }); S.rpgCamp = S.rpgVote = null;
        R = x; if (x.lignes) await jouerNuit(x.lignes); occupe = false; placer(); hud(); barreActions(); });
      return;
    }
    if (!c) {
      if (R.suite) { b.innerHTML = ''; aide('La suite de l’histoire n’est pas encore écrite.'); return; }
      const pret = R.lieu === 'duel' ? dejaVu('avant' + a.chapitre) : dejaVu('avant' + a.chapitre);
      if (!pret) { b.innerHTML = ''; aide(''); return; }
      b.innerHTML = `<button class="plein" id="combat">⚔️ ${a.fin === 'defaite' ? 'Retenter' : R.lieu === 'duel' ? 'Commencer le duel' : 'Combattre'}</button>`; aide('');
      $('#combat').onclick = () => essai(async () => { R = await api('rpg_commencer'); S.rpgAction = S.rpgCible = null; placer(); hud(); barreActions(); });
      return;
    }
    if (R.choisi) { b.innerHTML = ''; aide(`⏳ Action choisie. On attend ${nomLui}…`); return; }
    if (c.pv[moi] <= 0) { b.innerHTML = '<button class="contour" id="passe">Passer (à terre)</button>'; aide('Tu es à terre…'); $('#passe').onclick = () => envoyer(moi === 'paladin' ? 'bouclier' : 'soigner', null); return; }
    const acts = R.actions[moi], act = S.rpgAction && acts[S.rpgAction];
    S.rpgBesoin = act?.cible || null;
    b.innerHTML = `<div class="rpg-acts">${Object.entries(acts).map(([k, x]) => `<button class="${S.rpgAction === k ? 'actif' : ''} ${k === 'lune' ? 'sort' : ''}" data-act="${k}" title="${e(x.aide)}"><span>${x.nom.split(' ')[0]}</span><small>${e(x.nom.split(' ').slice(1).join(' '))}</small></button>`).join('')}</div>
      ${act?.cible === 'objet' ? `<div class="ligne" style="gap:6px;flex-wrap:wrap">${act.objets.map(o => ['paladin', 'druide'].map(h => `<button class="contour ${S.rpgCible === o.id + ':' + h ? 'actif' : ''}" data-obj="${o.id}:${h}"><img src="${imageObjet(o.id, 2)}" alt="" style="width:20px;height:20px;image-rendering:pixelated;vertical-align:middle"> ${e(o.nom)} ×${o.n} → ${h === moi ? 'moi' : nomLui}</button>`).join('')).join('')}</div>` : ''}
      ${act?.cible === 'heros' ? `<div class="ligne" style="gap:6px"><button class="contour ${S.rpgCible === 'paladin' ? 'actif' : ''}" data-soin="paladin">🛡️ Paladin</button><button class="contour ${S.rpgCible === 'druide' ? 'actif' : ''}" data-soin="druide">🌿 Moi</button></div>` : ''}
      <button class="plein" id="lancer" ${act && (!act.cible || S.rpgCible != null) ? '' : 'disabled'}>🎲 Lancer les dés</button>`;
    aide(!act ? 'Choisis ton action' : act.cible === 'ennemi' && S.rpgCible == null ? '👆 Touche le brigand à viser' : act.cible === 'objet' && S.rpgCible == null ? 'Choisis l’objet et pour qui' : act.aide);
    $$('[data-act]').forEach(x => x.onclick = () => { S.rpgAction = x.dataset.act; S.rpgCible = null; J.cibleVisee = null; barreActions(); });
    $$('[data-soin]').forEach(x => x.onclick = () => { S.rpgCible = x.dataset.soin; barreActions(); });
    $$('[data-obj]').forEach(x => x.onclick = () => { S.rpgCible = x.dataset.obj; barreActions(); });
    $('#lancer').onclick = () => envoyer(S.rpgAction, S.rpgCible);
  }
  const envoyer = (action, cible) => essai(async () => { occupe = true; $('#barre').innerHTML = ''; const x = await api('rpg_agir', { action, cible }); S.rpgAction = S.rpgCible = null; J.cibleVisee = null;
    if (x.lignes) await jouerTour(x.lignes, x.a.tour, x); R = x; occupe = false; apres(); });
  const icone = q => q === 'paladin' ? '🛡️' : q === 'druide' ? '🌿' : '🗡️';
  function texteLigne(l, phase) {
    const qui = l.combo ? 'Vous deux' : nomDe(l.qui === 'ennemi' ? 'e0' : l.qui), vers = l.cible ? cibleTxt(l.cible) : '';
    if (l.t === 'info') return `${icone(l.qui)} <b>${qui}</b> ${e(l.txt)}`;
    if (l.t === 'soin') return `${icone(l.qui)} <b>${qui}</b> : ${l.objet === 'potion' ? '🧪 Potion' : l.objet === 'herbes' ? '🌿 Herbes' : '🌿 Soin'} → ${vers}${phase === 'apres' ? ` <span class="sn">+${l.gain ?? 0} PV</span>` : ' …'}`;
    const debut = `${l.combo ? '🤝' : icone(/^e/.test(l.qui) ? 'e' : l.qui)} <b>${qui}</b> : ${e(l.action)}${vers && !l.sort ? ` → ${vers}` : ''}`;
    if (phase !== 'apres') return debut + ' … 🎲';
    const calcul = l.sort ? '' : l.seuil ? ` <span class="calc">(${l.de}${l.total !== l.de ? ` + ${l.total - l.de} = ${l.total}` : ''} ${l.ok ? '≥' : '<'} ${l.seuil})</span>` : '';
    return `${debut} 🎲 ${l.de}${calcul} : ${l.sort ? '<b>endormi !</b>' : l.ok && l.dg ? `<b class="dg">${l.crit ? 'CRITIQUE ' : ''}−${l.dg} PV</b>` : l.ok ? '<b>réussi</b>' : '<b class="rate">raté</b>'}`;
  }
  function htmlBilan(lignes, S2) {
    const c = S2.a.combat, pv = k => c ? `${Math.max(0, c.pv[k])}/${S2.heros[k].pvMax}` : '—';
    const vivants = c ? c.ennemis.filter(x => x.pv > 0) : [];
    const prochain = c?.intentions ? vivants.map(x => `${e(x.nom)} → ${x.entrave ? 'entravé 🌱' : cibleTxt(c.intentions[x.id])}`).join(' · ') : '';
    return `<div class="etiquette">Bilan du tour</div><ul>${resumeTour(lignes).map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="bilan-pv">🛡️ ${moi === 'paladin' ? 'Toi' : nomLui} <b>${pv('paladin')}</b> · 🌿 ${moi === 'druide' ? 'Toi' : nomLui} <b>${pv('druide')}</b>${c && !c.duel ? ` · 🗡️ ${vivants.length}/${c.ennemis.length} debout` : ''}</div>
      ${prochain ? `<div class="doux" style="font-size:12px">Au prochain tour : ${prochain}</div>` : ''}`;
  }
  async function jouerTour(lignes, n, apresEtat) {
    aide('🎲 Le tour se joue… (touche la scène pour accélérer)'); $('#barre').innerHTML = ''; const f = $('#etat .faire'); if (f) f.innerHTML = '🎲 <b>Le tour se joue</b> : regarde chaque action sur la scène.';
    await jeu.rejouer(lignes, { texte: texteLigne });
    if (n) marquerTour(n);
    if (apresEtat) await new Promise(fin => { const b = $('#barre'); b.innerHTML = `<div class="bilan-tour">${htmlBilan(lignes, apresEtat)}<button class="plein" id="okBilan">Continuer</button></div>`; aide('');
      $('#okBilan').onclick = fin; b.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); });
  }
  async function apres() {
    placer(); hud(); barreActions();
    const a = R.a, k = 'apres' + (a.fini || []).slice(-1)[0];
    if (!a.combat && (a.fin === 'victoire' || a.fin === 'duel') && R.apres && !dejaVu(k)) {
      aide(''); $('#barre').innerHTML = '';
      const lignes = [...R.apres], avantCamp = [];
      if (a.fin === 'duel') { J.lieu = 'duel'; J.heros.paladin.dort = true; Object.assign(J.heros.paladin, { x: 200, vx: 200, y: 144 }); Object.assign(J.heros.druide, { x: 120, vx: 120, y: 146 }); }
      else { J.lieu = 'embuscade'; Object.assign(J.heros.paladin, { x: 172, vx: 172, y: 142 }); Object.assign(J.heros.druide, { x: 146, vx: 146, y: 148 }); }
      for (const l of lignes) { if (l[0] === 'recit') await jeu.fondu(() => { J.lieu = 'camp'; J.heros.paladin.dort = false; Object.assign(J.heros.paladin, { x: 100, vx: 100, y: 152, attache: true }); Object.assign(J.heros.druide, { x: 236, vx: 236, y: 154, dir: -1 }); }); await jeu.dialogue([l]); }
      marquer(k); placer(); barreActions();
    }
  }
  async function fouiller(id) {
    if (occupe || !R.fouille) return; if (!(R.fouille.restantes[moi] > 0)) return toast('Tu n’as plus de fouille');
    const l = R.fouille.lieux[id]; occupe = true; aide('');
    const x = await api('rpg_fouiller', { lieu: id }).catch(err => { toast(err.message); return null; }); if (!x) { occupe = false; return; }
    const r = x.resultat, [px, py] = l.pos;
    if (r.epreuve) await jeu.dialogue([['recit', r.epreuve]]);
    if (r.jet) { await jeu.jet(px, py - 6, r.jet.de); jeu.gain(px, py - 24, r.jet.total >= r.jet.seuil ? 'ok!' : r.jet.total + '', r.jet.ok ? '#8fe08a' : '#ff6a5a'); await jeu.pause(600); }
    if (r.ok && r.gain.or) jeu.gain(px, py - 20, '+' + r.gain.or); else if (r.ok && (r.gain.herbes || r.gain.potion)) jeu.gain(px, py - 20, '+' + (r.gain.herbes || r.gain.potion), '#8fe08a');
    await jeu.dialogue([['recit', `${r.nom} : ${r.txt}`]]);
    R = x; occupe = false; placer(); hud(); barreActions();
  }
  async function jouerNuit(lignes) {
    await jeu.fondu(() => { J.titre = 'La nuit passe…'; }); await jeu.pause(900); J.titre = null;
    const txt = resumeNuit(lignes).map(h => h.replace(/<[^>]+>/g, '')); await jeu.dialogue(txt.map(t => ['recit', t]));
  }
  async function avancer() {
    const a = R.a;
    if (a.combat || R.lieu !== 'embuscade' || dejaVu('avant' + a.chapitre) || occupe) return;
    occupe = true; aide(''); J.enMarche = true;
    J.heros.paladin.vx = 172; J.heros.druide.vx = 146; J.heros.paladin.dir = J.heros.druide.dir = 1;
    await jeu.pause(4600);
    await jeu.dialogue(R.chapitre.avant.slice(0, 4));
    J.cachesVisibles = true; J.ennemis.forEach(x => x.visible = true); await jeu.pause(500);
    await jeu.dialogue(R.chapitre.avant.slice(4)); J.heros.druide.liee = false;
    marquer('avant' + a.chapitre); J.enMarche = false; occupe = false; placer(); barreActions();
  }
  // panneaux : inventaire, carte, journal des dés
  $$('[data-pan]').forEach(b => b.onclick = () => { const p = $('#panneau'), q = b.dataset.pan; if (!p.hidden && p.dataset.q === q) { p.hidden = true; return; } p.dataset.q = q; p.hidden = false;
    const a = R.a, noms = { [moi]: 'Toi', [lui]: nomLui };
    p.innerHTML = q === 'histoire' ? `<b>📖 L’histoire jusqu’ici</b>${(R.histoire || []).map(h => `<div class="histoire-ch"><div class="etiquette">${e(h.titre)}${h.actuel ? ' · en cours' : ''}</div>${h.fait ? `<p>${e(h.resume)}</p>` : h.recit.map(x => `<p>${e(x)}</p>`).join('')}</div>`).join('')}${R.suite ? '<p class="doux">À suivre…</p>' : ''}<button class="leger" id="revoirIntro">▶ Revoir l’introduction</button>`
      : q === 'sac' ? `<div class="ligne entre"><b>🎒 Inventaires</b><span>🪙 ${a.or || 0}</span></div>${['paladin', 'druide'].map(k => `<div><b>${k === 'paladin' ? '🛡️' : '🌿'} ${noms[k]}</b><div class="sac">${Object.entries(a.inv[k] || {}).filter(([, n]) => n > 0).map(([o, n]) => `<div class="case-sac"><img src="${imageObjet(o, 4)}" alt=""><span>${e(R.nomsObjets[o] || o)}</span>${n > 1 ? `<i>×${n}</i>` : ''}</div>`).join('')}</div></div>`).join('')}${R.recharge?.lune > 0 ? `<p class="doux">🌙 Sommeil de la lune : se recharge encore ${R.recharge.lune} chapitre${R.recharge.lune > 1 ? 's' : ''}.</p>` : ''}`
      : q === 'carte' ? `<b>🗺️ La route du donjon</b><canvas id="carteC" width="320" height="180"></canvas>`
      : `<b>📜 Journal des dés</b>${[...(a.log || [])].filter(x => x.t === 'tour').reverse().slice(0, 8).map(t => `<div class="etiquette" style="margin-top:8px">Tour ${t.n}</div><ul class="des-rpg">${t.lignes.map(l => ligneRpg(l, { [moi]: 'Toi', [lui]: nomLui })).join('')}</ul>`).join('') || '<p class="doux">Pas encore de combat.</p>'}`;
    if (q === 'carte') dessinerScene($('#carteC'), { lieu: 'carte', etape: a.chapitre });
    p.insertAdjacentHTML('beforeend', '<button class="leger" id="fermerPan">Fermer</button>');
    $('#revoirIntro')?.addEventListener('click', async () => { p.hidden = true; occupe = true; await intro(); occupe = false; placer(); barreActions(); }); $('#fermerPan').onclick = () => { p.hidden = true; };
  });
  async function intro() {
    const ch = (R.histoire || [])[0]; if (!ch) return;
    J.lieu = 'route'; J.defile = true; J.ennemis = []; J.montrerPv = false; J.titre = 'La Chronique';
    Object.assign(J.heros.paladin, { x: 176, vx: 176, y: 146, dir: 1 }); Object.assign(J.heros.druide, { x: 148, vx: 148, y: 150, dir: 1, liee: true });
    await jeu.pause(1800); J.titre = null;
    await jeu.dialogue(ch.recit.slice(0, -1).map(x => ['recit', x]));
    await jeu.pause(1200); await jeu.fondu(() => { marquer('intro'); placer(); });
  }
  placer(); hud(); barreActions();
  if (!dejaVu('intro') && !R.a.combat && !R.a.tour && R.a.chapitre === 0) { occupe = true; await intro(); occupe = false; }
  if (!R.a.combat && R.lieu === 'embuscade' && R.chapitre && !dejaVu('avant' + R.a.chapitre)) avancer();
  const dernierT = [...(R.a.log || [])].reverse().find(x => x.t === 'tour');
  if (dernierT && dernierT.n > tourVu() && (R.a.combat || R.a.fin) && dejaVu('intro')) {
    occupe = true; aide(''); $('#barre').innerHTML = '';
    if (R.a.combat) { const avantTour = dernierT.lignes; J.montrerPv = true;
      // on remet les PV d'avant le tour pour voir les dégâts arriver
      for (const l of avantTour) { if (l.dg && l.cible) { const c = String(l.cible).startsWith('e') ? J.ennemis[+String(l.cible).slice(1)] : J.heros[l.cible]; if (c) c.pv = Math.min(c.pvMax, c.pv + l.dg); } if (l.gain && l.cible) { const h = J.heros[l.cible]; if (h) h.pv = Math.max(0, h.pv - l.gain); } }
      for (const l of avantTour) if (l.dg && String(l.cible).startsWith('e')) { const c = J.ennemis[+String(l.cible).slice(1)]; if (c) c.vaincu = false; } }
    await jeu.dialogue([['recit', `Pendant ton absence, ${nomLui} a joué : voici le tour ${dernierT.n}.`]]);
    if (R.a.combat) await jouerTour(dernierT.lignes, dernierT.n, R); else marquerTour(dernierT.n);
    occupe = false; placer(); hud(); barreActions();
  } else if (dernierT) marquerTour(Math.max(tourVu(), dernierT.n));
  // dialogue d'ouverture du duel (pas de marche)
  if (!R.a.combat && R.lieu === 'duel' && R.chapitre && !dejaVu('avant' + R.a.chapitre)) { occupe = true; await jeu.pause(500); await jeu.dialogue(R.chapitre.avant); marquer('avant' + R.a.chapitre); occupe = false; barreActions(); }
  else apres();
  // l'autre joue : on vérifie toutes les 5 s et on rejoue son tour
  clearInterval(S.rpgSonde);
  S.rpgSonde = setInterval(async () => {
    if (S.tab !== 'jeux' || S.sous !== 'rpg' || !document.body.contains($('#jeu'))) return clearInterval(S.rpgSonde);
    if (occupe || document.hidden) return;
    const n = await api('rpg').catch(() => null); if (!n) return;
    const avant = R.a.tour || 0, combatAvant = !!R.a.combat;
    if ((n.a.tour || 0) > avant) { occupe = true; const t = [...n.a.log].reverse().find(x => x.t === 'tour'); if (t) await jouerTour(t.lignes, t.n, n); R = n; occupe = false; apres(); }
    else if (!!n.a.combat !== combatAvant || n.choisi !== R.choisi) { R = n; placer(); hud(); barreActions(); }
  }, 5000);
}

// Duo d'espions (coopératif, façon Codenames Duo)
const duoTexte = d => !d ? 'Coopératif : trouvez les 15 agents à deux' : d.etat !== 'jeu' ? (d.etat === 'gagne' ? 'Mission réussie ! Nouvelle partie ?' : 'Mission échouée. Nouvelle partie ?')
  : d.a_moi ? (d.donneur_moi ? 'À toi de donner un indice' : 'À toi de deviner') : 'On attend l’autre…';
function blocDuoParties(d, nomLui, nomMoi) {
  return d.passees?.length ? `<details class="carte pile nos-parties"><summary class="etiquette">🕵️ Duo · ${d.bilan.gagnees} 🎉 ${d.bilan.perdues} 💀</summary>
      ${d.passees.map(x => `<details class="partie-duo"><summary><span>${x.etat === 'gagne' ? '🎉 Gagnée' : x.etat === 'abandon' ? '🏳️ Abandonnée' : (() => { const n = x.histo.find(h => h.c === 'N'); return n ? `💀 Perdue : ${n.par_moi ? e(nomMoi) : nomLui} a touché ${e(n.mot)}` : n === undefined && x.histo.length ? '💀 Perdue : plus d’indices' : '💀 Perdue'; })()} · ${x.agents}/15 agents · ${x.indices} indice${x.indices > 1 ? 's' : ''}</span><span class="doux">${e(new Date(x.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</span></summary>
        ${x.histo.length ? histoDuo(x.histo, nomLui) : '<p class="doux">Pas d’historique détaillé pour cette partie.</p>'}</details>`).join('')}</details>` : '';
}
function histoDuo(histo, nomLui) {
  return `<ol class="histo-duo">${histo.slice().reverse().map(h => {
    const qui = h.par_moi ? 'Toi' : nomLui, quand = new Date(h.a).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    const txt = h.t === 'indice' ? `💬 ${qui} : indice <b>« ${e(h.mot)} » ${h.nombre}</b>`
      : h.t === 'stop' ? `✋ ${qui} arrête le tour`
      : `${h.c === 'V' ? '🟢' : h.c === 'N' ? '💀' : '⚪'} ${qui} touche <b>${e(h.mot)}</b> : ${h.c === 'V' ? 'agent !' : h.c === 'N' ? 'assassin…' : 'passant, fin du tour'}`;
    return `<li class="${h.t === 'indice' ? 'h-ind' : ''}"><span>${txt}</span><span class="doux">${e(quand)}</span></li>`; }).join('')}</ol>`;
}
async function vueDuo() {
  const d = await essai(() => api('duo')); if (S.tab !== 'jeux' || S.sous !== 'duo') return;
  const a = await essai(chargerAccueil), nomLui = e(a?.lui?.nom || 'ta moitié');
  const regles = `<details class="carte"><summary><b>Comment on joue ?</b></summary><div class="pile" style="margin-top:8px">
    <p>Vous êtes une équipe. Chacun voit sa propre clé : <b class="k-v">9 agents verts</b>, <b class="k-n">3 assassins noirs</b>, le reste en gris. Vos clés sont différentes !</p>
    <p>À tour de rôle, l’un donne <b>un mot et un nombre</b> pour faire deviner ses agents verts. L’autre touche les cartes : vert = bravo, on continue ; gris = fin du tour ; noir = mission perdue.</p>
    <p>Trouvez les <b>15 agents</b> en <b>9 indices</b> maximum.</p></div></details>`;
  if (!d) {
    app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<h1>Duo d’espions</h1>${regles}<button class="plein" id="nouv">🕵️ Lancer une partie</button></div>`;
    $('#nouv').onclick = () => essai(async () => { await api('duo_nouvelle'); vueDuo(); }); return;
  }
  const fini = d.etat !== 'jeu', devine = !fini && !d.donneur_moi && d.indice, donne = !fini && d.donneur_moi && !d.indice;
  const info = i => { const r = d.revel.filter(x => x.i === i); return { vert: r.some(x => x.c === 'V'), noir: r.some(x => x.c === 'N'), grisMoi: r.some(x => x.c === 'G' && x.par_moi), grisLui: r.some(x => x.c === 'G' && !x.par_moi) }; };
  const cartes = d.mots.map((m, i) => { const f = info(i), k = d.ma_cle[i], l = d.sa_cle?.[i];
    const jouable = devine && !f.vert && !f.noir && !f.grisMoi;
    return `<button class="duo-c ${f.vert ? 'r-v' : f.noir ? 'r-n' : ''} cle-${k}${l ? ' sa-' + l : ''}" data-i="${i}" ${jouable ? '' : 'disabled'}>
      <span class="dm">${e(m)}</span>${k === 'N' && !f.noir ? '<i class="crane">☠</i>' : ''}${f.grisMoi ? '<i class="jeton moi" title="Gris pour sa clé">·</i>' : ''}${f.grisLui ? '<i class="jeton lui" title="Gris pour ta clé">·</i>' : ''}</button>`; }).join('');
  const bandeau = fini ? `<div class="carte ${d.etat === 'gagne' ? 'rose' : ''}"><h3>${d.etat === 'gagne' ? '🎉 Mission réussie !' : '💀 Mission échouée'}</h3><p class="doux">${d.trouves}/${d.total} agents trouvés. Les deux clés sont révélées (contour = la sienne).</p></div>`
    : donne ? `<form id="find" class="carte pile"><div class="etiquette">À toi de donner un indice</div>
        <p class="doux">Fais deviner tes cartes au contour <b class="k-v">vert</b> (${d.mes_verts_restants} restantes), évite les <b class="k-n">noires</b>.</p>
        <div class="ligne" style="gap:8px"><input name="mot" required maxlength="40" placeholder="Un seul mot" autocomplete="off" style="flex:1"><input name="nombre" type="number" min="0" max="9" value="2" style="width:70px" inputmode="numeric"></div>
        <button class="plein">Envoyer l’indice</button></form>`
    : devine ? `<div class="carte indice-duo"><div class="etiquette">Indice de ${nomLui}</div><h2>${e(d.indice)} <span class="or">${d.nombre}</span></h2><p class="doux">Touche les cartes qui vont avec. Gris = fin du tour.</p><button class="contour plein" id="passer">J’arrête mon tour</button></div>`
    : `<div class="carte"><p class="doux">${d.indice ? `Ton indice « ${e(d.indice)} ${d.nombre} » est envoyé. ${nomLui} devine…` : `${nomLui} prépare un indice…`}</p></div>`;
  app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<div class="ligne entre"><h1>Duo d’espions</h1></div>
    <div class="ligne entre doux"><span>🕵️ Agents ${d.trouves}/${d.total}</span><span>⏳ Indices restants : ${d.tours}</span></div>
    ${bandeau}<div class="duo-grille">${cartes}</div>
    <p class="doux" style="font-size:12px">Contour vert = agent sur ta clé, ☠ = assassin. Carte pleine verte = agent trouvé. Point gris = carte grise déjà touchée.</p>
    ${d.histo?.length ? `<section class="carte pile"><div class="etiquette">Historique de la partie</div>${histoDuo(d.histo, nomLui)}</section>` : ''}
    <p class="doux" style="font-size:12px">Vos parties passées (et qui a touché l’assassin) sont dans l’onglet Journal.</p>
    ${regles}<button class="leger" id="nouv">${fini ? '🕵️ Nouvelle partie' : 'Abandonner et recommencer'}</button></div>`;
  $('#find')?.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target; essai(async () => { await api('duo_indice', { mot: f.mot.value, nombre: f.nombre.value }); toast('Indice envoyé 🕵️'); vueDuo(); }); });
  $('#passer')?.addEventListener('click', () => essai(async () => { await api('duo_deviner', { passer: true }); vueDuo(); }));
  $$('.duo-c:not([disabled])').forEach(b => b.onclick = () => essai(async () => { const r = await api('duo_deviner', { i: b.dataset.i });
    toast(r.res === 'V' ? 'Agent trouvé ! 🟢' : r.res === 'G' ? 'Simple passant… fin du tour' : 'Un assassin ! 💀'); vueDuo(); }));
  $('#nouv').onclick = ev => { if (!fini && !ev.target.dataset.ok) { ev.target.dataset.ok = 1; ev.target.textContent = 'Sûr ? Appuie encore'; return; } essai(async () => { await api('duo_nouvelle'); vueDuo(); }); };
}

// Wordle
const CLAVIER = ['AZERTYUIOP', 'QSDFGHJKLM', '⏎WXCVBN⌫'];
async function vueWordle() {
  let w = await essai(() => api('wordle')); if (!w || S.tab !== 'jeux') return;
  let saisie = '', anime = -1, premiere = true;
  function dessiner() {
    const etat = {};
    for (const x of w.essais) x.mot.split('').forEach((l, i) => { etat[l] = Math.max(etat[l] ?? -1, x.c[i]); });
    const rangees = [];
    for (let r = 0; r < 6; r++) {
      const x = w.essais[r], txt = x ? x.mot : (r === w.essais.length && !w.fini ? saisie : '');
      rangees.push(`<div class="rangee">${[0, 1, 2, 3, 4].map(i => `<div class="case ${x ? 'c' + x.c[i] + (r === anime ? ' revele' : '') : txt[i] ? 'pleine' : ''}" ${r === anime ? `style="animation-delay:${i * 90}ms"` : ''}>${e(txt[i] || '')}</div>`).join('')}</div>`);
    }
    const l = w.lui;
    app.innerHTML = `<div class="${premiere ? 'apparait' : ''}">${retour('jeux', 'Jeux')}
      <div class="ligne entre"><h2>Le mot du jour</h2><span class="doux">${e(dateFr(w.jour))}</span></div>
      <div class="grille">${rangees.join('')}</div>
      ${w.fini ? `<div class="carte pile" style="text-align:center"><h3>${w.gagne ? `Bravo ! ${w.essais.length}/6 🎉` : 'Raté pour aujourd’hui'}</h3>
        <p>Le mot était <b>${e(w.mot)}</b></p>
        ${l ? (l.fini ? `<p class="doux">${e(S.acc?.lui?.nom || 'Ta moitié')} : ${l.gagne ? l.nb + '/6' : 'raté'}</p>
          <div class="mini-grille">${l.grille.map(g => `<div class="rangee">${g.map(c => `<i class="c${c}"></i>`).join('')}</div>`).join('')}</div>`
          : `<p class="doux">${e(S.acc?.lui?.nom || 'Ta moitié')} n’a pas encore fini (${l.nb} essai${l.nb > 1 ? 's' : ''})</p>`) : ''}</div>`
      : `<div class="clavier">${CLAVIER.map(r => `<div class="r">${[...r].map(k => `<button class="${k === '⏎' || k === '⌫' ? 'large' : ''} ${etat[k] !== undefined ? 'c' + etat[k] : ''}" data-k="${k}">${k === '⏎' ? 'Entrer' : k}</button>`).join('')}</div>`).join('')}</div>`}
    </div>`;
    anime = -1; premiere = false;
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
      if (w.fini) { S.acc && (S.acc.jeux.wordle_fini = true); majPastilles(); toast(w.gagne ? 'Trouvé ! 🎉' : 'Dommage…'); }
    } else if (saisie.length < 5) saisie += k;
    else return;
    if (k !== '⏎') {   // une lettre : on ne touche qu'aux cases de la rangée en cours
      const cases = $$('.grille .rangee')[w.essais.length]?.children;
      if (cases) { [...cases].forEach((c, i) => { c.textContent = saisie[i] || ''; c.classList.toggle('pleine', !!saisie[i]); }); return; }
    }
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
// Lecture d'un extrait ; max = secondes d'écoute autorisées (blind test : 3 s, puis 6 s, puis 12 s)
let arret = null;
function jouer(src, bouton, max = 0) {
  const libelle = () => bouton.dataset.libelle || '▶';
  if (audio && audio.dataset.src === src && !audio.paused) { audio.pause(); bouton.textContent = libelle(); return; }
  audio?.pause(); clearTimeout(arret); $$('.lecteur, [data-ecoute]').forEach(b => b.textContent = b.dataset.libelle || '▶');
  audio = new Audio(src); audio.dataset.src = src;
  bouton.textContent = '⏸'; audio.play().catch(() => toast('Lecture impossible'));
  if (max) audio.addEventListener('playing', () => { clearTimeout(arret); arret = setTimeout(() => { audio.pause(); bouton.textContent = libelle(); }, max * 1000); }, { once: true });
  audio.onended = () => { bouton.textContent = libelle(); };
}
const DUREES = [1, 3, 8];   // secondes d'écoute selon le nombre d'essais déjà faits
const enSec = n => `${DUREES[Math.min(n, 3) - 1] || 8} s`;   // durée entendue quand on a trouvé au n-ième essai
async function vueBlind(creation = false) {
  const lui = S.acc?.lui;
  if (creation) {
    let choisi = null, ecoute = null;   // ecoute = version sans paroles choisie (sinon on fait écouter l'original)
    const SANS_PAROLES = /instrumental|karaok|backing track|piano|acoustic version|cover instrumental|8.?bit|lofi|lo-fi|orchestral|symphon/i;
    async function chercherInstru() {
      const zone = $('#instru'); zone.hidden = false; zone.innerHTML = '<p class="doux">Recherche de versions sans paroles…</p>';
      const base = choisi.titre.replace(/\(.*?\)|\[.*?\]| - .*$/g, '').trim();
      const lots = await Promise.all([`${base} ${choisi.artiste} instrumental`, `${base} karaoke`, `${base} instrumental`].map(q => get('deezer/search?q=' + encodeURIComponent(q)).catch(() => [])));
      const vus = new Set(), r = lots.flat().filter(x => x.id !== choisi.id && SANS_PAROLES.test(x.titre + ' ' + x.artiste) && !vus.has(x.id) && vus.add(x.id)).slice(0, 6);
      zone.innerHTML = `<div class="etiquette">Version sans paroles</div>${r.length ? `<p class="doux">Écoute pour vérifier que c’est bien le même morceau, puis choisis-la. Le titre à deviner reste « ${e(choisi.titre)} ».</p>
        ${r.map((x, i) => `<div class="resultat-deezer" data-k="${i}"><img src="${e(x.pochette)}" alt=""><div class="corps" style="flex:1;min-width:0"><div class="titre" style="font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(x.titre)}</div><div class="doux">${e(x.artiste)}</div></div>
          <button class="contour" data-ecoute-i="${i}">▶</button><button data-instru="${i}">Prendre</button></div>`).join('')}
        <button class="leger" data-instru="-1">Garder la version originale (avec paroles)</button>` : '<p class="doux">Pas de version sans paroles trouvée : ce sera la version originale.</p>'}`;
      $$('[data-ecoute-i]', zone).forEach(b => b.onclick = () => jouer(r[b.dataset.ecouteI].preview, b));
      $$('[data-instru]', zone).forEach(b => b.onclick = () => { ecoute = +b.dataset.instru >= 0 ? r[b.dataset.instru] : null; $$('[data-k]', zone).forEach(x => x.classList.toggle('choisi', ecoute && +x.dataset.k === +b.dataset.instru)); toast(ecoute ? 'Version sans paroles choisie 🎹' : 'Version originale'); $('#fb').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      if (!r.length) $('#fb').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}<h2>Choisis un morceau</h2>
      <p class="doux">${e(lui?.nom || 'Ta moitié')} aura 3 essais : il ou elle n’entendra qu’1 seconde, puis 3, puis 8 après chaque erreur. Choisis une version sans paroles si tu peux, c’est bien plus dur !</p>
      <form id="fs" class="ligne"><input name="q" placeholder="Titre, artiste…" required><button>🔎</button></form>
      <div id="res" class="pile"></div>
      <div id="instru" class="carte pile" hidden></div>
      <form id="fb" class="carte pile" hidden><div><label>Un indice ? (facultatif)</label><input name="indice" maxlength="120" placeholder="La chanson de notre premier été"></div><button class="plein">Envoyer le blind test 🎧</button></form></div>`;
    brancherRetour();
    $('#fs').onsubmit = ev => {
      ev.preventDefault();
      essai(async () => {
        const r = await get('deezer/search?q=' + encodeURIComponent(ev.target.q.value));
        $('#res').innerHTML = r.length ? r.map((x, i) => `<div class="resultat-deezer" data-i="${i}"><img src="${e(x.pochette)}" alt=""><div class="corps" style="flex:1;min-width:0"><div class="titre" style="font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${e(x.titre)}</div><div class="doux">${e(x.artiste)}</div></div>
          <button class="contour" data-ecoute="${i}">▶</button><button data-choisir="${i}">Choisir</button></div>`).join('') : '<p class="doux">Rien trouvé.</p>';
        $$('[data-ecoute]').forEach(b => b.onclick = () => jouer(r[b.dataset.ecoute].preview, b));
        $$('[data-choisir]').forEach(b => b.onclick = () => { choisi = r[b.dataset.choisir]; ecoute = null; $$('.resultat-deezer').forEach(x => x.classList.toggle('choisi', x === b.parentElement)); $('#fb').hidden = false; chercherInstru(); });
      });
    };
    $('#fb').onsubmit = ev => {
      ev.preventDefault(); if (!choisi) return;
      essai(async () => { await api('blind_creer', { deezer_id: (ecoute || choisi).id, titre: choisi.titre, artiste: choisi.artiste, pochette: choisi.pochette, indice: ev.target.indice.value, instru: !!ecoute }); audio?.pause(); toast('Blind test envoyé 🎧'); vueBlind(); });
    };
    return;
  }
  const liste = await essai(() => api('blind_liste')); if (!liste || S.tab !== 'jeux') return;
  const ajoute = b => `Ajouté le ${new Date(b.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const MAX = 5, tout = k => S.blindTout?.[k], coupe = (k, l) => tout(k) ? l : l.slice(0, MAX);
  const plus = (k, l) => l.length > MAX ? `<button class="leger" data-plus="${k}">${tout(k) ? 'Masquer les anciens' : `Voir les ${l.length - MAX} plus anciens`}</button>` : '';
  const aFaire = liste.filter(b => !b.de_moi && !b.fini), faits = liste.filter(b => !b.de_moi && b.fini), miens = liste.filter(b => b.de_moi);
  app.innerHTML = `<div class="pile apparait">${retour('jeux', 'Jeux')}
    <div class="ligne entre"><h2>Blind test</h2><button id="nouv">+ Morceau</button></div>
    ${aFaire.length ? aFaire.map(b => `<div class="carte pile" data-id="${b.id}"><div class="ligne"><button class="lecteur" data-max="${DUREES[b.essais.length] || 8}" data-libelle="▶ ${DUREES[b.essais.length] || 8} s" data-src="${e(urlAvecJeton('deezer/ecoute/' + b.id))}">▶ ${DUREES[b.essais.length] || 8} s</button>
      <div><b>Quel est ce morceau ?</b><div class="doux">${ajoute(b)}</div>${b.instru ? '<div class="doux">🎹 Version sans paroles</div>' : ''}${b.indice ? `<div class="doux">Indice : ${e(b.indice)}</div>` : ''}<div class="doux">${3 - b.essais.length} essai${3 - b.essais.length > 1 ? 's' : ''} restant${3 - b.essais.length > 1 ? 's' : ''}${b.essais.length ? ' · déjà tenté : ' + b.essais.map(e).join(', ') : ''}</div></div></div>
      <form class="ligne"><input name="essai" placeholder="Le titre…" required autocomplete="off"><button>OK</button></form></div>`).join('')
      : `<div class="vide"><div class="ic">🎧</div>Aucun morceau à deviner. Envoie-en un !</div>`}
    ${miens.length ? `<div class="etiquette">Tes morceaux</div>${coupe('miens', miens).map(b => `<div class="item"><img class="pochette" src="${e(b.pochette)}" alt=""><div class="corps"><div class="titre">${e(b.titre)}</div><div class="doux">${e(b.artiste)} · ${ajoute(b)}</div></div>
      <div>${b.fini ? (b.trouve ? `✅ en ${enSec(b.essais.length)}` : '❌') : b.essais.length ? `${b.essais.length}/3…` : '⏳'}</div></div>`).join('')}${plus('miens', miens)}` : ''}
    ${faits.length ? `<div class="etiquette">Déjà joués</div>${coupe('faits', faits).map(b => `<div class="item"><img class="pochette" src="${e(b.pochette)}" alt=""><div class="corps"><div class="titre">${e(b.titre)}</div><div class="doux">${e(b.artiste)} · ${ajoute(b)}</div></div><div>${b.trouve ? `✅ en ${enSec(b.essais.length)}` : '❌'}</div></div>`).join('')}${plus('faits', faits)}` : ''}
  </div>`;
  brancherRetour();
  $('#nouv').onclick = () => vueBlind(true);
  $$('[data-plus]').forEach(b => b.onclick = () => { S.blindTout = { ...S.blindTout, [b.dataset.plus]: !tout(b.dataset.plus) }; vueBlind(); });
  $$('.lecteur').forEach(b => b.onclick = () => jouer(b.dataset.src, b, +b.dataset.max));
  $$('[data-id] form').forEach(f => f.onsubmit = ev => {
    ev.preventDefault(); const id = f.closest('[data-id]').dataset.id;
    essai(async () => {
      const r = await api('blind_deviner', { id, essai: f.essai.value });
      if (r.fini) { audio?.pause(); toast(r.trouve ? `Trouvé en ${enSec(3 - r.restants)} ! ${r.titre} 🎉` : `C’était « ${r.titre} »`); vueBlind(); }
      else { audio?.pause(); toast(`Non… encore ${r.restants} essai${r.restants > 1 ? 's' : ''} : tu entendras ${DUREES[3 - r.restants] || 8} s`); vueBlind(); }
    });
  });
}

// ---------------------------------------------------------------- À voir ensemble
const GENRES = { film: '🎬 Film', serie: '📺 Série', anime: '🍥 Animé', jeu: '🎮 Jeu vidéo', livre: '📚 Livre', resto: '🍽️ Restaurant', activite: '🎢 Activité', voyage: '🧳 Voyage', autre: '✨ Autre' };
const etoiles = n => n == null ? '' : '★'.repeat(n) + '☆'.repeat(5 - n);
async function vueAvoir(ajout = false) {
  const lui = S.acc?.lui, nomLui = e(lui?.nom || 'ta moitié');
  if (ajout) {
    app.innerHTML = `<div class="pile apparait">${retour('avoir', 'À faire')}<h2>Ajouter à la liste</h2>
      <form id="fa" class="carte pile">
        <div><label>Quoi ?</label><input name="titre" maxlength="120" required placeholder="Arcane, Zelda, sushi chez Kodo, Disneyland…"></div>
        <div><label>C’est…</label><div class="choix-genre">${Object.entries(GENRES).map(([k, v], i) => `<label><input type="radio" name="genre" value="${k}" ${i ? '' : 'checked'}><span>${v}</span></label>`).join('')}</div></div>
        <div><label>Lien (facultatif)</label><input name="lien" type="url" inputmode="url" placeholder="https://… (bande-annonce, site du resto…)"></div>
        <button class="plein">Ajouter ✨</button></form></div>`;
    brancherRetour();
    $('#fa').onsubmit = ev => { ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); essai(async () => { await api('avoir_ajouter', f); toast('Ajouté à la liste ✨'); vueAvoir(); }); };
    return;
  }
  const liste = await essai(() => api('avoir_liste')); if (!liste || S.tab !== 'avoir') return;
  const filtre = S.filtreAvoir === 'a_refaire' ? 'vu' : S.filtreAvoir || 'a_voir', groupes = { a_voir: 'À faire', en_cours: 'En cours', vu: 'Fait' };
  const col = k => k === 'vu' ? ['vu', 'a_refaire'] : [k], n = k => liste.filter(x => col(k).includes(x.statut)).length;
  const sousFait = S.sousFait || 'tout', vus = liste.filter(x => col(filtre === 'a_refaire' ? 'vu' : filtre).includes(x.statut) && (filtre !== 'vu' || sousFait === 'tout' || x.statut === sousFait))
    .sort((p, q) => (q.statut === 'a_refaire') - (p.statut === 'a_refaire'));
  const carte = x => `<article class="carte avoir" data-id="${x.id}">
    <div class="ligne entre"><span class="badge-cat" style="margin:0">${GENRES[x.genre] || GENRES.autre}${x.statut === 'a_refaire' ? ' · 🔁 À refaire' : ''}</span><span class="doux">ajouté par ${x.de_moi ? 'toi' : nomLui}</span></div>
    <h3 style="margin-top:8px">${e(x.titre)}</h3>
    ${x.lien ? `<a class="doux" href="${e(x.lien)}" target="_blank" rel="noopener">↗ ${e(x.lien.replace(/^https:\/\/(www\.)?/, '').slice(0, 40))}</a>` : ''}
    ${x.statut === 'vu' || x.statut === 'a_refaire' || x.ma_note != null || x.sa_note != null ? `<div class="notes">
      <div><span class="doux">Toi</span><span class="etoiles">${x.ma_note != null ? etoiles(x.ma_note) : '–'}</span>${x.mon_avis ? `<p>${e(x.mon_avis)}</p>` : ''}</div>
      <div><span class="doux">${nomLui}</span><span class="etoiles">${x.sa_note === '🔒' ? '🔒 note à ton tour' : x.sa_note != null ? etoiles(x.sa_note) : '–'}</span>${x.son_avis ? `<p>${e(x.son_avis)}</p>` : ''}</div>
      ${x.ma_note != null && typeof x.sa_note === 'number' ? `<div class="accord">${x.ma_note === x.sa_note ? '💞 Même note !' : Math.abs(x.ma_note - x.sa_note) >= 3 ? '⚔️ Gros désaccord' : ''}</div>` : ''}</div>` : ''}
    <div class="ligne actions-avoir">
      <button data-noter>${x.ma_note != null ? '✏️ Ma note' : '⭐ Noter'}</button>
      ${x.de_moi ? '<button class="leger" data-suppr>Retirer</button>' : ''}</div>
    ${x.statut === 'vu' || x.statut === 'a_refaire' ? `<button class="refaire ${x.statut === 'a_refaire' ? 'oui' : ''}" data-statut="${x.statut === 'a_refaire' ? 'vu' : 'a_refaire'}">${x.statut === 'a_refaire' ? '🔁 À refaire ✓' : '🔁 À refaire ?'}</button>` : ''}
    <div class="deplacer"><span class="doux">Déplacer vers</span>${[['a_voir', '📌 À faire'], ['en_cours', '▶ En cours'], ['vu', '✅ Fait']].filter(([k]) => k !== (x.statut === 'a_refaire' ? 'vu' : x.statut)).map(([k, t]) => `<button class="contour" data-statut="${k}">${t}</button>`).join('')}</div>
    <form class="pile form-note" hidden><div class="etoiles-choix">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-n="${i}">★</button>`).join('')}</div>
      <input name="avis" maxlength="300" placeholder="Ton avis en une phrase (facultatif)" value="${e(x.mon_avis || '')}"><button class="plein">Enregistrer ma note</button></form>
  </article>`;
  app.innerHTML = `<div class="pile apparait"><div class="ligne entre"><h1>À faire ensemble</h1><button id="nouv">+ Ajouter</button></div>
    <div class="onglets-entree" style="grid-template-columns:repeat(3,1fr)">${Object.entries(groupes).map(([k, v]) => `<button data-f="${k}" class="${k === filtre ? 'actif' : ''}">${v} (${n(k)})</button>`).join('')}</div>
    ${filtre === 'vu' ? `<div class="sous-fait">${[['tout', 'Tout'], ['a_refaire', '🔁 À refaire'], ['vu', '✅ Fait une fois']].map(([k, t]) => `<button class="${k === sousFait ? 'actif' : ''}" data-sf="${k}">${t} (${k === 'tout' ? n('vu') : liste.filter(x => x.statut === k).length})</button>`).join('')}</div>` : ''}
    ${vus.length ? vus.map(carte).join('') : `<div class="vide"><div class="ic">✨</div>${filtre === 'vu' ? 'Rien de fait pour l’instant. Notez ce que vous finissez !' : 'Ajoutez des films, séries, jeux vidéo, restos, sorties (parc d’attractions, concert…) ou voyages à faire ensemble.'}</div>`}
  </div>`;
  $('#nouv').onclick = () => vueAvoir(true);
  $$('[data-f]').forEach(b => b.onclick = () => { S.filtreAvoir = b.dataset.f; vueAvoir(); });
  $$('[data-sf]').forEach(b => b.onclick = () => { S.sousFait = b.dataset.sf; vueAvoir(); });
  $$('.avoir').forEach(c => {
    const id = c.dataset.id, x = liste.find(i => i.id === id), form = $('.form-note', c); let note = x.ma_note || 0;
    const peindre = () => $$('[data-n]', c).forEach(b => b.classList.toggle('on', +b.dataset.n <= note));
    peindre();
    $$('[data-statut]', c).forEach(b => b.addEventListener('click', () => essai(async () => { const st = b.dataset.statut; await api('avoir_statut', { id, statut: st }); toast(st === 'en_cours' ? 'C’est parti !' : st === 'a_refaire' ? 'À refaire 🔁' : 'C’est noté'); S.filtreAvoir = st === 'a_refaire' ? 'vu' : st; vueAvoir(); })));
    $('[data-noter]', c).onclick = () => { form.hidden = !form.hidden; };
    $$('[data-n]', c).forEach(b => b.onclick = () => { note = +b.dataset.n; peindre(); });
    form.onsubmit = ev => { ev.preventDefault(); if (!note) return toast('Choisis une note'); essai(async () => { await api('avoir_noter', { id, note, avis: form.avis.value }); toast('Noté ⭐'); vueAvoir(); }); };
    $('[data-suppr]', c)?.addEventListener('click', ev => { if (!ev.target.dataset.ok) { ev.target.dataset.ok = 1; ev.target.textContent = 'Sûr ?'; return; } essai(async () => { await api('avoir_supprimer', { id }); vueAvoir(); }); });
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
  // Un jour = ses actions, chacune avec son heure (les plus récentes en haut ; les anciennes sans heure à la fin)
  const jour = d => {
    const l = [], q = d.question, w = d.wordle, z = d.quiz, h = d.humeurs, qui = x => x === 'moi' ? 'Tu as' : nomLui + ' a';
    const ajout = (heure, txt) => l.push({ heure: heure || '', txt });
    for (const x of ['moi', 'lui']) {
      if (q[x]) ajout(d.heures[x], `❓ ${qui(x)} répondu à la question du jour`);
      if (w[x]) ajout(w[x].h, `🟩 Mot du jour : ${x === 'moi' ? 'toi' : nomLui} <b>${essaisTxt(w[x])}</b>`);
      if (z[x]) ajout(z[x].h, `🧠 Quiz : ${x === 'moi' ? 'toi' : nomLui} <b>${z[x].justes}/${z[x].nb}</b>`);
    }
    for (const x of d.blind) ajout(x.h, `🎧 ${qui(x.qui)} ${x.trouve ? 'trouvé' : 'séché sur'} « ${e(x.titre)} » de ${e(x.artiste)}${x.trouve ? ` en ${enSec(x.nb)}` : ''}`);
    for (const x of d.mots) ajout(x.h, `💌 ${qui(x.qui)} laissé un petit mot`);
    for (const x of d.avoir) ajout(x.h, x.quoi === 'ajout' ? `🍿 ${qui(x.qui)} ajouté « ${e(x.titre)} » à la liste` : `⭐ ${qui(x.qui)} noté « ${e(x.titre)} »${x.note ? ' ' + etoiles(x.note) : ''}`);
    l.sort((a, b) => (b.heure || '00:00') < (a.heure || '00:00') ? -1 : (b.heure || '00:00') > (a.heure || '00:00') ? 1 : 0);
    return `<article class="carte jour-journal"><div class="ligne entre"><h3>${e(dateFr(d.jour, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h3>
      <span class="duo-hum">${h.moi ? e(h.moi) : ''}${h.lui ? e(h.lui) : ''}</span></div>
      <ul>${l.map(x => `<li><time>${x.heure ? x.heure.replace(':', ' h ') : ''}</time><span>${x.txt}</span></li>`).join('')}</ul></article>`;
  };
  app.innerHTML = `<div class="pile apparait"><h1>Journal</h1>
    <section class="carte rose"><div class="etiquette">Aperçu</div>
      <div class="compte" style="grid-template-columns:repeat(3,1fr)"><div><b>${b.serie}</b><span>jours de suite 🔥</span></div>
      <div><b>${b.meilleureSerie}</b><span>meilleure série</span></div><div><b>${b.joursEnsemble}</b><span>questions à deux</span></div></div>
      <p class="doux" style="text-align:center;margin-top:8px">${b.ensemble != null ? `${b.ensemble} jours ensemble · ` : ''}${b.avoir.vus} chose${b.avoir.vus > 1 ? 's' : ''} faite${b.avoir.vus > 1 ? 's' : ''} ensemble · ${P.moi.mots + P.lui.mots} petit${P.moi.mots + P.lui.mots > 1 ? 's' : ''} mot${P.moi.mots + P.lui.mots > 1 ? 's' : ''}</p></section>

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
      ${ligne('Petits mots', p => p.mots)}
      ${ligne('Note moyenne « À faire »', p => p.noteMoyenne != null ? String(p.noteMoyenne).replace('.', ',') + ' ★' : '–')}</div>
      ${b.avoir.notes_deux ? `<p class="doux">🍿 ${b.avoir.notes_deux} titre${b.avoir.notes_deux > 1 ? 's' : ''} notés par vous deux, dont ${b.avoir.accords} avec la même note 💞 · ${b.avoir.a_voir} encore à faire</p>` : ''}</section>
    <div class="etiquette">Nos historiques</div><div id="histos" class="pile"></div>

    <h2 style="margin-top:22px">Historique</h2>
    ${S.journal.length ? S.journal.map(jour).join('') : '<div class="vide"><div class="ic">📖</div>Rien encore : répondez à la question du jour ou jouez au mot du jour, et ça s’affichera ici.</div>'}
    ${S.suite ? '<button class="contour plein" id="plusAncien">Voir les 30 jours d’avant</button>' : ''}
  </div>`;
  $('#plusAncien')?.addEventListener('click', () => essai(async () => {
    const y = window.scrollY, j = await api('journal', { avant: S.suite });
    S.journal = [...S.journal, ...j.jours]; S.suite = j.suite; await vueJournal(true); window.scrollTo(0, y);
  }));
  historiquesJournal(a);
}

// ---------------------------------------------------------------- Calendrier : humeurs + nos moments
const jourTxt = (j, an = false) => dateFr(j, { weekday: 'long', day: 'numeric', month: 'long', ...(an ? { year: 'numeric' } : {}) });
const periode = ev => ev.debut === ev.fin ? jourTxt(ev.debut, true) : `du ${dateFr(ev.debut, { day: 'numeric', month: 'long' })} au ${dateFr(ev.fin, { day: 'numeric', month: 'long', year: 'numeric' })}`;
const dansJours = j => { const n = Math.round((Date.parse(j + 'T12:00:00') - Date.parse(jourLocal() + 'T12:00:00')) / 864e5); return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n > 1 ? `dans ${n} jours` : n === -1 ? 'hier' : `il y a ${-n} jours`; };
function carteMoment(ev, nomLui) {
  return `<article class="moment" data-ev="${ev.id}"><div class="ligne entre" style="align-items:flex-start"><div><h3>${e(ev.titre)}</h3>
    <p class="doux">${e(periode(ev))} · ${e(dansJours(ev.debut))}</p></div><button class="leger" data-modifier="${ev.id}" style="min-height:0;padding:4px 0">Modifier</button></div>
    ${ev.details ? `<p class="details">${nl(ev.details)}</p>` : ''}
    <p class="doux" style="font-size:12px">Ajouté par ${ev.de_moi ? 'toi' : nomLui}${ev.modifie ? ' · modifié' : ''}</p></article>`;
}
function formMoment(ev, jour) {
  const v = ev || { debut: jour, fin: jour, titre: '', details: '' }, passe = (v.fin || jour) < jourLocal();
  return `<form id="fmom" class="carte pile"><div class="etiquette">${ev ? 'Modifier ce moment' : 'Nouveau moment'}</div>
    <div><label>Titre</label><input name="titre" maxlength="100" required value="${e(v.titre)}" placeholder="Céline vient à Paris, Week-end à Lyon…"></div>
    <div class="ligne" style="gap:10px"><div style="flex:1"><label>Du</label><input type="date" name="debut" required value="${e(v.debut)}"></div><div style="flex:1"><label>Au</label><input type="date" name="fin" required value="${e(v.fin)}"></div></div>
    <div><label>${passe ? 'Ce qu’on a fait' : 'Ce qu’on va faire'}</label><textarea name="details" maxlength="3000" rows="5" placeholder="${passe ? 'Balade au bord du lac, crêpes, film le soir…' : 'Vendredi : resto japonais. Samedi : musée, ciné…'}">${e(v.details)}</textarea></div>
    <div class="ligne entre"><button class="plein" style="flex:1">Enregistrer</button></div>
    <div class="ligne entre"><button type="button" class="leger" id="annulerMom">Annuler</button>${ev ? '<button type="button" class="leger" id="supprMom">Supprimer</button>' : ''}</div></form>`;
}

// ---------------------------------------------------------------- Nous
async function vueNous() {
  const a = S.acc || await essai(chargerAccueil); if (!a) return;
  const mois = S.mois || a.jour.slice(0, 7);
  const [hum, hist, notifsHtml, evs, liste] = await Promise.all([essai(() => api('humeurs_mois', { mois })), null, blocNotifs(), essai(() => api('evenements', { mois })), essai(() => api('evenements'))]);
  if (S.tab !== 'nous') return;
  const [y, m] = mois.split('-').map(Number), premier = (new Date(y, m - 1, 1).getDay() + 6) % 7, nb = new Date(y, m, 0).getDate();
  const cases = [];
  for (let i = 0; i < premier; i++) cases.push('<div></div>');
  for (let d = 1; d <= nb; d++) {
    const j = `${mois}-${String(d).padStart(2, '0')}`, mm = (hum || []).find(h => h.jour === j && h.qui === 'moi'), ll = (hum || []).find(h => h.jour === j && h.qui === 'lui');
    const ev = (evs || []).filter(x => x.debut <= j && x.fin >= j), cls = ['j', ev.length ? 'evt' : '', ev.some(x => x.debut === j) ? 'evt-debut' : '', ev.some(x => x.fin === j) ? 'evt-fin' : '', j === a.jour ? 'auj' : '', j === S.jourChoisi ? 'choisi' : ''].join(' ');
    cases.push(`<button type="button" class="${cls}" data-j="${j}" title="${e(ev.map(x => x.titre).join(' · '))}"><span class="n">${d}</span><span class="e">${mm ? e(mm.emoji) : ''}${ll ? e(ll.emoji) : ''}</span></button>`);
  }
  const decal = n => { const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const retro = a.couple.retrouvailles ? new Date(a.couple.retrouvailles) : null;
  const retroLocal = retro ? new Date(retro - retro.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '';
  app.innerHTML = `<div class="pile apparait"><h1>Nous</h1>
    <section class="carte pile"><div class="etiquette">Notre calendrier</div>
      <div class="ligne entre"><button class="leger" id="mPrec">‹</button><h3>${e(new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h3><button class="leger" id="mSuiv">›</button></div>
      <div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<div class="t">${x}</div>`).join('')}${cases.join('')}</div>
      <p class="doux" style="font-size:12px">Touche un jour pour voir ou ajouter un moment. <span class="pastille-evt"></span> = un moment prévu ou vécu.</p>
      <div id="jourDetail"></div>
      <button class="contour plein" id="ajoutMom">📅 Ajouter un moment</button></section>

    <section class="carte pile"><div class="etiquette">À venir</div>
      ${liste?.aVenir?.length ? liste.aVenir.map(x => carteMoment(x, e(a.lui?.nom || 'ta moitié'))).join('') : '<p class="doux">Rien de prévu pour l’instant. Ajoute votre prochain moment ensemble !</p>'}</section>
    ${liste?.passes?.length ? `<section class="carte pile"><div class="etiquette">Ce qu’on a fait</div>${liste.passes.slice(0, S.tousPasses ? 60 : 5).map(x => carteMoment(x, e(a.lui?.nom || 'ta moitié'))).join('')}
      ${liste.passes.length > 5 && !S.tousPasses ? `<button class="leger" id="tousPasses">Voir les ${liste.passes.length - 5} autres</button>` : ''}</section>` : ''}

    <form id="fr" class="carte pile"><div class="etiquette">Nos réglages</div>
      <div><label>Nom affiché</label><input name="nom" maxlength="30" value="${e(a.couple.nom)}"></div>
      <div><label>Ensemble depuis le</label><input type="date" name="depuis" value="${e(a.couple.depuis || '')}"></div>
      <div><label>Prochaines retrouvailles</label><input type="datetime-local" name="retrouvailles" value="${retroLocal}"></div>
      <div><label>Mon emoji</label><div class="humeurs" id="emo">${EMOJIS.map(x => `<button type="button" class="${a.moi.emoji === x ? 'choisi' : ''}">${x}</button>`).join('')}</div></div>
      <button class="plein">Enregistrer</button></form>


    ${notifsHtml || ''}
    <section class="carte pile"><div class="etiquette">Application</div><div data-slot-install="nous"></div></section>

    <section class="carte pile"><div class="etiquette">Code d’accès</div><div class="ligne entre"><h3>${e(a.couple.code)}</h3><span class="doux">pour un nouvel appareil</span></div>
      <button class="contour plein" id="deco">Se déconnecter de ce téléphone</button></section>
  </div>`;
  let emoji = a.moi.emoji;
  brancherNotifs(vueNous);
  // calendrier : jour choisi, ajout, modification
  const tous = [...(liste?.aVenir || []), ...(liste?.passes || []), ...(evs || [])];
  const ouvrirForm = (ev, jour) => {
    $('#jourDetail').innerHTML = formMoment(ev, jour || S.jourChoisi || a.jour); $('#ajoutMom').hidden = true;
    const f = $('#fmom'); f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    f.debut.onchange = () => { if (!f.fin.value || f.fin.value < f.debut.value) f.fin.value = f.debut.value; };
    f.onsubmit = evt => { evt.preventDefault(); const d = Object.fromEntries(new FormData(f)); essai(async () => { await api('evenement_enregistrer', { ...d, id: ev?.id }); toast('Enregistré 📅'); S.jourChoisi = d.debut; S.mois = d.debut.slice(0, 7); vueNous(); }); };
    $('#annulerMom').onclick = () => { $('#jourDetail').innerHTML = ''; $('#ajoutMom').hidden = false; if (S.jourChoisi) montrerJour(S.jourChoisi); };
    $('#supprMom')?.addEventListener('click', e2 => { if (!e2.target.dataset.ok) { e2.target.dataset.ok = 1; e2.target.textContent = 'Sûr ? Appuie encore'; return; } essai(async () => { await api('evenement_supprimer', { id: ev.id }); toast('Supprimé'); vueNous(); }); });
  };
  const montrerJour = j => {
    const ev = (evs || []).filter(x => x.debut <= j && x.fin >= j), mm = (hum || []).find(h => h.jour === j && h.qui === 'moi'), ll = (hum || []).find(h => h.jour === j && h.qui === 'lui');
    $('#jourDetail').innerHTML = `<div class="jour-choisi"><h3>${e(jourTxt(j))}</h3>
      ${mm || ll ? `<p class="doux">Humeurs : ${mm ? 'toi ' + e(mm.emoji) + (mm.mot ? ' ' + e(mm.mot) : '') : ''}${mm && ll ? ' · ' : ''}${ll ? e(a.lui?.nom || '') + ' ' + e(ll.emoji) + (ll.mot ? ' ' + e(ll.mot) : '') : ''}</p>` : ''}
      ${ev.map(x => carteMoment(x, e(a.lui?.nom || 'ta moitié'))).join('') || '<p class="doux">Aucun moment ce jour-là.</p>'}
      <button class="contour plein" data-ajout-jour="${j}">+ Ajouter un moment ce jour-là</button></div>`;
    $('[data-ajout-jour]').onclick = () => ouvrirForm(null, j);
    $$('#jourDetail [data-modifier]').forEach(b => b.onclick = () => ouvrirForm(tous.find(x => x.id === b.dataset.modifier)));
  };
  $$('.cal [data-j]').forEach(b => b.onclick = () => { S.jourChoisi = b.dataset.j; $$('.cal [data-j]').forEach(x => x.classList.toggle('choisi', x === b)); $('#ajoutMom').hidden = false; montrerJour(b.dataset.j); });
  $('#ajoutMom').onclick = () => ouvrirForm(null);
  $$('[data-modifier]').forEach(b => { if (!b.closest('#jourDetail')) b.onclick = () => ouvrirForm(tous.find(x => x.id === b.dataset.modifier)); });
  $('#tousPasses')?.addEventListener('click', () => { S.tousPasses = true; vueNous(); });
  if (S.jourChoisi && S.jourChoisi.startsWith(mois)) montrerJour(S.jourChoisi);
  $('#mPrec').onclick = () => { S.mois = decal(-1); vueNous(); };
  $('#mSuiv').onclick = () => { S.mois = decal(1); vueNous(); };
  $$('#emo button').forEach(b => b.onclick = () => { $$('#emo button').forEach(x => x.classList.remove('choisi')); b.classList.add('choisi'); emoji = b.textContent; });
  $('#fr').onsubmit = ev => {
    ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target));
    essai(async () => { await api('reglages', { ...f, emoji, retrouvailles: f.retrouvailles ? new Date(f.retrouvailles).toISOString() : null }); S.acc = null; await chargerAccueil(); toast('Enregistré'); vueNous(); });
  };
  $('#deco').onclick = ev => { if (!ev.target.dataset.ok) { ev.target.dataset.ok = 1; ev.target.textContent = 'Appuie encore pour confirmer'; return; } setJeton(null); location.reload(); };
}

// ---------------------------------------------------------------- Notifications (Web Push)
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), installe = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const pushPossible = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let swPret = null;

// ---------------------------------------------------------------- Installer l'application (comme Farmwest)
// Chrome / Android : il propose l'installation (beforeinstallprompt) → bouton « 📲 Installer Pour nous ».
// iPhone : pas de bouton possible, on explique « Partager → Sur l'écran d'accueil ».
let invite = null;
const estMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const dejaInstalle = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); invite = ev; majInstall(); });
addEventListener('appinstalled', () => { invite = null; majInstall(); toast('Pour nous est installé 📲'); });
function blocInstall(ou) {
  if (dejaInstalle()) return ou === 'nous' ? '<p>✅ Pour nous est installé sur ce téléphone.</p>' : '';
  let cache = false; try { cache = ou === 'jour' && Date.now() - (+localStorage.getItem('pn.installCache') || 0) < 7 * 864e5; } catch {}   // « Plus tard » : caché 7 jours
  if (cache) return '';
  const fermer = ou === 'jour' ? '<button class="leger" data-install-cacher style="min-height:0;padding:4px 0;font-size:13px">Plus tard</button>' : '';
  if (invite) return `<div class="install"><button class="plein" data-installer>📲 Installer Pour nous</button>${fermer}</div>`;
  if (ios) return `<div class="install carte"><b>📲 Installer sur l’iPhone</b><p class="doux">Dans Safari : touche <b>Partager</b> <span aria-hidden="true">⬆️</span> puis <b>Sur l’écran d’accueil</b>. Pour nous s’ouvrira en plein écran, comme une application (et les notifications deviennent possibles).</p>${fermer}</div>`;
  // Android sans proposition de Chrome (pas encore, autre navigateur, ou lien ouvert dans une appli comme WhatsApp)
  if (estMobile()) return `<div class="install carte"><b>📲 Installer sur le téléphone</b><p class="doux">Ouvre zedtk.com/miz dans <b>Chrome</b>, touche le menu <b>⋮</b> en haut à droite, puis <b>Installer l’application</b> (ou <b>Ajouter à l’écran d’accueil</b>). Si tu es passé par un lien dans WhatsApp ou Messenger, choisis d’abord « Ouvrir dans Chrome ».</p>${fermer}</div>`;
  if (ou === 'nous') return estMobile() ? '<p class="doux">Ouvre le menu du navigateur (⋮) puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>' : '<p class="doux">Ouvre zedtk.com/miz sur ton téléphone pour installer Pour nous sur l’écran d’accueil.</p>';
  return '';
}
// chaque écran affiché remplit ses emplacements « installer »
new MutationObserver(() => majInstall()).observe(app, { childList: true });
function majInstall() {
  $$('[data-slot-install]').forEach(el => { el.innerHTML = blocInstall(el.dataset.slotInstall); });
  $$('[data-installer]').forEach(b => b.onclick = async () => { if (!invite) return; invite.prompt(); try { await invite.userChoice; } catch {} invite = null; majInstall(); });
  $$('[data-install-cacher]').forEach(b => b.onclick = () => { try { localStorage.setItem('pn.installCache', String(Date.now())); } catch {} majInstall(); });
}
if ('serviceWorker' in navigator) swPret = navigator.serviceWorker.register(new URL('sw.js', location.href).pathname, { scope: new URL('./', location.href).pathname }).catch(() => null);
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
async function abonnementActuel() { const r = await swPret; return r ? r.pushManager.getSubscription() : null; }
async function activerNotifs() {
  const cle = await api('push_cle'); if (!cle) throw new Error('Les notifications ne sont pas encore prêtes sur le serveur');
  const ok = await Notification.requestPermission(); if (ok !== 'granted') throw new Error('Notifications refusées : autorise-les dans les réglages du navigateur');
  const r = await swPret; if (!r) throw new Error('Ce navigateur ne permet pas les notifications');
  const sub = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(cle) });
  await api('push_abonner', { abonnement: sub.toJSON() });
}
async function blocNotifs() {
  const r = await essai(() => api('notifs')); if (!r) return '';
  let etat;
  if (!pushPossible) etat = ios && !installe ? `<p>Sur iPhone : touche <b>Partager</b> puis <b>Sur l’écran d’accueil</b>, et ouvre Pour nous depuis l’icône. Les notifications seront alors possibles (iOS 16.4 ou plus).</p>` : '<p class="doux">Ce navigateur ne permet pas les notifications.</p>';
  else if (Notification.permission === 'denied') etat = '<p class="doux">Les notifications sont bloquées pour ce site : autorise-les dans les réglages du navigateur ou du téléphone.</p>';
  else if (Notification.permission === 'granted' && await abonnementActuel()) etat = `<p>✅ Activées sur ce téléphone${r.appareils > 1 ? ` (et ${r.appareils - 1} autre${r.appareils > 2 ? 's' : ''})` : ''}.</p><div class="ligne"><button class="contour" id="pushTest">Envoyer un test</button><button class="leger" id="pushOff">Couper ici</button></div>`;
  else etat = `<button class="plein" id="pushOn">🔔 Activer les notifications</button>${ios ? '' : '<p class="doux" style="margin-top:6px">Conseil : installe Pour nous sur l’écran d’accueil (menu du navigateur → Installer / Ajouter à l’écran d’accueil).</p>'}`;
  return `<section class="carte pile" id="blocNotifs"><div class="etiquette">Notifications</div>${etat}
    <div class="pile">${r.types.map(t => `<label class="interrupteur"><input type="checkbox" data-notif="${t.cle}" ${t.actif ? 'checked' : ''}><span>${e(t.nom)}</span></label>`).join('')}</div></section>`;
}
function brancherNotifs(refaire) {
  $('#pushOn')?.addEventListener('click', ev => { ev.target.disabled = true; essai(async () => { await activerNotifs(); toast('Notifications activées 🔔'); refaire(); }).finally(() => { ev.target.disabled = false; }); });
  $('#pushTest')?.addEventListener('click', () => essai(async () => { await api('push_test'); toast('Test envoyé'); }));
  $('#pushOff')?.addEventListener('click', () => essai(async () => { const s = await abonnementActuel(); if (s) { await api('push_desabonner', { endpoint: s.endpoint }); await s.unsubscribe(); } toast('Coupées sur ce téléphone'); refaire(); }));
  $$('[data-notif]').forEach(c => c.onchange = () => essai(() => api('notifs_changer', { cle: c.dataset.notif, actif: c.checked })));
}

// ---------------------------------------------------------------- Démarrage
function demarrer() {
  if (!connecte()) return entree();
  tabs.hidden = false;
  const [h, sous] = location.hash.slice(1).split('/'); aller(['jour', 'jeux', 'journal', 'avoir', 'nous'].includes(h) ? h : 'jour', h === 'jeux' && ['wordle', 'quiz', 'blind', 'duo', 'rpg', 'sceau', 'sem'].includes(sous) ? sous : null);
  if (h) history.replaceState(null, '', location.pathname);
}
// Rafraîchit l'écran du jour quand on revient sur l'application (l'autre a peut-être répondu)
const effacerPastille = () => { if (document.hidden) return; navigator.clearAppBadge?.().catch(() => {}); navigator.serviceWorker?.getRegistration().then(r => r?.getNotifications().then(l => l.forEach(n => n.close()))).catch(() => {}); };
effacerPastille(); document.addEventListener('visibilitychange', effacerPastille);
document.addEventListener('visibilitychange', () => { if (!document.hidden && connecte() && S.tab === 'jour' && !$('textarea:focus, input:focus')) vueJour(); });
demarrer();
