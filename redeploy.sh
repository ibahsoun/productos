#!/usr/bin/env bash
#
# Push-button redeploy for ProductOS → Contabo (productos.ibahsoun.com).
#
# Syncs your local code to the server and rebuilds. Three modes:
#   ./redeploy.sh           full   — rsync + deploy.sh (install, migrate, build server+client, pm2 reload)
#   ./redeploy.sh client    fast   — rsync + rebuild the client only (no API restart)
#   ./redeploy.sh server    fast   — rsync + rebuild the server + pm2 reload
#
# The SSH password is read from ./.deploy-pass (gitignored) or the SSHPASS env var.
set -euo pipefail

HOST="root@213.199.54.61"
REMOTE_DIR="/opt/productos"
MODE="${1:-full}"

cd "$(dirname "$0")"

# --- credentials ---
if [ -z "${SSHPASS:-}" ]; then
  if [ -f .deploy-pass ]; then
    SSHPASS="$(tr -d '\r\n' < .deploy-pass)"
  else
    echo "No password found. Put it in ./.deploy-pass or export SSHPASS=…" >&2
    exit 1
  fi
fi
export SSHPASS
command -v sshpass >/dev/null || { echo "sshpass not installed (brew install hudochenkov/sshpass/sshpass)" >&2; exit 1; }

SSH=(sshpass -e ssh -o StrictHostKeyChecking=accept-new "$HOST")

echo "==> Syncing code to $HOST:$REMOTE_DIR (mode: $MODE)"
# --exclude's protect the server's env/secrets and skip local build artifacts.
# --delete removes files that no longer exist locally (stale sources break builds);
# excluded paths (env files, node_modules, dist) are never deleted by --delete.
sshpass -e rsync -az --delete \
  --exclude node_modules --exclude .git --exclude dist --exclude 'client/dist' \
  --exclude '**/*.tsbuildinfo' \
  --exclude 'server/.env' --exclude '.env' --exclude 'deploy/.env' \
  --exclude 'client/.env.production' --exclude '.deploy-pass' \
  --exclude '.DS_Store' --exclude 'server/prisma/generated' \
  -e 'ssh -o StrictHostKeyChecking=accept-new' \
  ./ "$HOST:$REMOTE_DIR/"

case "$MODE" in
  full)
    echo "==> Running full deploy on server"
    "${SSH[@]}" "cd $REMOTE_DIR && bash deploy/deploy.sh"
    ;;
  client)
    echo "==> Rebuilding client on server"
    "${SSH[@]}" "cd $REMOTE_DIR && corepack enable >/dev/null 2>&1; pnpm install --frozen-lockfile >/dev/null && pnpm --filter @productos/shared build >/dev/null && pnpm --filter @productos/client build && chmod -R o+rX client/dist && echo 'client updated'"
    ;;
  server)
    echo "==> Rebuilding server on server + reloading pm2"
    "${SSH[@]}" "cd $REMOTE_DIR && corepack enable >/dev/null 2>&1; pnpm install --frozen-lockfile >/dev/null && pnpm --filter @productos/shared build >/dev/null && pnpm --filter @productos/server exec prisma generate >/dev/null && pnpm --filter @productos/server build && pm2 reload productos-api --update-env && echo 'server reloaded'"
    ;;
  *)
    echo "Unknown mode '$MODE'. Use: full | client | server" >&2
    exit 1
    ;;
esac

echo "==> Done. https://productos.ibahsoun.com  (hard-refresh ⌘⇧R for client changes)"
