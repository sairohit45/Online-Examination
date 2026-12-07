/**
 * backend/utils/feedbackTable.js
 * Shared DDL and idempotent table initializer for student feedback submissions.
 */
'use strict';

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

async function ensureStudentFeedbackTable(db) {
  if (!db || typeof db.query !== 'function') {
    throw new TypeError('Database client with query() is required');
  }
  let pending = readyByDb.get(db);
  if (!pending) {
    pending = Promise.resolve()
      .then(() => db.query(FEEDBACK_TABLE_DDL))
      .catch((err) => {
        readyByDb.delete(db);
        throw err;
      });
    readyByDb.set(db, pending);
  }
  return pending;
}

module.exports = {
  FEEDBACK_TABLE_DDL,
  ensureStudentFeedbackTable,
};
