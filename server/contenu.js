// Pour nous — contenus du jour (ajouter des entrées suffit, l'ordre est mélangé par date)

export const QUESTIONS = [
  'Quel souvenir de nous te fait sourire sans prévenir ?',
  'Si on pouvait se téléporter ce soir, où est-ce qu’on dînerait ?',
  'Quelle petite habitude de moi te manque le plus ?',
  'Quelle chanson te fait penser à nous en ce moment ?',
  'Qu’est-ce qui t’a fait rire aujourd’hui ?',
  'Quel est le premier truc que tu veux faire quand on se retrouve ?',
  'Décris ta journée idéale à deux, du réveil au coucher.',
  'Quelle qualité chez moi t’a surpris·e au début ?',
  'Un film qu’on devrait absolument regarder ensemble ?',
  'Si on adoptait un animal, ce serait quoi et comment il s’appellerait ?',
  'Quel plat tu voudrais qu’on cuisine ensemble ?',
  'Quelle est la chose la plus courageuse que tu aies faite ?',
  'Qu’est-ce qui te rend fier·ère de toi cette semaine ?',
  'Une destination de voyage pour nos 10 ans ensemble ?',
  'Quel est ton plus vieux souvenir d’enfance ?',
  'Si tu pouvais revivre une journée avec moi, laquelle ?',
  'Qu’est-ce qui te stresse en ce moment, et comment je peux aider ?',
  'Quel super-pouvoir serait le plus utile pour notre relation à distance ?',
  'Quel est le meilleur cadeau qu’on t’ait jamais fait ?',
  'Trois mots pour décrire notre couple ?',
  'Qu’est-ce que tu as appris récemment qui t’a marqué·e ?',
  'Quelle est ta façon préférée de recevoir de l’amour ?',
  'Si notre histoire était un film, quel en serait le titre ?',
  'Quelle odeur te rappelle immédiatement moi ?',
  'Un rêve un peu fou que tu n’as jamais osé dire ?',
  'Ton petit plaisir coupable du moment ?',
  'Quelle est la dernière fois où tu t’es senti·e vraiment en paix ?',
  'Qu’est-ce que tu voudrais qu’on ait fait ensemble d’ici un an ?',
  'Le moment le plus gênant de ta vie (on ne juge pas) ?',
  'Quelle tradition aimerais-tu qu’on crée tous les deux ?',
  'Quel métier aurais-tu fait dans une autre vie ?',
  'Quelle est la phrase que je dis le plus souvent ?',
  'Si on ouvrait un petit commerce ensemble, ce serait quoi ?',
  'De quoi tu as envie qu’on parle au prochain appel ?',
  'Quelle saison nous ressemble le plus, et pourquoi ?',
  'Quel est le meilleur conseil qu’on t’ait donné ?',
  'Qu’est-ce qui te donne de l’énergie quand tu es fatigué·e ?',
  'Quel livre ou quelle série m’offrirais-tu, et pourquoi ?',
  'Quelle est ta plus grande fierté de nous deux ?',
  'Raconte un moment où tu as pensé à moi sans raison.',
  'Montagne, mer ou ville pour nos prochaines vacances ?',
  'Quelle petite chose je pourrais faire demain pour te faire plaisir ?',
  'Qu’est-ce que la distance t’a appris sur toi ?',
  'Quel serait notre hymne de couple ?',
  'Petit-déjeuner sucré ou salé, et quel est ton idéal ?',
  'Quel objet de chez toi a la meilleure histoire ?',
  'Quel compliment t’a le plus touché·e ?',
  'Si tu devais résumer ta semaine en emoji, lesquels ?',
  'Quelle est la chose qui te fait te sentir chez toi ?',
  'Qu’aimerais-tu me dire que tu ne dis pas assez ?',
];

