# Questions du quiz du jour

Un fichier par catégorie, une question par ligne :

    question|bonne réponse|mauvaise 1|mauvaise 2|mauvaise 3

Après toute modification : `node tools/questions.mjs` (vérifie les doublons et les lignes mal formées, puis régénère `server/questions.gen.js`).
Une nouvelle catégorie = un nouveau fichier `.txt` + son nom et son emoji dans `CATEGORIES` (`tools/questions.mjs`).

## Licence

Ces questions sont traduites et adaptées de l’[Open Trivia Database](https://opentdb.com), publiée sous licence
[Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Les fichiers de ce dossier sont donc sous la même licence (CC BY-SA 4.0), et la mention de la source est affichée sous le quiz.
