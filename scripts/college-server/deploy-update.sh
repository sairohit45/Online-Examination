#!/usr/bin/env bash
# =============================================================================
# deploy-update.sh
# Pulls new commits from origin/main and updates backend, DB schema, frontend,
# and Docker runtimes automatically when changes are detected.
#
# Can be run manually OR via cron every 2 minutes for automatic GitHub -> server
# deployment (requires non-interactive git auth and server3 ownership of
# /var/www/exam-portal).
#
# Usage:
#   ./scripts/college-server/deploy-update.sh          # pull only if origin/main changed
#   ./scripts/college-server/deploy-update.sh --force  # force rebuild & restart
# =============================================================================
set -euo pipefail

export PATH="/usr/local/bin:/usr/bin:/bin:${PATH}"
if [[ -s "${HOME}/.nvm/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  source "${HOME}/.nvm/nvm.sh"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
WEB_ROOT="/var/www/exam-portal"
LOG_FILE="${REPO_ROOT}/backend/logs/auto-deploy.log"
LOCK_FILE="/tmp/exam-portal-deploy.lock"
FORCE=false

if [[ "${1:-}" == "--force" ]]; then
  FORCE=true
fi

mkdir -p "$(dirname "${LOG_FILE}")"

# Prevent overlapping runs when triggered from cron
exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  exit 0
fi

cd "${REPO_ROOT}"

# Skip silently if network/git auth fails or no new commits exist
if ! git fetch origin main --quiet; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: git fetch origin main failed" >> "${LOG_FILE}"
  exit 1
fi

LOCAL_SHA="$(git rev-parse HEAD)"
REMOTE_SHA="$(git rev-parse origin/main)"

if [[ "${LOCAL_SHA}" == "${REMOTE_SHA}" && "${FORCE}" == "false" ]]; then
  exit 0
fi

{
  echo "================================================================"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Deploying ${LOCAL_SHA:0:7} -> ${REMOTE_SHA:0:7}"

  CHANGED_FILES="$(git diff --name-only "${LOCAL_SHA}" "${REMOTE_SHA}" || true)"
  git pull --ff-only origin main

  # 1. Backend updates
  if [[ "${FORCE}" == "true" ]] || echo "${CHANGED_FILES}" | grep -qE '^backend/'; then
    cd "${REPO_ROOT}/backend"
    if [[ "${FORCE}" == "true" ]] || echo "${CHANGED_FILES}" | grep -qE '^backend/package(-lock)?\.json$'; then
      echo "Installing backend dependencies..."
      npm install --omit=dev
    fi
    if [[ "${FORCE}" == "true" ]] || echo "${CHANGED_FILES}" | grep -qE '^backend/mysql/'; then
      echo "Running database schema bootstrap..."
      node mysql/bootstrap_college_db.js
    fi
    echo "Restarting exam-backend via PM2..."
    pm2 restart exam-backend || pm2 start ecosystem.config.js
  fi

  # 2. Frontend updates
  if [[ "${FORCE}" == "true" ]] || echo "${CHANGED_FILES}" | grep -qE '^(src/|public/|index\.html|package(-lock)?\.json|vite\.config\.ts|tailwind\.config\.ts|\.env\.college\.example)'; then
    cd "${REPO_ROOT}"
    if [[ "${FORCE}" == "true" ]] || echo "${CHANGED_FILES}" | grep -qE '^package(-lock)?\.json$'; then
      echo "Installing frontend dependencies..."
      npm install
    fi
    echo "Building frontend..."
    npm run build
    if [[ -w "${WEB_ROOT}" ]]; then
      rm -rf "${WEB_ROOT:?}"/*
      cp -r "${REPO_ROOT}/dist/"* "${WEB_ROOT}/"
    else
      sudo rm -rf "${WEB_ROOT:?}"/*
      sudo cp -r "${REPO_ROOT}/dist/"* "${WEB_ROOT}/"
    fi
  fi

  # 3. Docker runtime updates
  if echo "${CHANGED_FILES}" | grep -qE '^(docker/.*-runtime/|build-docker-runtimes\.sh)'; then
    cd "${REPO_ROOT}"
    chmod +x build-docker-runtimes.sh
    ./build-docker-runtimes.sh
  fi

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Deploy complete (${REMOTE_SHA:0:7})"
} >> "${LOG_FILE}" 2>&1
