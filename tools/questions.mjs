// Régénère server/questions.gen.js à partir des fichiers server/questions/*.txt
//   node tools/questions.mjs
// Chaque ligne d'un .txt : question|bonne réponse|fausse 1|fausse 2|fausse 3
// Questions traduites et adaptées d'Open Trivia DB (https://opentdb.com), licence CC BY-SA 4.0.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const DIR = new URL('../server/questions/', import.meta.url);
export const CATEGORIES = {
  'jeux-video': '🎮 Jeux vidéo', 'manga': '🍥 Manga et animé', 'comics': '🦸 Comics', 'dessins-animes': '📺 Dessins animés',
  'jeux-de-societe': '🎲 Jeux de société', 'informatique': '💻 Informatique', 'cinema': '🎬 Cinéma', 'series': '📺 Séries',
  'musique': '🎵 Musique', 'livres': '📚 Livres', 'art': '🎨 Art', 'mythologie': '🏛️ Mythologie', 'general': '💡 Culture générale',
  'geographie': '🌍 Géographie', 'histoire': '📜 Histoire', 'sciences': '🔬 Sciences', 'animaux': '🐾 Animaux', 'sport': '⚽ Sport',
};

const toutes = [], vues = new Set(), erreurs = [];
for (const f of readdirSync(DIR).filter(f => f.endsWith('.txt')).sort()) {
  const cat = f.replace(/\.txt$/, '');
  if (!CATEGORIES[cat]) erreurs.push(`${f} : catégorie inconnue (à ajouter dans tools/questions.mjs)`);
  readFileSync(new URL(f, DIR), 'utf8').split('\n').forEach((l, n) => {
    if (!l.trim()) return;
    // espaces insécables avant ? ! : ; » et après « (typographie française : pas de « ? » seul en début de ligne)
    const p = l.split('|').map(s => s.trim().replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'));
    if (p.length !== 5 || p.some(s => !s) || new Set(p.slice(1)).size !== 4) return erreurs.push(`${f}:${n + 1} : ligne invalide`);
    const cle = p[0].toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    if (vues.has(cle)) return erreurs.push(`${f}:${n + 1} : question en double`);
    vues.add(cle);
    toutes.push({ cat, q: p[0], c: p.slice(1) });
  });
}
if (erreurs.length) { console.error(erreurs.join('\n')); process.exit(1); }

writeFileSync(new URL('../server/questions.gen.js', import.meta.url),
  `// Généré par tools/questions.mjs depuis server/questions/*.txt : ne pas modifier à la main.\n` +
  `// Questions traduites et adaptées d'Open Trivia DB (opentdb.com), licence CC BY-SA 4.0.\n` +
  `export const CATEGORIES = ${JSON.stringify(CATEGORIES)};\n` +
  `export const QUESTIONS = [\n${toutes.map(x => JSON.stringify([x.cat, x.q, ...x.c])).join(',\n')}\n];\n`);
console.log(`${toutes.length} questions écrites dans server/questions.gen.js`);
