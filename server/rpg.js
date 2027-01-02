// La Chronique : jeu de rôle coopératif. Logique pure (aucun accès base), dés injectables pour les tests.
// Le paladin (Yvan) escorte la prêtresse druide (Céline) ; chaque tour se joue quand les deux ont choisi leur action.

export const HEROS = {
  paladin: { nom: 'Paladin', pv: 30, armure: 15, attaque: 4, degats: [8, 3] },
  druide: { nom: 'Druide', pv: 22, armure: 12, attaque: 3, degats: [6, 1] },
};
export const ACTIONS = {
  paladin: {
    frapper: { nom: '⚔️ Frapper', aide: 'd20 + 4 pour toucher, d8 + 3 dégâts', cible: 'ennemi' },
    bouclier: { nom: '🛡️ Protéger la druide', aide: 'Les coups qui la visent te frappent, à moitié', cible: null },
    provoquer: { nom: '📣 Provoquer', aide: 'Tous les ennemis t’attaquent ; +3 d’armure ce tour', cible: null },
  },
  druide: {
    soigner: { nom: '🌿 Soigner', aide: '2d6 + 2 points de vie', cible: 'heros' },
    racines: { nom: '🌱 Racines', aide: 'd20 ≥ 9 : l’ennemi est entravé 2 tours', cible: 'ennemi' },
    ours: { nom: '🐻 Forme d’ours', aide: 'd20 + 3 pour toucher, d10 + 2 dégâts', cible: 'ennemi' },
  },
};
// Chapitres : le texte de l'histoire est celui de l'utilisateur ; sans suite écrite, « À suivre… ».
export const CHAPITRES = [{
  titre: 'Chapitre 1 · La prisonnière',
  recit: [
    'Le paladin vient de capturer la prêtresse elfe de la nuit. Il l’emmène au donjon du seigneur qui veut sa peau : elle lui aurait dérobé un calice en or orné de bijoux.',
    'Elle clame que c’est le seigneur qui le lui avait volé, quand il avait pillé son village et massacré les siens. Mais personne ne la croit.',
    'Sur la route, une embuscade de brigands les surprend. Pour s’en sortir, ils vont devoir collaborer.',
  ],
  ennemis: [{ nom: 'Corbeau', arme: 'hache', pv: 10, armure: 11, attaque: 3, degats: [6, 1] }, { nom: 'Balafré', arme: 'dague', pv: 9, armure: 12, attaque: 4, degats: [4, 1] },
    { nom: 'Renard', arme: 'arc', pv: 9, armure: 11, attaque: 4, degats: [6, 0] }, { nom: 'Borgne', arme: 'gourdin', pv: 11, armure: 10, attaque: 3, degats: [6, 2] }],
  // 💡 Dialogues proposés par Claude, à valider par Yvan
  avant: [
    ['paladin', 'Avance, voleuse. Le seigneur t’attend au donjon, et ce calice va retrouver son propriétaire.'],
    ['druide', 'Son propriétaire ? Il l’a arraché aux miens, le soir où il a brûlé mon village.'],
    ['paladin', 'Les voleurs ont toujours une belle histoire à raconter.'],
    ['druide', 'Et les paladins croient toujours celui qui les paie.'],
    ['brigand', 'Halte-là ! Un coffre en or et une elfe à vendre… Belle prise, chevalier. Lâche tout !'],
    ['paladin', 'Quatre… Ils sont cachés partout. Reste derrière moi.'],
    ['druide', 'Détache-moi les mains. Seul, tu n’y arriveras pas.'],
    ['paladin', 'Si tu t’enfuis, je te retrouverai.'],
    ['druide', 'Si je m’enfuis, tu seras mort avant. Alors, ces liens ?'],
  ],
  apres: [
    ['druide', 'Tu vois ? La voleuse vient de te sauver la vie.'],
    ['paladin', '… Merci. Mais ça ne change rien : tu viens avec moi au donjon.'],
    ['druide', 'Alors regarde au moins ce qu’il y a dans leurs bourses, avant de me juger.'],
    ['paladin', 'Tes mains. Je te rattache.'],
    ['druide', 'Je ne me laisserai pas brutaliser inutilement.'],
  ],
  butin: { or: 21, objets: { dague: 1, arc: 1, potion: 1 } },  resume: 'Le paladin escorte la prêtresse jusqu’au donjon du seigneur, qui l’accuse d’avoir volé un calice en or. Elle affirme que c’est le seigneur qui le lui avait volé en pillant son village. Sur la route, quatre brigands leur tendent une embuscade : ils les battent ensemble.',
  xp: 60, lieu: 'embuscade',
}, {
  titre: 'Chapitre 2 · Le duel',
  type: 'duel', lieu: 'duel', lieuApres: 'camp',
  recit: ['La prêtresse refuse de se laisser rattacher. Sur la route, au milieu des brigands vaincus, le paladin et elle se font face.'],
  avant: [
    ['paladin', 'Ne m’oblige pas à te faire du mal.'],
    ['druide', 'Tu n’auras pas besoin de t’en donner la peine.'],
  ],
  apres: [
    ['recit', 'Au réveil, le paladin est attaché près d’un feu de camp. Un sanglier rôtit sur les braises.'],
    ['paladin', '… Qu’est-ce que… Détache-moi !'],
    ['druide', 'Tu as dormi longtemps, paladin. Tu as faim ?'],
    ['paladin', 'Libère-moi, et je te promets de te laisser partir. Tu as ma parole.'],
    ['druide', 'Ta parole… J’ai un autre plan.'],
  ],
  resume: 'La prêtresse refuse d’être rattachée et affronte le paladin. Elle l’endort avec le Sommeil de la lune. Il se réveille attaché près d’un feu de camp, lui promet de la laisser partir si elle le libère… mais elle a un autre plan.',
  xp: 40,
}];
// Sort spécial de la druide : gagne le duel d'un coup, puis se recharge pendant 2 chapitres
export const SORT = { nom: '🌙 Sommeil de la lune', aide: 'Sort spécial : plonge l’adversaire dans un sommeil profond. Ne pourra pas servir avant un moment.' };
export const XP_NIVEAU = n => 100 * n;   // XP pour passer du niveau n au suivant

