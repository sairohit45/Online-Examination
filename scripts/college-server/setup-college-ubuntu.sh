#!/usr/bin/env bash
# =============================================================================
# setup-college-ubuntu.sh
# Complete, idempotent deployment setup for Online-Examination on College Ubuntu
# (Ubuntu 22.04 / 24.04 LTS).
#
# Sets up:
#   1. Node.js 20 LTS, PM2, Nginx, MySQL 8.0, Python 3 venv, Docker & Compose
#   2. Local MySQL 8.0 database (exam_db) + complete schema & Learning Hub seed
#   3. Self-hosted Judge0 CE (127.0.0.1:2358) for C/C++/Java/Python/JS
#   4. Docker AI/ML sandbox runtime images + backend/ml-venv fallback
#   5. Same-origin React build (/var/www/exam-portal) + Nginx reverse proxy
#   6. PM2 daemon for backend/server.js
#
# Usage:
#   chmod +x scripts/college-server/setup-college-ubuntu.sh
#   sudo ./scripts/college-server/setup-college-ubuntu.sh
# =============================================================================
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Please run with sudo: sudo $0"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
APP_USER="${SUDO_USER:-$(whoami)}"
DB_NAME="${DB_NAME:-exam_db}"
DB_USER="${DB_USER:-exam_user}"
WEB_ROOT="/var/www/exam-portal"

echo ""
echo "================================================================"
echo "  Online-Examination — College Ubuntu Server Deployment"
echo "  Repo Root : ${REPO_ROOT}"
echo "  App User  : ${APP_USER}"
echo "================================================================"
echo ""

# ── 1. System Packages ────────────────────────────────────────────────────────
echo "[1/7] Installing base system packages..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y --no-install-recommends \
  ca-certificates curl gnupg lsb-release git unzip \
  build-essential nginx mysql-server python3 python3-pip python3-venv

# Node.js 20 LTS
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | sed 's/v\([0-9]*\).*/\1/')" -lt 20 ]]; then
  echo "Installing Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

# PM2
if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

# Docker Engine + Compose plugin
if ! command -v docker >/dev/null 2>&1; then
  echo "Installing Docker Engine + Compose plugin..."
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
    $(. /etc/os-release && echo "${VERSION_CODENAME}") stable" | \
    tee /etc/apt/sources.list.d/docker.list >/dev/null
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi

# Raise MySQL max_connections above backend DB_POOL_LIMIT (250) for 300-400 students
if [[ -d /etc/mysql/mysql.conf.d ]]; then
  cat <<'MYSQL_CNF' > /etc/mysql/mysql.conf.d/99-exam-portal.cnf
[mysqld]
max_connections = 400
MYSQL_CNF
fi

systemctl enable --now mysql
systemctl restart mysql || true
systemctl enable --now docker
systemctl enable --now nginx

if [[ "${APP_USER}" != "root" ]]; then
  usermod -aG docker "${APP_USER}" || true
fi

# ── 2. Environment Files & Local MySQL 8.0 ───────────────────────────────────
echo "[2/7] Configuring local MySQL 8.0 (${DB_NAME}) and .env files..."

if [[ ! -f "${REPO_ROOT}/.env" ]]; then
  cp "${REPO_ROOT}/.env.college.example" "${REPO_ROOT}/.env"
  echo "Created root .env (VITE_SAME_ORIGIN_API=true)"
fi

if [[ ! -f "${REPO_ROOT}/backend/.env" ]]; then
  GEN_DB_PASS="$(openssl rand -hex 16)"
  GEN_JWT_SECRET="$(openssl rand -hex 32)"
  SERVER_IP="$(hostname -I | awk '{print $1}')"

  cp "${REPO_ROOT}/backend/.env.college.example" "${REPO_ROOT}/backend/.env"
  sed -i "s|^DB_NAME=.*|DB_NAME=${DB_NAME}|" "${REPO_ROOT}/backend/.env"
  sed -i "s|^DB_USER=.*|DB_USER=${DB_USER}|" "${REPO_ROOT}/backend/.env"
  sed -i "s|^DB_PASSWORD=.*|DB_PASSWORD=${GEN_DB_PASS}|" "${REPO_ROOT}/backend/.env"
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=${GEN_JWT_SECRET}|" "${REPO_ROOT}/backend/.env"
  if [[ -n "${SERVER_IP}" ]]; then
    sed -i "s|^FRONTEND_URL=.*|FRONTEND_URL=http://${SERVER_IP},http://localhost,https://www.gnitsquizexams.in|" "${REPO_ROOT}/backend/.env"
  fi
  chown "${APP_USER}:${APP_USER}" "${REPO_ROOT}/backend/.env" "${REPO_ROOT}/.env" || true
  chmod 600 "${REPO_ROOT}/backend/.env"

  mysql -u root <<MYSQL_EOF
CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${GEN_DB_PASS}';
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${GEN_DB_PASS}';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'127.0.0.1';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
MYSQL_EOF
  echo "Created MySQL database '${DB_NAME}' and user '${DB_USER}'."
else
  echo "Existing backend/.env detected — keeping current MySQL credentials."
  # Ensure database exists if backend/.env was pre-created
  DB_NAME_ENV="$(grep -E '^DB_NAME=' "${REPO_ROOT}/backend/.env" | cut -d= -f2- | tr -d '\r')"
  if [[ -n "${DB_NAME_ENV}" ]]; then
    mysql -u root -e "CREATE DATABASE IF NOT EXISTS \`${DB_NAME_ENV}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" || true
  fi
fi

# ── 3. Backend Dependencies, ML venv & DB Bootstrap ───────────────────────────
echo "[3/7] Installing backend dependencies, Python ML venv, and bootstrapping MySQL..."
cd "${REPO_ROOT}/backend"
npm install --omit=dev
node install_ml_deps.js
node mysql/bootstrap_college_db.js

mkdir -p "${REPO_ROOT}/backend/logs" "${REPO_ROOT}/backend/executions" \
         "${REPO_ROOT}/backend/student_outputs/graphs" \
         "${REPO_ROOT}/backend/student_outputs/images" \
         "${REPO_ROOT}/backend/student_outputs/logs"
chown -R "${APP_USER}:${APP_USER}" "${REPO_ROOT}/backend" || true

# ── 4. Self-Hosted Judge0 CE ──────────────────────────────────────────────────
echo "[4/7] Setting up self-hosted Judge0 CE (127.0.0.1:2358)..."
JUDGE0_DIR="${REPO_ROOT}/docker/judge0"
if [[ ! -f "${JUDGE0_DIR}/judge0.conf" ]]; then
  cp "${JUDGE0_DIR}/judge0.conf.example" "${JUDGE0_DIR}/judge0.conf"
  sed -i "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$(openssl rand -hex 16)|" "${JUDGE0_DIR}/judge0.conf"
  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 16)|" "${JUDGE0_DIR}/judge0.conf"
  chmod 600 "${JUDGE0_DIR}/judge0.conf"
fi

docker compose -f "${JUDGE0_DIR}/docker-compose.judge0.yml" up -d
echo "Waiting for Judge0 CE on http://127.0.0.1:2358/about ..."
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:2358/about >/dev/null 2>&1; then
    echo "Judge0 CE is up!"
    break
  fi
  sleep 2
done

# ── 5. Build Docker Runtime Sandboxes (C/C++/Java/Python/ML/CVPR/RL/DL/Speech)
echo "[5/7] Building Docker runtime images for AI/ML & coding sandboxes..."
cd "${REPO_ROOT}"
chmod +x "${REPO_ROOT}/build-docker-runtimes.sh"
"${REPO_ROOT}/build-docker-runtimes.sh"

# ── 6. Build Frontend & Configure Nginx Same-Origin ───────────────────────────
echo "[6/7] Building React frontend and configuring Nginx..."
cd "${REPO_ROOT}"
npm install
npm run build

mkdir -p "${WEB_ROOT}"
rm -rf "${WEB_ROOT:?}"/*
cp -r "${REPO_ROOT}/dist/"* "${WEB_ROOT}/"
chown -R www-data:www-data "${WEB_ROOT}"

cp "${REPO_ROOT}/docker/nginx/college-ubuntu-http.conf" /etc/nginx/sites-available/exam-portal
rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/exam-portal /etc/nginx/sites-enabled/exam-portal
nginx -t
systemctl reload nginx

# ── 7. Start Backend via PM2 ──────────────────────────────────────────────────
echo "[7/7] Starting exam-backend with PM2..."
cd "${REPO_ROOT}/backend"
if [[ "${APP_USER}" != "root" ]]; then
  su - "${APP_USER}" -c "cd '${REPO_ROOT}/backend' && pm2 delete exam-backend >/dev/null 2>&1 || true && pm2 start ecosystem.config.js && pm2 save"
  env PATH="$PATH:/usr/bin:/usr/local/bin" pm2 startup systemd -u "${APP_USER}" --hp "/home/${APP_USER}" || true
else
  pm2 delete exam-backend >/dev/null 2>&1 || true
  pm2 start ecosystem.config.js
  pm2 save
  pm2 startup systemd -u root --hp /root || true
fi

echo ""
echo "================================================================"
echo "  College Ubuntu Setup Complete!"
echo "  Run verification: ./scripts/college-server/verify-college-server.sh"
echo "================================================================"