// Mots du Wordle (5 lettres, sans accent). Les essais peuvent être n'importe quel mot de 5 lettres.
export const MOTS = `
ABIME ACIER ADIEU AIMER ALBUM AMOUR ANCRE ANNEE APPEL ARBRE ARGENT AVION BAGUE BALLE BANDE BARBE BATON BELLE BIJOU
BISOU BLANC BLOND BOIRE BOITE BOUGE BRAVE BRISE BRUIT CABLE CADRE CALME CANAL CANOT CARTE CHAIR CHANT CHAUD CHIEN
CIDRE CITRON CLAIR CLOWN COEUR COLLE CONTE CORDE CORPS COSSE COUPE COURT CRABE CREME CYGNE DANSE DEBUT DOIGT DOUCE
DOUZE ECRAN ENVIE EPICE ETAGE ETOILE FABLE FARCE FAUNE FERME FETES FIBRE FILLE FLEUR FLOTS FOLIE
FORET FORME FORTE FOULE FRAIS FRERE FRUIT GALET GATER GELEE GENOU GENRE GESTE GLACE GOMME GRAIN GRAND GRISE GUIDE
HERBE HEURE HIVER HOTEL HUMOUR IDEAL IMAGE JAUNE JOUER JOUET JUPON LAINE LAMPE LAPIN LARME LIBRE LIGNE LIVRE LOUPE
LUEUR LUNES MAGIE MAISON MANGE MARIN MATIN MELON MERCI METRO MONDE MONTE MOTIF MOUSSE MUSEE NAGER NEIGE NUAGE
OCEAN OMBRE ONCLE ORAGE ORDRE OSIER PAGES PAIRE PALME PANDA PARIS PARTI PATTE PAUSE PECHE PEINE PERLE PETIT
PHARE PIANO PIECE PIGEON PISTE PLAGE PLANT PLUIE POEME POIRE POMME PONEY PORTE POUCE PRIER PRUNE QUAIS RADIO
RAISIN RANGE REVES RIDEAU RIVAGE ROBES ROCHE RONDE ROUGE ROUTE RUBAN SABLE SALON SAPIN SAUCE SAULE SAUTE SELLE
SIGNE SIRENE SOLEIL SONGE SORTE SOUPE SUCRE SUITE TABLE TACHE TANGO TARTE TEMPS TERRE TIGRE TITRE TORTUE TOURS TRAIN
TRESOR TRUFFE TULLE UNION USINE VAGUE VALSE VELOS VENTS VERRE VILLE VIOLON VISAGE VOILE VOYAGE ZEBRE CALIN SUSHI
BISES CADEAU BONBON CERISE CHOUX COCON DOUDOU EMOJI GATEAU HAMAC IGLOO KIWIS LILAS MIMOSA NECTAR OASIS
PAPAYE PRALINE QUICHE REGARD SALSA TENDRE TONUS ULTRA VANILLE WAGON ZESTE
`.split(/\s+/).filter(m => /^[A-Z]{5}$/.test(m));

