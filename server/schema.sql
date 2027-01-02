-- Pour nous — tables (créées ou complétées à chaque démarrage du serveur, sans rien effacer)
create extension if not exists pgcrypto;

create table if not exists bulle_couples (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  nom text not null default 'Pour nous',
  depuis date,                 -- date du début de l'histoire
  retrouvailles timestamptz,   -- prochaine fois où l'on se voit (compte à rebours)
  created_at timestamptz not null default now()
);

create table if not exists bulle_membres (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  nom text not null,
  emoji text not null default '🙂',
  pin_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists bulle_membres_couple on bulle_membres(couple_id);

create table if not exists bulle_appareils (
  token_hash text primary key,
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Question du jour : la réponse de l'autre n'est visible qu'après avoir répondu soi-même
create table if not exists bulle_reponses (
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  jour date not null,
  texte text not null,
  created_at timestamptz not null default now(),
  primary key (membre_id, jour)
);

create table if not exists bulle_humeurs (
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  jour date not null,
  emoji text not null,
  mot text not null default '',
  primary key (membre_id, jour)
);

-- Petits mots, éventuellement scellés jusqu'à une date
create table if not exists bulle_mots (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  auteur_id uuid not null references bulle_membres(id) on delete cascade,
  texte text not null,
  ouvrir_le date,
  lu boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists bulle_souvenirs (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  auteur_id uuid not null references bulle_membres(id) on delete cascade,
  jour date not null,
  titre text not null,
  texte text not null default '',
  lieu text not null default '',
  photo text,                    -- nom du fichier dans PHOTOS_DIR
  created_at timestamptz not null default now()
);
create index if not exists bulle_souvenirs_couple on bulle_souvenirs(couple_id, jour desc);

-- Wordle du jour : le mot est le même pour les deux, choisi par le serveur (jamais envoyé avant la fin)
create table if not exists bulle_wordle (
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  jour date not null,
  essais text[] not null default '{}',
  fini boolean not null default false,
  gagne boolean not null default false,
  primary key (membre_id, jour)
);

-- « Qui me connaît le mieux ? »
create table if not exists bulle_quiz (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  auteur_id uuid not null references bulle_membres(id) on delete cascade,
  question text not null,
  choix text[] not null,
  bonne int not null,
  created_at timestamptz not null default now()
);
create table if not exists bulle_quiz_rep (
  quiz_id uuid not null references bulle_quiz(id) on delete cascade,
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  choix int not null,
  correct boolean not null,
  primary key (quiz_id, membre_id)
);

-- Blind test : un morceau (Deezer) choisi par l'un, deviné par l'autre
create table if not exists bulle_blind (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  auteur_id uuid not null references bulle_membres(id) on delete cascade,
  deezer_id bigint not null,
  titre text not null,
  artiste text not null,
  pochette text not null default '',
  indice text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists bulle_blind_rep (
  blind_id uuid not null references bulle_blind(id) on delete cascade,
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  essais text[] not null default '{}',
  trouve boolean not null default false,
  fini boolean not null default false,
  primary key (blind_id, membre_id)
);

-- Quiz de culture générale du jour (2 questions par jour, les mêmes pour les deux) : réponses dans l'ordre, -1 = pas encore répondu
create table if not exists bulle_culture (
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  jour date not null,
  reponses int[] not null default '{-1,-1,-1,-1,-1}',
  primary key (membre_id, jour)
);
-- Nombre de bonnes réponses du jour, gardé tel quel (la banque de questions peut grandir sans fausser les scores passés)
alter table bulle_culture add column if not exists justes int not null default 0;
-- Souvenirs : poids de la photo (pour la limite de stockage) et lien vers une vidéo hébergée ailleurs
alter table bulle_souvenirs add column if not exists taille int not null default 0;
alter table bulle_souvenirs add column if not exists lien text not null default '';
-- Journal : jour où un blind test a été terminé
alter table bulle_blind_rep add column if not exists fini_jour date;

-- « À voir ensemble » : films, séries, animés, jeux, livres à partager ; chacun note (cachée tant que l'autre n'a pas noté)
create table if not exists bulle_avoir (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  auteur_id uuid not null references bulle_membres(id) on delete cascade,
  titre text not null,
  genre text not null default 'film',
  lien text not null default '',
  statut text not null default 'a_voir',      -- a_voir | en_cours | vu
  jour date not null,                         -- jour d'ajout
  vu_le date,
  created_at timestamptz not null default now()
);
create index if not exists bulle_avoir_couple on bulle_avoir(couple_id, created_at desc);
create table if not exists bulle_avoir_note (
  item_id uuid not null references bulle_avoir(id) on delete cascade,
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  note int not null check (note between 1 and 5),
  avis text not null default '',
  jour date not null,
  primary key (item_id, membre_id)
);

-- Notifications sur téléphone (Web Push) : clés du serveur, abonnements des appareils, réglages, envois déjà faits
create table if not exists bulle_cles (nom text primary key, valeur text not null);
create table if not exists bulle_push (
  endpoint text primary key,
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  cles jsonb not null,
  created_at timestamptz not null default now()
);
alter table bulle_membres add column if not exists notifs jsonb not null default '{}';
create table if not exists bulle_push_fait (
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  quoi text not null,
  jour date not null,
  primary key (membre_id, quoi, jour)
);
-- Historique : heure de chaque action (les anciennes lignes restent sans heure)
alter table bulle_wordle add column if not exists fini_a timestamptz;
alter table bulle_culture add column if not exists fini_a timestamptz;
alter table bulle_blind_rep add column if not exists fini_a timestamptz;
alter table bulle_avoir_note add column if not exists a timestamptz;
-- Blind test : version sans paroles choisie par celui qui l'envoie
alter table bulle_blind add column if not exists instru boolean not null default false;

-- Calendrier : nos moments (à venir ou passés), sur un ou plusieurs jours, avec ce qu'on va faire / ce qu'on a fait
create table if not exists bulle_evenements (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  auteur_id uuid not null references bulle_membres(id) on delete cascade,
  debut date not null,
  fin date not null,
  titre text not null,
  details text not null default '',
  modifie_par uuid references bulle_membres(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bulle_evenements_couple on bulle_evenements(couple_id, debut);

-- Duo d'espions (façon Codenames Duo) : 25 mots, une clé par joueur (9 verts, 3 noirs, 13 gris)
create table if not exists bulle_duo (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references bulle_couples(id) on delete cascade,
  mots text[] not null,
  cles jsonb not null,            -- { <membre_id>: ['V','N','G', …] } : ce que CE joueur voit
  donneur uuid,                   -- qui donne l'indice maintenant
  indice text, nombre int,        -- indice en cours (null = on attend un indice)
  tours int not null default 9,   -- indices restants
  revel jsonb not null default '[]',  -- [{ i, par, c }] : carte touchée par « par », couleur selon la clé du donneur
  etat text not null default 'jeu',   -- jeu | gagne | perdu
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bulle_duo_couple on bulle_duo(couple_id, created_at desc);
alter table bulle_duo add column if not exists histo jsonb not null default '[]';   -- [{ t: indice|carte|stop, par, mot, nombre, i, c, a }]
alter table bulle_humeurs add column if not exists a timestamptz default now();

-- La Chronique (jeu de rôle coopératif) : une aventure par couple
create table if not exists bulle_rpg (
  couple_id uuid primary key references bulle_couples(id) on delete cascade,
  etat jsonb not null,
  dernier uuid,                 -- dernier joueur à avoir agi (pastilles)
  updated_at timestamptz not null default now()
);
alter table bulle_rpg add column if not exists ouvert boolean not null default false;   -- la Chronique visible par la druide (plus tard : mot de passe)

-- Le mot secret (façon Cémantix) : les essais de chacun, par jour
create table if not exists bulle_semantix (
  membre_id uuid not null references bulle_membres(id) on delete cascade,
  jour date not null,
  essais jsonb not null default '[]',   -- [{ mot, temp, rang, n, a, indice? }]
  trouve boolean not null default false,
  fini_a timestamptz,
  indices int not null default 0,
  primary key (membre_id, jour)
);
