#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
ip=98.92.163.188
dnf install -y nginx
install -d -m 0755 /var/www/acme
cat > /etc/nginx/nginx.conf <<'NGINX'
user nginx;
worker_processes 1;
error_log /var/log/nginx/error.log warn;
pid /run/nginx.pid;
events { worker_connections 256; }
http {
  include /etc/nginx/mime.types;
  server_tokens off;
  client_max_body_size 2m;
  include /etc/nginx/conf.d/*.conf;
}
NGINX
cat > /etc/nginx/conf.d/biosdeck.conf <<'NGINX'
server {
  listen 80 default_server;
  server_name 98.92.163.188;
  location ^~ /.well-known/acme-challenge/ { root /var/www/acme; }
  location / { return 404; }
}
NGINX
nginx -t
systemctl enable --now nginx
docker pull certbot/certbot:v5.4.0
docker image inspect certbot/certbot:v5.4.0 --format '{{index .RepoDigests 0}}' > /etc/biosdeck-certbot-image
image=$(cat /etc/biosdeck-certbot-image)
install -d -m 0700 /etc/letsencrypt /var/lib/letsencrypt
docker run --rm --memory=256m --memory-swap=256m \
  -v /etc/letsencrypt:/etc/letsencrypt -v /var/lib/letsencrypt:/var/lib/letsencrypt \
  -v /var/www/acme:/var/www/acme "$image" certonly --non-interactive --agree-tos \
  --email contato.biosdeck@gmail.com --preferred-profile shortlived --webroot \
  --webroot-path /var/www/acme --ip-address "$ip" --cert-name biosdeck-api-ip
cat > /etc/nginx/conf.d/biosdeck.conf <<'NGINX'
server {
  listen 80 default_server;
  server_name 98.92.163.188;
  location ^~ /.well-known/acme-challenge/ { root /var/www/acme; }
  location / { return 308 https://98.92.163.188$request_uri; }
}
server {
  listen 443 ssl default_server;
  server_name 98.92.163.188;
  ssl_certificate /etc/letsencrypt/live/biosdeck-api-ip/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/biosdeck-api-ip/privkey.pem;
  ssl_protocols TLSv1.2 TLSv1.3;
  add_header X-Content-Type-Options nosniff always;
  add_header X-Frame-Options DENY always;
  location /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_hide_header Cache-Control;
    add_header Cache-Control "no-store, private" always;
    proxy_read_timeout 60s;
  }
  location / { return 404; }
}
NGINX
nginx -t
systemctl reload nginx
cat > /usr/local/sbin/biosdeck-renovar-certificado <<'RENEW'
#!/usr/bin/env bash
set -Eeuo pipefail
image=$(cat /etc/biosdeck-certbot-image)
docker run --rm --memory=256m --memory-swap=256m -v /etc/letsencrypt:/etc/letsencrypt -v /var/lib/letsencrypt:/var/lib/letsencrypt -v /var/www/acme:/var/www/acme "$image" renew --quiet
nginx -t
systemctl reload nginx
RENEW
chmod 0700 /usr/local/sbin/biosdeck-renovar-certificado
cat > /etc/systemd/system/biosdeck-certificado.service <<'UNIT'
[Unit]
Description=Renew BiOsDeck TLS certificate
After=network-online.target docker.service nginx.service
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/biosdeck-renovar-certificado
UNIT
cat > /etc/systemd/system/biosdeck-certificado.timer <<'UNIT'
[Unit]
Description=Schedule BiOsDeck certificate renewal
[Timer]
OnCalendar=*-*-* 03,15:17:00
RandomizedDelaySec=3600
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now biosdeck-certificado.timer
curl --fail --silent "https://$ip/api/status"
openssl x509 -in /etc/letsencrypt/live/biosdeck-api-ip/fullchain.pem -noout -issuer -dates -ext subjectAltName
