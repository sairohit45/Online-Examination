'use strict';

const os = require('os');
const { Worker } = require('worker_threads');

const BCRYPT_PATH = require.resolve('bcryptjs');
const POOL_SIZE = Math.min(4, Math.max(2, Math.floor((os.cpus()?.length || 4) / 4)));
const WORKER_CODE = `
const { parentPort, workerData } = require('worker_threads');
const bcrypt = require(workerData.bcryptPath);
let idleTimer = null;
function bumpIdle() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => process.exit(0), 30000);
}
bumpIdle();
parentPort.on('message', async ({ id, password, hash }) => {
  bumpIdle();
  try {
    const match = await bcrypt.compare(password, hash);
    parentPort.postMessage({ id, match });
  } catch (err) {
    parentPort.postMessage({ id, error: err && err.message ? err.message : 'compare failed' });
  }
});
`;

const workers = [];
const pending = new Map();
let nextId = 1;
let rr = 0;

function spawnWorker() {
  const w = new Worker(WORKER_CODE, {
    eval: true,
    workerData: { bcryptPath: BCRYPT_PATH },
  });
  w.unref();
  const cleanupWorker = (errMsg) => {
    const idx = workers.indexOf(w);
    if (idx !== -1) workers.splice(idx, 1);
    for (const [id, cb] of pending) {
      if (cb.worker === w) {
        pending.delete(id);
        cb.reject(new Error(errMsg));
      }
    }
  };
  w.on('message', ({ id, match, error }) => {
    const cb = pending.get(id);
    if (!cb) return;
    pending.delete(id);
    if (error) cb.reject(new Error(error));
    else cb.resolve(Boolean(match));
  });
  w.on('error', (err) => cleanupWorker(err?.message || 'Worker error'));
  w.on('exit', (code) => cleanupWorker(`Worker exited with code ${code}`));
  return w;
}

/**
 * Verifies a bcrypt password hash in a background worker_threads pool so
 * concurrent student logins do not block the main Express event loop.
 */
function verifyPassword(password, hash) {
  if (!password || !hash) return Promise.resolve(false);
  try {
    while (workers.length < POOL_SIZE) {
      workers.push(spawnWorker());
    }
    const w = workers[rr % workers.length];
    rr = (rr + 1) % workers.length;
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, worker: w });
      w.postMessage({ id, password, hash });
    });
  } catch {
    const bcrypt = require('bcryptjs');
    return bcrypt.compare(password, hash);
  }
}

async function shutdownPasswordPool() {
  const active = workers.splice(0, workers.length);
  await Promise.all(active.map((w) => w.terminate().catch(() => {})));
}

module.exports = { verifyPassword, shutdownPasswordPool };
