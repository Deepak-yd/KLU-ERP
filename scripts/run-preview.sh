#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
read -rsp "Local admin password (12+ characters): " KLU_ERP_ADMIN_PASSWORD; echo
[[ ${#KLU_ERP_ADMIN_PASSWORD} -ge 12 ]] || { echo "Minimum 12 characters"; exit 1; }
export KLU_ERP_ADMIN_PASSWORD
export APP_JWT_SECRET="$(openssl rand -base64 48 | tr -d '\n')"
(cd Backend && exec java -jar target/backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=local-preview,admin-bootstrap) &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
node "$root/scripts/serve-preview.mjs"
