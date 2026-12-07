/**
 * backend/utils/feedbackTable.js
 * Shared DDL, idempotent table initializer, and resilient MySQL + local fallback storage
 * for student feedback submissions.
 */
'use strict';

const fs = require('fs/promises');
const path = require('path');

const DEFAULT_FALLBACK_FILE = path.join(__dirname, '..', 'data', 'student_feedback.local.json');
const DB_TIMEOUT_MS = 4500;

const FEEDBACK_TABLE_DDL = `CREATE TABLE IF NOT EXISTS learning_student_feedback (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  roll_number  VARCHAR(64) NOT NULL,
  student_name VARCHAR(150) NOT NULL,
  department   VARCHAR(120) NOT NULL,
  year         VARCHAR(32) NOT NULL,
  section      VARCHAR(32) NOT NULL,
  message      TEXT NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_lsf_created (created_at),
  INDEX idx_lsf_roll (roll_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

const readyByDb = new WeakMap();
let localWriteQueue = Promise.resolve();

function isPlaceholderDbHost() {
  const host = String(process.env.DB_HOST || '').trim().toLowerCase();
  return host.includes('your-database-host');
}

function withDbTimeout(promise, ms = DB_TIMEOUT_MS) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Database operation timed out after ${ms}ms`);
      err.code = 'DB_TIMEOUT';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

async function ensureStudentFeedbackTable(db) {
  if (!db || typeof db.query !== 'function') {
    throw new TypeError('Database client with query() is required');
  }
  let pending = readyByDb.get(db);
  if (!pending) {
    pending = Promise.resolve()
      .then(() => withDbTimeout(db.query(FEEDBACK_TABLE_DDL)))
      .catch((err) => {
        readyByDb.delete(db);
        throw err;
      });
    readyByDb.set(db, pending);
  }
  return pending;
}

async function readLocalFeedback(filePath = DEFAULT_FALLBACK_FILE) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err?.code === 'ENOENT') return [];
    return [];
  }
}

async function writeLocalFeedback(items, filePath = DEFAULT_FALLBACK_FILE) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(items, null, 2), 'utf8');
}

function runSerializedLocal(task) {
  const next = localWriteQueue.then(task, task);
  localWriteQueue = next.catch(() => {});
  return next;
}

async function saveStudentFeedback(db, payload, options = {}) {
  const fallbackFile = options.fallbackFile || DEFAULT_FALLBACK_FILE;
  const record = {
    rollNumber: String(payload.rollNumber || '').slice(0, 64),
    studentName: String(payload.studentName || '').slice(0, 150),
    department: String(payload.department || '').slice(0, 120),
    year: String(payload.year || '').slice(0, 32),
    section: String(payload.section || '').slice(0, 32),
    message: String(payload.message || '').slice(0, 4000),
  };

  if (db && !isPlaceholderDbHost()) {
    try {
      await ensureStudentFeedbackTable(db);
      const [result] = await withDbTimeout(
        db.query(
          `INSERT INTO learning_student_feedback (roll_number, student_name, department, year, section, message)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            record.rollNumber,
            record.studentName,
            record.department,
            record.year,
            record.section,
            record.message,
          ]
        )
      );
      return { id: result?.insertId || null, storage: 'mysql' };
    } catch (err) {
      console.warn('[feedbackTable] MySQL unavailable, falling back to local store:', err.message);
    }
  }

  return runSerializedLocal(async () => {
    const existing = await readLocalFeedback(fallbackFile);
    const nextId = existing.reduce((max, item) => Math.max(max, Number(item?.id) || 0), 0) + 1;
    const entry = {
      id: nextId,
      ...record,
      createdAt: new Date().toISOString(),
    };
    await writeLocalFeedback([entry, ...existing].slice(0, 500), fallbackFile);
    return { id: nextId, storage: 'local' };
  });
}

async function listStudentFeedback(db, options = {}) {
  const fallbackFile = options.fallbackFile || DEFAULT_FALLBACK_FILE;
  const localRows = await readLocalFeedback(fallbackFile);

  let dbRows = [];
  if (db && !isPlaceholderDbHost()) {
    try {
      await ensureStudentFeedbackTable(db);
      const [rows] = await withDbTimeout(
        db.query(
          `SELECT id,
                  roll_number AS rollNumber,
                  student_name AS studentName,
                  department,
                  year,
                  section,
                  message,
                  created_at AS createdAt
           FROM learning_student_feedback
           ORDER BY created_at DESC, id DESC
           LIMIT 500`
        )
      );
      dbRows = Array.isArray(rows) ? rows : [];
    } catch (err) {
      console.warn('[feedbackTable] MySQL list unavailable, serving local store:', err.message);
    }
  }

  if (dbRows.length === 0) return localRows;
  if (localRows.length === 0) return dbRows;

  // When both sources contain entries (e.g. submitted offline earlier and later connected to DB), merge cleanly.
  const combined = [...dbRows, ...localRows];
  combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return combined.slice(0, 500);
}

async function deleteStudentFeedback(db, id, options = {}) {
  const fallbackFile = options.fallbackFile || DEFAULT_FALLBACK_FILE;
  let deleted = false;

  if (db && !isPlaceholderDbHost()) {
    try {
      await ensureStudentFeedbackTable(db);
      const [result] = await withDbTimeout(
        db.query('DELETE FROM learning_student_feedback WHERE id = ?', [id])
      );
      if (result && result.affectedRows > 0) {
        deleted = true;
      }
    } catch (err) {
      console.warn('[feedbackTable] MySQL delete unavailable, checking local store:', err.message);
    }
  }

  const deletedLocal = await runSerializedLocal(async () => {
    const existing = await readLocalFeedback(fallbackFile);
    const filtered = existing.filter((item) => Number(item?.id) !== Number(id));
    if (filtered.length === existing.length) return false;
    await writeLocalFeedback(filtered, fallbackFile);
    return true;
  });

  return deleted || deletedLocal;
}

module.exports = {
  FEEDBACK_TABLE_DDL,
  ensureStudentFeedbackTable,
  saveStudentFeedback,
  listStudentFeedback,
  deleteStudentFeedback,
};
