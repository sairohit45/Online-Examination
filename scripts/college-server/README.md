# College Ubuntu Server Deployment Runbook

This guide continues the deployment on your college Ubuntu server (`22.04` / `24.04` LTS) with:
- **Local MySQL 8.0** (`DB_HOST=127.0.0.1`, `DB_SSL=false`)
- **Self-hosted Judge0 CE** (`127.0.0.1:2358`) for C, C++, Java, Python, and JavaScript
- **Docker AI/ML sandboxes** (`EXECUTION_STRATEGY=docker`) + `backend/ml-venv` Python environment
- **Same-origin Nginx reverse proxy** (`VITE_SAME_ORIGIN_API=true`) serving the React app + `/api/` + `/executions/`

---

## 1. Copy the Project to the College Ubuntu Server

From Windows (PowerShell), copy the repo to the server (replace `ubuntu@172.30.4.5` with your server username/IP):

```powershell
scp -r c:\Users\Student\Downloads\Online-Examination\Online-Examination ubuntu@172.30.4.5:~/Online-Examination
```

Then SSH into the Ubuntu server and strip any Windows CRLF line endings from shell scripts:

```bash
ssh ubuntu@172.30.4.5
cd ~/Online-Examination
sed -i 's/\r$//' build-docker-runtimes.sh backend/install_ml_deps.sh scripts/college-server/*.sh
chmod +x build-docker-runtimes.sh scripts/college-server/*.sh
```

---

## 2. Run the Automated Setup Script

```bash
sudo ./scripts/college-server/setup-college-ubuntu.sh
```

What this script does automatically:
1. Installs Node.js 20 LTS, PM2, Nginx, MySQL 8.0, Python 3 + `venv`, and Docker + Compose.
2. Creates local MySQL database `exam_db` and user `exam_user` (if `backend/.env` does not already exist) and runs `node backend/mysql/bootstrap_college_db.js`.
3. Installs backend dependencies and creates `backend/ml-venv` (`node backend/install_ml_deps.js`).
4. Starts self-hosted Judge0 CE via `docker/judge0/docker-compose.judge0.yml` on `127.0.0.1:2358`.
5. Builds all 9 `exam-*-runtime:latest` Docker images via `./build-docker-runtimes.sh`.
6. Builds the React frontend with `VITE_SAME_ORIGIN_API=true` (from `.env.college.example`), publishes `dist/` to `/var/www/exam-portal`, and activates `docker/nginx/college-ubuntu-http.conf`.
7. Starts `exam-backend` in PM2 (`backend/ecosystem.config.js`) and configures startup on reboot.

---

## 3. Verify All Services

```bash
./scripts/college-server/verify-college-server.sh
```

You should see:
- `GET http://127.0.0.1:5000/api/health/all` -> `"overall": "ok"`
- `GET http://127.0.0.1:5000/api/health/judge0` -> `"status": "ok"`
- `POST http://127.0.0.1:2358/submissions?base64_encoded=false&wait=true` -> `"stdout": "42\n"`
- `http://127.0.0.1/api/test` -> `{"message":"API is working ✅"}`

### Important Note for Ubuntu 22.04 / 24.04 (cgroups v2 & Judge0 Isolate)

Judge0 CE `1.13.1` uses `isolate`, which on newer Ubuntu kernels (cgroups v2) may fail with `Cannot find cgroup` or `box-init` errors during the smoke test. If you see that in step 4 of `verify-college-server.sh`:

1. Edit `/etc/default/grub` and add `systemd.unified_cgroup_hierarchy=0` to `GRUB_CMDLINE_LINUX`:
   ```bash
   sudo sed -i 's/GRUB_CMDLINE_LINUX="/GRUB_CMDLINE_LINUX="systemd.unified_cgroup_hierarchy=0 /' /etc/default/grub
   sudo update-grub
   sudo reboot
   ```
2. After reboot, re-run `./scripts/college-server/verify-college-server.sh`.

---

## 4. (Optional) Enable HTTPS with a College Domain

Once your domain (e.g., `exams.gnits.ac.in`) points to the server's IP:

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d exams.yourcollege.edu.in
```

Also add `https://exams.yourcollege.edu.in` to `FRONTEND_URL` in `backend/.env` and run `pm2 restart exam-backend`.

---

## 5. Auto-Deploy When Pushing to GitHub

Because `172.30.4.5` is on a private college LAN (not directly reachable by GitHub webhooks), you can enable automatic pull & redeploy via `scripts/college-server/deploy-update.sh` (using `cron` every 2 minutes):

1. Cache GitHub credentials once (`git config --global credential.helper store` and run `git pull origin main` once) and allow `server3` to update `/var/www/exam-portal` without `sudo`:
   ```bash
   sudo chown -R server3:www-data /var/www/exam-portal
   ```
2. Add a cron job for `server3`:
   ```bash
   (crontab -l 2>/dev/null; echo "*/2 * * * * /home/server3/Online-Examination/scripts/college-server/deploy-update.sh") | crontab -
   ```
3. Check deploy logs anytime:
   ```bash
   tail -f ~/Online-Examination/backend/logs/auto-deploy.log
   ```

---

## 6. Manual / Step-by-Step Commands (If Needed)

- **Re-run MySQL schema bootstrap only**:
  ```bash
  cd ~/Online-Examination/backend
  node mysql/bootstrap_college_db.js
  ```
- **Check backend logs**:
  ```bash
  pm2 logs exam-backend
  ```
- **Restart Judge0 CE**:
  ```bash
  docker compose -f docker/judge0/docker-compose.judge0.yml restart
  ```
- **Rebuild frontend after `.env` or UI edits**:
  ```bash
  cd ~/Online-Examination
  npm run build
  sudo rm -rf /var/www/exam-portal/*
  sudo cp -r dist/* /var/www/exam-portal/
  ```
