#!/usr/bin/env bash
# ProductOS deploy/update script. Idempotent — safe to re-run for updates.
# Run on the server from the project root: cd /opt/productos && bash deploy/deploy.sh
#
# Assumes these secret files already exist (created once at first deploy):
#   deploy/.env            -> POSTGRES_PASSWORD=...
#   server/.env            -> DATABASE_URL, PORT, JWT secrets, ANTHROPIC_API_KEY, ...
#   client/.env.production -> VITE_API_URL=https://productos-api.ibahsoun.com
set -euo pipefail

ROOT="/opt/productos"
cd "$ROOT"

echo "==> Enabling pnpm via corepack"
corepack enable >/dev/null 2>&1 || true

echo "==> Starting dedicated Postgres (docker, 127.0.0.1:5435)"
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d

echo "==> Waiting for Postgres to be healthy"
for i in $(seq 1 30); do
  if docker exec productos-db pg_isready -U productos -d productos >/dev/null 2>&1; then
    echo "    Postgres ready"; break
  fi
  sleep 2
  [ "$i" = "30" ] && { echo "Postgres did not become ready"; exit 1; }
done

echo "==> Installing workspace dependencies"
pnpm install --frozen-lockfile

echo "==> Building shared package"
pnpm --filter @productos/shared build

echo "==> Prisma generate + migrate deploy"
pnpm --filter @productos/server exec prisma generate
pnpm --filter @productos/server exec prisma migrate deploy

echo "==> Building server (NestJS)"
pnpm --filter @productos/server build

echo "==> Building client (Vite, prod)"
pnpm --filter @productos/client build

echo "==> (Re)starting API under pm2"
# Source server env so DATABASE_URL et al. are in the pm2-captured process env.
set -a; . "$ROOT/server/.env"; set +a
if pm2 describe productos-api >/dev/null 2>&1; then
  pm2 reload deploy/ecosystem.config.cjs --update-env
else
  pm2 start deploy/ecosystem.config.cjs --update-env
fi
pm2 save

echo "==> Done. API on 127.0.0.1:${PORT:-3200}; client at client/dist"
