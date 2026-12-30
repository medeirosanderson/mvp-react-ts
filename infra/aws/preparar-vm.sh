#!/usr/bin/env bash
# Preparação inicial aprovada para Amazon Linux 2023 ARM64. Sem agendamento de upgrades.
set -Eeuo pipefail
[[ $(id -u) -eq 0 && $(uname -m) == aarch64 ]]
dnf install -y docker python3 tar gzip
systemctl enable --now docker
install -d -m 0755 /usr/local/lib/docker/cli-plugins
if ! docker compose version >/dev/null 2>&1; then
  temp_dir=$(mktemp -d)
  trap 'rm -f "$temp_dir/docker-compose-linux-aarch64" "$temp_dir/docker-compose-linux-aarch64.sha256"; rmdir "$temp_dir"' EXIT
  cd "$temp_dir"
  for asset in docker-compose-linux-aarch64 docker-compose-linux-aarch64.sha256; do
    curl --fail --silent --show-error --location --proto '=https' --tlsv1.2 \
      "https://github.com/docker/compose/releases/download/v5.6.0/$asset" -o "$asset"
  done
  expected=$(cut -d ' ' -f 1 docker-compose-linux-aarch64.sha256)
  printf '%s  docker-compose-linux-aarch64\n' "$expected" | sha256sum -c -
  install -m 0755 docker-compose-linux-aarch64 /usr/local/lib/docker/cli-plugins/docker-compose
fi
install -d -m 0700 /opt/biosdeck/staging /opt/biosdeck/release
docker --version
docker compose version
