#!/usr/bin/env bash
# =============================================================================
# verify-college-server.sh
# Smoke-tests MySQL, Judge0 CE, Docker runtimes, ML Python venv, PM2, and Nginx.
#
# Usage:
#   chmod +x scripts/college-server/verify-college-server.sh
#   ./scripts/college-server/verify-college-server.sh
# =============================================================================
set -euo pipefail

echo "=== 1. PM2 Process Status ==="
pm2 list || true

echo ""
echo "=== 2. Backend Health Checks (localhost:5000) ==="
curl -fsS http://127.0.0.1:5000/api/health/all && echo ""
echo ""
echo "=== 3. Judge0 Health Check ==="
curl -fsS http://127.0.0.1:5000/api/health/judge0 && echo ""

echo ""
echo "=== 4. Live Judge0 C/Python Smoke Test ==="
JUDGE0_RESP="$(curl -fsS -X POST "http://127.0.0.1:2358/submissions?base64_encoded=false&wait=true" \
  -H "Content-Type: application/json" \
  -d '{"source_code":"print(6 * 7)","language_id":71}')"
echo "${JUDGE0_RESP}"
if ! echo "${JUDGE0_RESP}" | grep -q '"stdout":"42'; then
  echo "WARNING: Judge0 smoke test did not return stdout=42 (if cgroup v2 error appears, see scripts/college-server/README.md)."
fi

echo ""
echo "=== 5. Nginx Same-Origin Reverse Proxy Check ==="
curl -fsS http://127.0.0.1/api/test && echo ""
curl -fsS -o /dev/null -w "Frontend HTTP status: %{http_code}\n" http://127.0.0.1/

echo ""
echo "=== 6. Docker Sandbox Images ==="
docker images | grep "exam-" || echo "No exam-* images found!"
