#!/usr/bin/env bash
# Executar como root na primeira instalação, após preparar Docker e Compose.
set -Eeuo pipefail
umask 077
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
cd "$script_dir"
export COMPOSE_PROJECT_NAME=biosdeck
if [[ $(id -u) -ne 0 ]]; then
  echo 'Execute como root.' >&2
  exit 1
fi
if docker ps --filter label=com.docker.compose.project=biosdeck --filter label=com.docker.compose.service=api --filter status=running -q | grep -q .; then
  echo 'API já está rodando. Atualizações exigem backup e parada planejada antes da compilação.' >&2
  exit 1
fi
if [[ ! -f .env ]] && docker volume inspect biosdeck_dados-postgres >/dev/null 2>&1; then
  echo 'Banco existente sem .env. Restaure a configuração antes de continuar.' >&2
  exit 1
fi
if [[ ! -f .env ]]; then
  python3 - <<'PY'
import os, secrets
from pathlib import Path
path = Path('.env')
with path.open('x') as f:
    f.write('POSTGRES_DB=ecossistemas\nPOSTGRES_USER=ecossistemas_app\n')
    f.write('POSTGRES_PASSWORD=' + secrets.token_hex(32) + '\n')
    f.write('GOOGLE_OAUTH_CLIENT_ID=450832293092-cvmc9qau7nmo48gij73ehp9ufipjqkvv.apps.googleusercontent.com\n')
os.chmod(path, 0o600)
PY
fi
# Não imprimir .env nem renderizar compose config com valores resolvidos.
# Compilação isolada: no máximo 640 MiB, antes de subir banco e aplicação.
DOCKER_BUILDKIT=0 docker build --memory=640m --memory-swap=640m \
  --tag biosdeck-api:local --file Dockerfile ../../backend
if ! grep -q '^POSTGRES_IMAGE=' .env; then
  docker pull postgres:17-alpine
  pg_digest=$(docker image inspect postgres:17-alpine --format '{{index .RepoDigests 0}}')
  printf 'POSTGRES_IMAGE=%s\n' "$pg_digest" >> .env
fi
docker compose up --detach --no-build --pull never
for attempt in $(seq 1 90); do
  if curl --fail --silent http://127.0.0.1:8080/api/status >/dev/null; then
    docker compose exec -T banco sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
    echo 'Backend e PostgreSQL responderam às verificações locais.'
    exit 0
  fi
  sleep 2
done
echo 'API não respondeu em 180 segundos. Consulte os logs antes de repetir a instalação.' >&2
exit 1
