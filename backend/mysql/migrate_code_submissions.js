// Idempotent migration for code_submissions:
// Ensures required columns exist so /submissions INSERT never fails silently.
const db = require('../config/db');
const { reconcileSubmissionCounts } = require('../utils/codingTestCases');
const { rescoreStoredAptitudeSubmissions } = require('../utils/codingExamScoring');

async function ensureColumn(table, column, ddl) {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1`,
    [table, column]
  );
  if (rows.length === 0) {
    console.log(`[migrate_code_submissions] Adding ${table}.${column}`);
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

async function ensureColumnType(table, column, expectedType, alterDDL) {
  const [rows] = await db.query(
    `SELECT DATA_TYPE FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1`,
    [table, column]
  );
  if (rows.length > 0 && rows[0].DATA_TYPE.toLowerCase() !== expectedType.toLowerCase()) {
    console.log(`[migrate_code_submissions] Converting ${table}.${column} to ${expectedType}`);
    try { await db.query(`ALTER TABLE ${table} MODIFY COLUMN ${alterDDL}`); }
    catch (e) { console.error(`[migrate_code_submissions] MODIFY ${column} failed:`, e.message); }
  }
}

async function migrate() {
  try {
    // Check the table exists at all
    const [tbl] = await db.query(
      `SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='code_submissions' LIMIT 1`
    );
    if (tbl.length === 0) {
      console.log('[migrate_code_submissions] code_submissions table not found — skipping.');
      return;
    }

    // exam_id must be VARCHAR because we now use composite string keys
    await ensureColumnType('code_submissions', 'exam_id', 'varchar', 'exam_id VARCHAR(100) NULL');

    await ensureColumn('code_submissions', 'tab_switched', 'tab_switched TINYINT(1) NOT NULL DEFAULT 0');
    await ensureColumn('code_submissions', 'stdout',       'stdout MEDIUMTEXT NULL');
    await ensureColumn('code_submissions', 'stderr',       'stderr MEDIUMTEXT NULL');
    await ensureColumn('code_submissions', 'passed_test_cases', 'passed_test_cases INT NOT NULL DEFAULT 0');
    await ensureColumn('code_submissions', 'total_test_cases',  'total_test_cases INT NOT NULL DEFAULT 0');
    await ensureColumn('code_submissions', 'execution_time',    'execution_time FLOAT NOT NULL DEFAULT 0');
    await ensureColumn('code_submissions', 'memory',            'memory INT NOT NULL DEFAULT 0');
    await ensureColumn('code_submissions', 'created_at',        'created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP');

    await reconcileHistoricalSubmissionCounts();

    console.log('[migrate_code_submissions] OK');
  } catch (e) {
    console.error('[migrate_code_submissions] failed:', e.message);
  }
}

/**
 * Reconciles legacy/inflated passed_test_cases and total_test_cases stored in
 * code_submissions for exam submissions (exam_id IS NOT NULL) against each
 * question's deduplicated visible + hidden test-case total.
 */
async function reconcileHistoricalSubmissionCounts() {
  try {
    const [qTbl] = await db.query(
      `SELECT 1 FROM information_schema.tables
       WHERE table_schema = DATABASE() AND table_name = 'questions' LIMIT 1`
    );
    if (qTbl.length === 0) return;

    const [rows] = await db.query(
      `SELECT cs.id, cs.exam_id, cs.status, cs.score,
              cs.passed_test_cases, cs.total_test_cases,
              q.question AS question_json
       FROM code_submissions cs
       JOIN questions q ON q.id = cs.question_id
       WHERE cs.exam_id IS NOT NULL AND cs.exam_id <> ''`
    );

    let updated = 0;
    for (const row of rows) {
      const reconciled = reconcileSubmissionCounts(row, row.question_json);
      if (
        Number(reconciled.passed_test_cases) !== Number(row.passed_test_cases) ||
        Number(reconciled.total_test_cases) !== Number(row.total_test_cases)
      ) {
        await db.query(
          `UPDATE code_submissions
           SET passed_test_cases = ?, total_test_cases = ?
           WHERE id = ?`,
          [reconciled.passed_test_cases, reconciled.total_test_cases, row.id]
        );
        updated += 1;
      }
    }

    if (updated > 0) {
      console.log(`[migrate_code_submissions] Reconciled test-case counts on ${updated} exam submission(s).`);
    }

    const aptRescore = await rescoreStoredAptitudeSubmissions(db);
    if (aptRescore.updatedCount > 0) {
      console.log(`[migrate_code_submissions] Re-graded ${aptRescore.updatedCount} historical aptitude submission(s).`);
    }
  } catch (e) {
    console.error('[migrate_code_submissions] historical reconciliation failed:', e.message);
  }
}

module.exports = { migrate };