export function actionsPour(a, role) {
  const duel = a.combat?.duel, base = JSON.parse(JSON.stringify(ACTIONS[role]));
  if (duel) { for (const x of Object.values(base)) if (x.cible === 'ennemi') x.cible = null;
    if (role === 'paladin') { delete base.provoquer; base.bouclier.nom = '🛡️ Se protéger'; base.bouclier.aide = 'Moitié des dégâts ce tour'; }
    if (role === 'druide') { delete base.racines; if (!(a.recharge?.lune > 0)) base.lune = { ...SORT, cible: null }; base.soigner.cible = null; } }
  return base;
}
export const de = (rnd, f) => 1 + Math.floor(rnd() * f);

export const INVENTAIRE = { paladin: { epee: 1, bouclier: 1, potion: 2, calice: 1 }, druide: { baton: 1, herbes: 3 } };
export const NOMS_OBJETS = { epee: 'Épée', bouclier: 'Bouclier', potion: 'Potion de soin', calice: 'Calice en or orné de bijoux', baton: 'Bâton de druide', herbes: 'Herbes de soin', dague: 'Dague', arc: 'Arc', bourse: 'Bourse' };
export function nouvelleAventure() {
  return { inv: JSON.parse(JSON.stringify(INVENTAIRE)), or: 0, chapitre: 0, heros: { paladin: { niveau: 1, xp: 0 }, druide: { niveau: 1, xp: 0 } }, combat: null, tour: 0, log: [], fin: null };
}
export const statsHeros = (role, h) => { const b = HEROS[role], n = h.niveau - 1; return { pvMax: b.pv + 4 * n, armure: b.armure + Math.floor(n / 2), attaque: b.attaque + Math.floor(n / 2), degats: [b.degats[0], b.degats[1] + n] }; };