// Indice du jour, le même pour tout le couple, différent d'un couple à l'autre
export function pick(list, coupleId, jour, sel = '') {
  let h = 2166136261;
  for (const c of String(coupleId) + '|' + jour + '|' + sel) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return list[h % list.length];
}
// Question du jour : la même pour tous les couples, ordre fixe (on peut la retrouver dans l'historique)
export function questionDuJour(jour) {
  const n = Math.floor(Date.parse(jour + 'T12:00:00Z') / 86400000);
  return QUESTIONS[((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length];
}

// Couleurs d'un essai de Wordle : 2 = bien placée, 1 = mal placée, 0 = absente (lettres doubles gérées)
export function couleurs(essai, mot) {
  const r = [0, 0, 0, 0, 0], reste = {};
  for (let i = 0; i < 5; i++) if (essai[i] === mot[i]) r[i] = 2; else reste[mot[i]] = (reste[mot[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (r[i] !== 2 && reste[essai[i]]) { r[i] = 1; reste[essai[i]]--; }
  return r;
}

// Comparaison souple pour le blind test : accents, casse, ponctuation, « (From …) », « Theme », « feat. »… ignorés,
// fautes de frappe tolérées, et une partie suffisante du titre acceptée (« Mario Bros » pour « Super Mario Bros. Theme »).
const MOTS_VIDES = new Set(('le la les l un une des du de d et a au aux en the of and an to in on for with my your from feat ft featuring ' +
  'theme main ost soundtrack bande originale version instrumental instrumentale karaoke remix remastered remaster edit radio original live acoustic cover piano').split(' '));
export const simple = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').toLowerCase()
  .replace(/\(.*?\)|\[.*?\]| - .*$/g, ' ').replace(/&/g, ' et ').replace(/[^a-z0-9]+/g, ' ').trim();
const mots = s => simple(s).split(' ').filter(m => m && !MOTS_VIDES.has(m));
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const motProche = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && distance(a, b) <= (Math.max(a.length, b.length) >= 8 ? 2 : 1));
export function proche(essai, titre) {
  const e = mots(essai), t = mots(titre);
  if (!e.length || !t.length) return simple(essai) !== '' && simple(essai) === simple(titre);
  const ej = e.join(' '), tj = t.join(' ');
  if (ej === tj || distance(ej, tj) <= Math.max(1, Math.floor(tj.length / 4))) return true;   // une faute tous les 4 caractères
  // chaque mot tapé doit être dans le titre (à une faute près), et couvrir au moins la moitié des mots importants du titre
  const trouves = new Set();
  for (const m of e) { const i = t.findIndex((x, k) => !trouves.has(k) && motProche(m, x)); if (i < 0) return false; trouves.add(i); }
  return trouves.size >= Math.ceil(t.length / 2) && ej.length >= 4;
}

// Quiz de culture générale : NB_QUIZ questions par jour (2), les mêmes pour les deux.
export const NB_QUIZ = 2;
// Les questions viennent de questions.gen.js (généré par tools/questions.mjs depuis server/questions/*.txt).
// Ordre fixe et mélangé : on parcourt toute la banque avant de revoir une question (≈ 500 jours pour 1 000 questions).
import { QUESTIONS as BANQUE, CATEGORIES } from './questions.gen.js';
export { CATEGORIES };
const hache = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const ORDRE = BANQUE.map((x, i) => [hache('pour-nous|' + x[1]), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
const DEBUT = Date.UTC(2026, 11, 1);   // 1er décembre 2026 : jour 0

export function quizDuJour(jour) {
  const n = Math.floor((Date.parse(jour + 'T12:00:00Z') - DEBUT) / 86400000);
  return [...Array(NB_QUIZ).keys()].map(k => {
    const i = ORDRE[(((n * NB_QUIZ + k) % ORDRE.length) + ORDRE.length) % ORDRE.length], [cat, question, ...c] = BANQUE[i];
    const choix = c.map((t, j) => ({ t, j, h: hache(jour + '|' + i + '|' + j) })).sort((a, b) => a.h - b.h || a.j - b.j);
    return { question, categorie: CATEGORIES[cat] || '', choix: choix.map(x => x.t), bonne: choix.findIndex(x => x.j === 0) };
  });
}

// Duo d'espions : mots de la grille (sans accents pour la lisibilité sur petit écran)
export const MOTS_DUO = `ABEILLE AIGLE ALLUMETTE AMPOULE ANCRE ANGE ANNEAU ARAIGNEE ARBRE ARC ARMURE ASTRE AUBERGE AVION BAGUETTE BALAI BALEINE BALLON BANANE BANQUE BARBE BATEAU BATTERIE BIBERON BIBLIOTHEQUE BIJOU BOUCLIER BOUGIE BOUTEILLE BOUSSOLE BRIQUE BROUILLARD CACTUS CADENAS CAGE CAMERA CANARD CANON CAPE CARTE CASQUE CASTOR CATHEDRALE CAVERNE CERF CERISE CHAINE CHAMPIGNON CHAPEAU CHATEAU CHAUDRON CHEMINEE CHEVAL CHOCOLAT CIRQUE CITROUILLE CLE CLOCHE CLOWN COEUR COMETE CORBEAU CORDE CORNE COURONNE CRABE CRAYON CRISTAL CROCODILE CUISINE DAUPHIN DE DENT DESERT DIAMANT DINOSAURE DRAGON DRAPEAU EAU ECHELLE ECLAIR ECOLE ECUREUIL EPEE EPICE ETOILE FANTOME FEE FENETRE FER FEU FLECHE FLEUR FORET FORGE FOUDRE FOUR FOURMI FROMAGE FUSEE GANT GATEAU GEANT GLACE GOBELIN GRENOUILLE GRIFFE GROTTE GUITARE HACHE HAMAC HARPE HERISSON HIBOU HORLOGE HOTEL ILE JARDIN JOKER JUNGLE KIWI LAIT LAMPE LANTERNE LAPIN LAVE LICORNE LION LIVRE LOUP LUNE LUNETTES MAGICIEN MAILLOT MAIN MAISON MARCHE MARTEAU MASQUE MEDUSE MIEL MIROIR MOMIE MONTAGNE MOULIN MOUTON MUR MUSEE NEIGE NID NUAGE OCEAN OEIL OEUF OGRE OIGNON OMBRE OPERA ORAGE ORANGE OREILLER OS OURS PAIN PALAIS PALMIER PANDA PAPILLON PARACHUTE PARAPLUIE PECHE PENDULE PERLE PHARE PHOENIX PIANO PIEUVRE PIERRE PILOTE PINGOUIN PIRATE PISCINE PLAGE PLUME POIRE POISON POISSON POMME PONT PORTE POTION POULE PRINCESSE PRISON PYRAMIDE RADIO RAISIN REQUIN RIVIERE ROBOT ROCHER ROI ROSE ROUE RUBAN SABLE SAC SAPIN SATELLITE SAVON SCORPION SERPENT SIRENE SOLEIL SORCIERE SOURIS SQUELETTE STATUE SUCRE TABLE TAMBOUR TAUPE TEMPLE TEMPETE TERRE TIGRE TOILE TOMATE TORCHE TORTUE TOUR TRAIN TRESOR TROLL TROMPETTE TROUPEAU TULIPE VAGUE VAISSEAU VALISE VAMPIRE VELO VENT VERRE VIN VIOLON VOLCAN WAGON YETI ZEBRE ZOMBIE`.split(/\s+/);
