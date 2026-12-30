#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
export COMPOSE_PROJECT_NAME=biosdeck
cd /opt/biosdeck/release/infra/aws
backup=/opt/biosdeck/backups/ia-pwa-20261229
mkdir -p "$backup"
docker compose exec -T banco sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$backup/banco.dump"
test -s "$backup/banco.dump"
tar -czf "$backup/backend-source.tar.gz" -C /opt/biosdeck/release/backend pom.xml src
docker tag biosdeck-api:local biosdeck-api:pre-ia-pwa
rollback() {
  docker tag biosdeck-api:pre-ia-pwa biosdeck-api:local
  docker compose up -d --no-build --pull never api
}
trap rollback ERR
docker compose stop api
tar -xzf /opt/biosdeck/deploy-ia-pwa/backend.tar.gz -C /opt/biosdeck/release/backend
DOCKER_BUILDKIT=0 docker build --memory=640m --memory-swap=640m --tag biosdeck-api:ia-pwa --file Dockerfile ../../backend > /opt/biosdeck/deploy-ia-pwa/build.log 2>&1
docker tag biosdeck-api:ia-pwa biosdeck-api:local
docker compose up -d --no-build --pull never api
for attempt in $(seq 1 90); do
  if curl -fsS http://127.0.0.1:8080/api/status >/dev/null; then
    code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{}' http://127.0.0.1:8080/api/conta/resultados-ia)
    test "$code" = 401
    trap - ERR
    printf 'API atualizada, status OK, endpoint resultados IA: %s. Backup preservado.\n' "$code"
    docker compose exec -T banco sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "SELECT count(*) FROM resultados_ia_local;"'
    exit 0
  fi
  sleep 2
done
exit 1