export function lancerCombat(a) {
  const ch = CHAPITRES[a.chapitre]; if (!ch) return a;
  const pv = r => statsHeros(r, a.heros[r]).pvMax;
  if (ch.type === 'duel') {
    a.combat = { duel: true, ennemis: [], pv: { paladin: pv('paladin'), druide: pv('druide') }, choix: {}, tour: 1 };
    a.fin = null; a.log = [{ t: 'recit', txt: 'Le duel commence !' }]; return a;
  }
  a.combat = { ennemis: ch.ennemis.map((x, i) => ({ ...x, id: i, pvMax: x.pv, entrave: 0 })), pv: { paladin: pv('paladin'), druide: pv('druide') }, choix: {}, tour: 1 };
  a.fin = null; a.log = [{ t: 'recit', txt: 'Les brigands surgissent de leurs cachettes ! Lancez les dés.' }];
  return a;
}

// Résout un tour quand les deux héros ont choisi. Retourne la liste des lignes du tour.
export function resoudre(a, rnd) { return a.combat?.duel ? resoudreDuel(a, rnd) : resoudreCombat(a, rnd); }
function finChapitre(a, L, txt) {
  const ch = CHAPITRES[a.chapitre]; L.push({ t: 'fin', txt: `${txt} +${ch.xp} XP chacun.` });
  for (const r of ['paladin', 'druide']) { const h = a.heros[r]; h.xp += ch.xp; while (h.xp >= XP_NIVEAU(h.niveau)) { h.xp -= XP_NIVEAU(h.niveau); h.niveau++; L.push({ t: 'fin', txt: `${HEROS[r].nom} passe niveau ${h.niveau} !` }); } }
  if (ch.butin) { a.or = (a.or || 0) + ch.butin.or; a.inv ||= JSON.parse(JSON.stringify(INVENTAIRE)); for (const [k, n] of Object.entries(ch.butin.objets)) a.inv.paladin[k] = (a.inv.paladin[k] || 0) + n;
    L.push({ t: 'fin', txt: `Butin : ${ch.butin.or} pièces d’or, ${Object.keys(ch.butin.objets).map(k => NOMS_OBJETS[k].toLowerCase()).join(', ')}.` }); }
  if (a.recharge) for (const k of Object.keys(a.recharge)) if (a.recharge[k] > 0 && ch.type !== 'duel') a.recharge[k]--;
  a.fini = [...(a.fini || []), a.chapitre]; a.chapitre++; a.combat = null;
}
function resoudreDuel(a, rnd) {
  const c = a.combat, L = [], P = { paladin: statsHeros('paladin', a.heros.paladin), druide: statsHeros('druide', a.heros.druide) }, chP = c.choix.paladin, chD = c.choix.druide;
  if (chD.action === 'lune') {
    const d = de(rnd, 20);
    L.push({ t: 'jet', qui: 'druide', cible: 'paladin', sort: true, action: 'Sommeil de la lune', de: d, total: d, seuil: 0, ok: true, txt: 'une lueur d’argent enveloppe le paladin… il s’effondre, endormi.' });
    a.recharge = { ...(a.recharge || {}), lune: 2 }; c.pv.paladin = 0; a.fin = 'duel'; c.choix = {};
    finChapitre(a, L, 'La prêtresse remporte le duel.'); return L;
  }
  const coup = (qui, cible, bonus, degats, nom) => { const d = de(rnd, 20), tot = d + bonus, arm = P[cible].armure;
    if (d === 20 || (d !== 1 && tot >= arm)) { let dg = de(rnd, degats[0]) + degats[1]; if (d === 20) dg *= 2;
      if ((cible === 'paladin' ? chP : chD).action === 'bouclier') dg = Math.ceil(dg / 2);
      c.pv[cible] = Math.max(1, c.pv[cible] - dg); L.push({ t: 'jet', qui, cible, dg, action: nom, de: d, total: tot, seuil: arm, ok: true, crit: d === 20, txt: `touche ${cible === 'druide' ? 'la prêtresse' : 'le paladin'} : −${dg} PV` }); }
    else L.push({ t: 'jet', qui, cible, action: nom, de: d, total: tot, seuil: arm, ok: false, txt: 'manque son coup' }); };
  if (chP.action === 'frapper') coup('paladin', 'druide', P.paladin.attaque, P.paladin.degats, 'Frapper'); else L.push({ t: 'info', qui: 'paladin', txt: 'se met en garde' });
  if (chD.action === 'ours') coup('druide', 'paladin', P.druide.attaque + 1, [10, 2], 'Forme d’ours');
  else { const d1 = de(rnd, 6), d2 = de(rnd, 6), avant = c.pv.druide; c.pv.druide = Math.min(P.druide.pvMax, c.pv.druide + d1 + d2 + 2); L.push({ t: 'soin', qui: 'druide', cible: 'druide', gain: c.pv.druide - avant, des: [d1, d2], txt: `se soigne : +${c.pv.druide - avant} PV` }); }
  if (c.pv.druide <= 3) L.push({ t: 'info', qui: 'druide', txt: 'vacille… mais une lueur d’argent brille au creux de sa main' });
  c.choix = {}; c.tour++; return L;
}
function resoudreCombat(a, rnd) {
  const c = a.combat, L = [], vivants = () => c.ennemis.filter(x => x.pv > 0), P = { paladin: statsHeros('paladin', a.heros.paladin), druide: statsHeros('druide', a.heros.druide) };
  const chP = c.choix.paladin, chD = c.choix.druide;
  const cibleEnnemi = id => c.ennemis.find(x => x.id === id && x.pv > 0) || vivants()[0];
  const attaque = (qui, bonus, degats, cible, nomAction) => {
    const d = de(rnd, 20), tot = d + bonus;
    if (d === 20 || (d !== 1 && tot >= cible.armure)) {
      const dg = (d === 20 ? 2 : 1) * (de(rnd, degats[0]) + degats[1]); cible.pv = Math.max(0, cible.pv - dg);
      L.push({ t: 'jet', qui, cible: 'e' + cible.id, dg, action: nomAction, de: d, total: tot, seuil: cible.armure, ok: true, crit: d === 20, txt: `touche ${cible.nom} : −${dg} PV${cible.pv ? '' : ' · vaincu !'}` });
    } else L.push({ t: 'jet', qui, cible: 'e' + cible.id, action: nomAction, de: d, total: tot, seuil: cible.armure, ok: false, txt: d === 1 ? 'échec critique !' : `rate ${cible.nom}` });
  };
  // héros
  if (c.pv.paladin <= 0) L.push({ t: 'info', qui: 'paladin', txt: 'est à terre' });
  else if (chP.action === 'frapper') attaque('paladin', P.paladin.attaque, P.paladin.degats, cibleEnnemi(chP.cible), 'Frapper');
  else L.push({ t: 'info', qui: 'paladin', txt: chP.action === 'bouclier' ? 'lève son bouclier devant la druide' : 'provoque les brigands' });
  if (c.pv.druide <= 0) L.push({ t: 'info', qui: 'druide', txt: 'est à terre' });
  else if (vivants().length) {
    if (chD.action === 'ours') attaque('druide', P.druide.attaque + 1, [10, 2 + (a.heros.druide.niveau - 1)], cibleEnnemi(chD.cible), 'Forme d’ours');
    else if (chD.action === 'racines') { const e = cibleEnnemi(chD.cible), d = de(rnd, 20); if (d >= 9) e.entrave = 2;
      L.push({ t: 'jet', qui: 'druide', cible: 'e' + e.id, action: 'Racines', de: d, total: d, seuil: 9, ok: d >= 9, txt: d >= 9 ? `entrave ${e.nom} pour 2 tours` : 'les racines ne prennent pas' }); }
    else { const cible = chD.cible === 'druide' ? 'druide' : 'paladin', d1 = de(rnd, 6), d2 = de(rnd, 6), soin = d1 + d2 + 2 + (a.heros.druide.niveau - 1);
      const avant = c.pv[cible]; c.pv[cible] = Math.min(P[cible].pvMax, c.pv[cible] + soin);
      L.push({ t: 'soin', qui: 'druide', cible, gain: c.pv[cible] - avant, des: [d1, d2], txt: `soigne ${cible === 'druide' ? 'elle-même' : 'le paladin'} : +${c.pv[cible] - avant} PV` }); }
  } else if (chD.action === 'soigner') { /* combat gagné avant son action */ }
  // ennemis
  for (const e of vivants()) {
    if (e.entrave > 0) { e.entrave--; L.push({ t: 'info', qui: 'ennemi', txt: `${e.nom} se débat dans les racines` }); continue; }
    let cible = chP.action === 'provoquer' && c.pv.paladin > 0 ? 'paladin' : (c.pv.druide > 0 && rnd() < .5) || c.pv.paladin <= 0 ? 'druide' : 'paladin';
    const armure = P[cible].armure + (cible === 'paladin' && chP.action === 'provoquer' ? 3 : 0), d = de(rnd, 20), tot = d + e.attaque;
    if (d === 20 || (d !== 1 && tot >= armure)) {
      let dg = de(rnd, e.degats[0]) + e.degats[1]; if (d === 20) dg *= 2;
      let txt;
      if (cible === 'druide' && chP.action === 'bouclier' && c.pv.paladin > 0) { dg = Math.ceil(dg / 2); cible = 'paladin'; txt = `vise la druide, le bouclier du paladin encaisse : −${dg} PV`; }
      c.pv[cible] = Math.max(0, c.pv[cible] - dg);
      L.push({ t: 'jet', qui: 'e' + e.id, cible, dg, action: `${e.nom}`, de: d, total: tot, seuil: armure, ok: true, crit: d === 20, txt: txt || `frappe ${cible === 'druide' ? 'la druide' : 'le paladin'} : −${dg} PV` });
    } else L.push({ t: 'jet', qui: 'e' + e.id, cible, action: `${e.nom}`, de: d, total: tot, seuil: armure, ok: false, txt: `rate ${cible === 'druide' ? 'la druide' : 'le paladin'}` });
  }
  c.choix = {}; c.tour++;
  if (!vivants().length) {
    a.fin = 'victoire'; finChapitre(a, L, 'Victoire ! Les brigands sont vaincus.');
  } else if (c.pv.paladin <= 0 && c.pv.druide <= 0) { a.fin = 'defaite'; L.push({ t: 'fin', txt: 'Vous êtes tombés… Les brigands vous dépouillent. Relevez-vous et retentez le combat.' }); a.combat = null; }
  return L;
}

