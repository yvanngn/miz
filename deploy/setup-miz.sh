#!/usr/bin/env bash
# Pour nous (dépôt « miz ») — installation UNIQUE sur le VPS de zedtk.com. Ensuite, chaque git push déploie tout seul.
#
#   En une ligne, depuis ton ordinateur :
#   ssh ubuntu@IP_DU_VPS "curl -fsSL https://raw.githubusercontent.com/yvanngn/miz/main/deploy/setup-miz.sh | sudo bash"
#
# Réutilise ce que Farmwest a installé (Nginx + HTTPS, PostgreSQL, Node.js, utilisateur deploy) et ajoute :
#   - la base « miz » et son utilisateur (identifiants tirés au hasard, dans /etc/miz/env),
#   - le site dans /var/www/zedtk/miz (https://zedtk.com/miz/),
#   - le serveur dans /srv/miz-server (service systemd « miz », port 3300 en local),
#   - les photos dans /var/lib/miz/photos, et une sauvegarde chaque nuit (base + photos, 7 jours) dans /var/backups/miz.
# Le script peut être relancé sans risque : il ne refait que ce qui manque.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Lance ce script avec sudo."; exit 1; }
WEB=/var/www/zedtk/miz APP=/srv/miz-server PHOTOS=/var/lib/miz/photos PORT=3300
id deploy >/dev/null 2>&1 || { echo "L'utilisateur deploy n'existe pas : lance d'abord le setup-vps.sh de Farmwest."; exit 1; }
command -v node >/dev/null || { echo "Node introuvable (il est installé par Farmwest)."; exit 1; }
command -v psql >/dev/null || { echo "PostgreSQL introuvable (il est installé par Farmwest)."; exit 1; }
if ss -ltnp 2>/dev/null | grep -q ":$PORT " && ! systemctl is-active -q miz; then echo "Le port $PORT est déjà pris par un autre programme."; exit 1; fi

# Dossiers
install -d -o deploy -g www-data -m 755 "$WEB"
install -d -o deploy -g deploy -m 755 "$APP"
install -d -o deploy -g deploy -m 750 /var/lib/miz "$PHOTOS"

# Base de données
install -d -m 755 /etc/miz
if [ ! -f /etc/miz/env ]; then
  DBPASS=$(openssl rand -hex 16)
  sudo -u postgres psql -qtAc "select 1 from pg_roles where rolname='miz'" | grep -q 1 \
    && sudo -u postgres psql -v ON_ERROR_STOP=1 -qc "alter user miz with password '$DBPASS'" \
    || sudo -u postgres psql -v ON_ERROR_STOP=1 -qc "create user miz with password '$DBPASS'"
  sudo -u postgres psql -qtAc "select 1 from pg_database where datname='miz'" | grep -q 1 \
    || sudo -u postgres psql -v ON_ERROR_STOP=1 -qc "create database miz owner miz"
  sudo -u postgres psql -d miz -v ON_ERROR_STOP=1 -qc "create extension if not exists pgcrypto"
  printf 'DATABASE_URL=postgres://miz:%s@localhost:5432/miz\nPHOTOS_DIR=%s\nBULLE_TZ=Europe/Paris\nQUOTA_PHOTOS_MO=1024\n' "$DBPASS" "$PHOTOS" > /etc/miz/env
  chown deploy:deploy /etc/miz/env && chmod 600 /etc/miz/env
fi

# Service (démarré au premier déploiement, quand le code est là)
cat > /etc/systemd/system/miz.service <<UNIT
[Unit]
Description=Pour nous (miz) - serveur HTTP + PostgreSQL
After=network.target postgresql.service

[Service]
User=deploy
WorkingDirectory=$APP
EnvironmentFile=/etc/miz/env
Environment=PORT=$PORT HOST=127.0.0.1 NODE_ENV=production
ExecStart=/usr/bin/env node server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable -q miz
echo 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart miz, /usr/bin/systemctl status miz' > /etc/sudoers.d/miz
chmod 440 /etc/sudoers.d/miz && visudo -cf /etc/sudoers.d/miz >/dev/null

# Nginx : /miz/ (site) et /miz/api/ (serveur), ajoutés dans les blocs server de zedtk.com (HTTP et HTTPS)
install -d /etc/nginx/snippets
cat > /etc/nginx/snippets/miz.conf <<NGX
location = /miz { return 301 /miz/; }
location /miz/ {
    root /var/www/zedtk;
    try_files \$uri \$uri/ /miz/index.html;
    location ~* (\.js|\.css|\.html)\$ { root /var/www/zedtk; add_header Cache-Control "no-cache"; }
}
location /miz/api/ {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    client_max_body_size 8m;   # photos des souvenirs
}
NGX
CONF=/etc/nginx/sites-available/zedtk.conf
[ -f "$CONF" ] || { echo "Configuration nginx $CONF introuvable."; exit 1; }
if ! grep -q 'snippets/miz.conf' "$CONF"; then
  cp "$CONF" "$CONF.avant-miz"
  sed -i '/server_name zedtk.com/a\    include snippets/miz.conf;' "$CONF"
fi
if ! nginx -t 2>/dev/null; then
  [ -f "$CONF.avant-miz" ] && cp "$CONF.avant-miz" "$CONF"
  nginx -t; echo "nginx refuse la configuration : remise comme avant."; exit 1
fi
systemctl reload nginx

# Sauvegarde chaque nuit (7 jours gardés)
cat > /etc/cron.daily/miz-backup <<'CRON'
#!/bin/sh
install -d -o postgres -m 700 /var/backups/miz
sudo -u postgres pg_dump miz | gzip > /var/backups/miz/miz-$(date +%F).sql.gz
tar czf /var/backups/miz/photos-$(date +%F).tgz -C /var/lib/miz photos
find /var/backups/miz -mtime +7 -delete
CRON
chmod +x /etc/cron.daily/miz-backup

echo
echo "✅ Pour nous est installé sur le VPS. Le prochain git push sur main copie le site et démarre le serveur."
echo "   Adresse : https://zedtk.com/miz/   ·   messages du serveur : sudo journalctl -u miz -f"
