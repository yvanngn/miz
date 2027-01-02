# Pour nous ⚜ (dépôt miz)

Un site privé pour deux, pour une relation à distance : un rituel quotidien, des jeux et vos souvenirs, au même endroit.
En ligne sur **https://zedtk.com/miz/**, sur le VPS de zedtk.com (même PostgreSQL, Nginx et utilisateur `deploy` que Farmwest).

## Ce qu'il y a dedans

- **Entrée** : deux comptes, **Yvan** (paladin elfe de la nuit) et **Céline** (druide guérisseuse elfe de la nuit) ; chacun choisit son code secret à 4 chiffres à sa première entrée.
- **Aujourd’hui** : question du jour (la réponse de l’autre reste cachée tant qu’on n’a pas répondu), série de jours, météo du cœur, petits mots (scellés jusqu’à une date si on veut), compte à rebours des retrouvailles, un souvenir au hasard.
- **Jeux** : le mot du jour (Wordle commun), le quiz du jour (2 questions parmi plus de 1 000, culture générale et geek), le blind test (3 essais : 1 s d’écoute, puis 3, puis 8 ; version sans paroles proposée à l’envoi : instrumental, karaoké, piano…), tableau des scores.
- **À voir** : films, séries, animés, jeux et livres à partager (à voir, en cours, vu). Chacun note sur 5 avec un avis ; la note de l’autre reste cachée tant qu’on n’a pas noté. L’accueil en pioche un au hasard (« Et ce soir ? »).
- **Application à installer** (comme Farmwest) : sur Android, un bouton « 📲 Installer Pour nous » apparaît (entrée, accueil, onglet Nous) ; sur iPhone, la marche à suivre « Partager → Sur l’écran d’accueil ». Une fois installé : icône, plein écran, page « Pas de réseau » si internet coupe.
- **Notifications sur téléphone** : réponse à la question du jour, petit mot (et mot scellé qui s’ouvre), blind test reçu, score au mot du jour, ajouts et notes « À voir », rappel du soir à 20 h 30. Chacun les active dans l’onglet Nous et choisit lesquelles. Android : direct dans Chrome ; iPhone (iOS 16.4+) : d’abord « Partager → Sur l’écran d’accueil ».
- **Journal** : l’aperçu (séries, duels au mot du jour et au quiz, les 14 derniers mots du jour, fiche de chacun) et l’historique jour par jour, avec la date et l’heure de chaque action (questions, scores, blind tests, petits mots, liste « À voir », humeurs), 30 jours à la fois.
- **Le mot secret** (Jeux → Chaque jour) : façon Cémantix, un mot par jour pour vous deux, température et rang des 1000 mots les plus proches, indices. Dictionnaire : frWac de Jean-Philippe Fauconnier (CC-BY 3.0, https://fauconnier.github.io), téléchargé et préparé par l’Action (`tools/semantix-prepare.mjs`), gardé en cache et copié dans `/srv/miz-server/data/semantix`.
- **La Chronique** (Jeux → Ensemble) : jeu de rôle coopératif en pixel art (paladin et prêtresse druide), scènes jouables, bulles de dialogue, combats aux dés animés sur la scène, inventaires. Verrouillée pour Céline derrière un logigramme (tuile cachée pour l’instant).
- **Duo d’espions** (onglet Jeux, catégorie « Ensemble, en équipe ») : coopératif façon Codenames Duo, 25 mots, une clé par joueur (9 verts, 3 noirs), 15 agents à trouver en 9 indices, chacun à son rythme.
- **Notre calendrier** (onglet Nous) : les humeurs de chaque jour et nos moments, à venir ou passés, sur un ou plusieurs jours (« Céline vient à Paris du 8 au 11 »), avec ce qu’on va faire ou ce qu’on a fait. Les deux peuvent ajouter, modifier ou supprimer ; l’accueil affiche le prochain moment.
- **Nous** : calendrier des humeurs, réglages, historique des questions, réglages des notifications.

## Déploiement

**Automatique** : chaque `git push` sur `main` lance les tests (avec une vraie base PostgreSQL), puis copie le site dans `/var/www/zedtk/miz/` et le serveur dans `/srv/miz-server/`, redémarre le service `miz` et vérifie que https://zedtk.com/miz/ répond. Si un test échoue, rien n'est déployé.

**Une seule fois avant le premier déploiement** :

1. Dans le dépôt GitHub : Settings → Secrets and variables → Actions → ajouter `VPS_HOST` et `VPS_SSH_KEY` (les mêmes que Farmwest).
2. Sur le VPS (en une ligne, depuis ton ordinateur) :

       ssh ubuntu@IP_DU_VPS "curl -fsSL https://raw.githubusercontent.com/yvanngn/miz/main/deploy/setup-miz.sh | sudo bash"

   Il crée la base `miz`, le service, la règle Nginx (`/etc/nginx/snippets/miz.conf`, ajoutée au bloc de zedtk.com) et la sauvegarde de chaque nuit. On peut le relancer sans risque.
3. GitHub → Actions → Déploiement VPS → Re-run (ou un nouveau push).

| | Sur le VPS |
| --- | --- |
| Site | `/var/www/zedtk/miz/` |
| Serveur | `/srv/miz-server/`, service `miz`, port 3300 en local · messages : `sudo journalctl -u miz -f` |
| Base | `miz` (identifiants dans `/etc/miz/env`), tables `bulle_*` |
| Notifications | clés VAPID créées au premier démarrage et gardées en base (`bulle_cles`) · état : https://zedtk.com/miz/api/etat |
| Sauvegardes | `/var/backups/miz` (base + photos, chaque nuit, 7 jours) |
| Fuseau du « jour » | `BULLE_TZ` dans `/etc/miz/env` (Europe/Paris) |

## Organisation

```
index.html, css/app.css, src/app.js, src/api.js   le site (JS natif, sans build)
sw.js, manifest.json, icons/                      notifications et installation sur l’écran d’accueil
server/server.js        HTTP : POST /api/<fonction>, recherche et extraits Deezer, notifications, rappels programmés
server/db.js            toutes les règles (qui voit quoi, quand)
server/contenu.js       questions du jour, mots du Wordle, quiz du jour, couleurs, comparaison souple
server/questions/       banque du quiz (un .txt par catégorie, CC BY-SA 4.0) → node tools/questions.mjs → questions.gen.js
server/schema.sql       tables bulle_* (créées ou complétées au démarrage, rien n’est effacé)
server/test/            tests avec une vraie base (DATABASE_URL)
deploy/setup-miz.sh     installation unique sur le VPS
```

## Tester en local

    cd server && npm install
    DATABASE_URL=postgres://… npm test

Les questions du quiz sont traduites et adaptées d’[Open Trivia DB](https://opentdb.com) (CC BY-SA 4.0).