// Le sceau de la Chronique : logigramme que la druide doit résoudre (solution unique vérifiée).
// Solution : Corbeau hache 4 chêne · Balafré dague 1 fossé · Borgne gourdin 7 rocher · Renard arc 9 pont → code 1947
export const CODE_SCEAU = '1947';
export const SCEAU = {
  intro: [
    'Avant l’embuscade, quatre brigands se sont cachés au bord de la route : derrière le chêne, derrière le rocher, sous le pont et dans le fossé.',
    'Chacun porte une arme différente et une bourse contenant un nombre différent de pièces d’or : 1, 4, 7 ou 9.',
    'Le code du sceau : les pièces d’or du porteur de la dague, puis de l’archer, puis du porteur de la hache, puis du porteur du gourdin.',
  ],
  brigands: ['Corbeau', 'Balafré', 'Borgne', 'Renard'],
  armes: ['Dague', 'Arc', 'Hache', 'Gourdin'],
  or: ['1', '4', '7', '9'],
  cachettes: ['Chêne', 'Rocher', 'Pont', 'Fossé'],
  indices: [
    'L’archer a plus de pièces d’or que le porteur de la hache.',
    'Celui qui se cachait derrière le rocher a exactement 3 pièces de plus que le porteur de la hache.',
    'Balafré ne se cachait ni derrière le chêne, ni sous le pont, ni derrière le rocher.',
    'Renard porte l’arc ou le gourdin.',
    'Le brigand le plus riche ne se cachait pas dans le fossé.',
    'Borgne ne se cachait pas sous le pont, et il ne porte pas l’arc.',
    'Borgne a moins de pièces d’or que Renard.',
    'Celui qui se cachait derrière le chêne ne porte ni la dague ni le gourdin.',
    'Ni Corbeau, ni le porteur de la hache n’ont une seule pièce.',
    'Corbeau ne se cachait ni sous le pont, ni derrière le rocher.',
    'Balafré ne porte pas le gourdin.',
  ],
};
