/**
 * backend/services/learningExecutionBridge.js
 * Reuses existing Judge0 CE (coding.js) and isolated ML/CVPR/RL sandbox (executionEngine.js)
 * for Learning Hub coding problems & topic code examples. Zero duplicated execution engines.
 */
'use strict';

const db = require('../config/db');
const { runJudge0, LANG_MAP, outputsMatch } = require('../routes/coding');
const { executeCode } = require('./executionEngine');
const { enqueue } = require('./executionQueue');

const MAX_CODE_BYTES = 64 * 1024;
const MAX_STDIN_BYTES = 32 * 1024;

async function executeSingleInput({ code, language, stdin = '', engine = 'judge0', mlDomain = 'ML', actorKey = 'guest' }) {
  if (!code || !language) {
    return { error: true, statusCode: 400, message: 'code and language are required' };
  }
  if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
    return { error: true, statusCode: 400, message: 'Code exceeds 64 KB limit.' };
  }
  if (stdin && Buffer.byteLength(String(stdin), 'utf8') > MAX_STDIN_BYTES) {
    return { error: true, statusCode: 400, message: 'Standard input exceeds 32 KB limit.' };
  }

  const lang = String(language).toLowerCase();

  if (engine === 'ml_sandbox' && lang === 'python') {
    const queued = await enqueue({
      studentId: actorKey,
      task: () =>
        executeCode({
          code,
          language: 'python',
          domain: mlDomain || 'ML',
          stdin,
          datasets: [],
        }),
    });
    if (queued?.error) {
      return { error: true, statusCode: 429, message: queued.message || 'Execution throttled' };
    }
    return {
      error: false,
      stdout: queued.stdout || '',
      stderr: queued.stderr || '',
      compileError: queued.compileError || '',
      statusDesc: queued.status || 'Completed',
      graphs: queued.graphs || [],
      images: queued.images || [],
      metrics: queued.metrics || {},
    };
  }

  const langId = LANG_MAP[lang];
  if (!langId) {
    return { error: true, statusCode: 400, message: `Unsupported execution language: ${language}` };
  }

  const res = await runJudge0(code, langId, stdin);
  return {
    error: false,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    compileError: res.compileError || '',
    statusId: res.statusId || 0,
    statusDesc: res.statusDesc || 'Completed',
    graphs: [],
    images: [],
    metrics: {},
  };
}

/**
 * Evaluates a submitted coding solution against sample (run) or sample + hidden (submit) test cases
 * and records real progress/attempts for signed-in students cleanly.
 */
async function evaluateCodingProblem({
  codingProblemId,
  language,
  code,
  isSubmit = false,
  studentRoll = null,
  studentId = null,
}) {
  const [probRows] = await db.query(
    `SELECT id, subject_id, topic_id, execution_engine, ml_domain, title
     FROM learning_coding_problems WHERE id = ? LIMIT 1`,
    [codingProblemId]
  );
  if (!probRows.length) {
    return { error: true, statusCode: 404, message: 'Coding problem not found' };
  }
  const problem = probRows[0];

  const [tcRows] = await db.query(
    `SELECT id, is_hidden, input_data, expected_output
     FROM learning_coding_test_cases
     WHERE coding_problem_id = ? ${isSubmit ? '' : 'AND is_hidden = 0'}
     ORDER BY is_hidden ASC, display_order ASC`,
    [codingProblemId]
  );

  const cases = tcRows.length
    ? tcRows
    : [{ id: 0, is_hidden: 0, input_data: '', expected_output: '' }];

  const results = [];
  let passed = 0;
  let halted = false;

  for (let i = 0; i < cases.length; i += 1) {
    if (halted) break;
    const tc = cases[i];
    const exec = await executeSingleInput({
      code,
      language,
      stdin: tc.input_data || '',
      engine: problem.execution_engine,
      mlDomain: problem.ml_domain || 'ML',
      actorKey: studentRoll || 'learning_guest',
    });

    if (exec.error) {
      return exec;
    }

    const hasCompileErr = Boolean(exec.compileError);
    const hasRuntimeErr =
      Boolean(exec.stderr) ||
      exec.statusDesc === 'SECURITY_BLOCKED' ||
      (exec.statusId > 3 && exec.statusId !== 4);

    let tcPassed = false;
    let tcStatus = 'Accepted';

    if (hasCompileErr) {
      tcStatus = 'Compilation Error';
      halted = true;
    } else if (exec.statusId === 5) {
      tcStatus = 'Time Limit Exceeded';
      halted = true;
    } else if (hasRuntimeErr) {
      tcStatus = exec.statusDesc === 'SECURITY_BLOCKED' ? 'Security Blocked' : 'Runtime Error';
      halted = true;
    } else {
      const expected = String(tc.expected_output || '');
      tcPassed = expected.trim().length === 0 || outputsMatch(exec.stdout, expected);
      tcStatus = tcPassed ? 'Accepted' : 'Wrong Answer';
      if (tcPassed) passed += 1;
    }

    const isHidden = Boolean(tc.is_hidden);
    results.push({
      testCase: i + 1,
      isHidden,
      status: tcStatus,
      passed: tcPassed,
      input: isHidden ? '(hidden)' : tc.input_data || '',
      expectedOutput: isHidden ? '(hidden)' : tc.expected_output || '',
      actualOutput: isHidden && !tcPassed ? '(hidden)' : exec.stdout || '',
      compileError: exec.compileError || '',
      stderr: exec.stderr || '',
      graphs: exec.graphs || [],
      images: exec.images || [],
      metrics: exec.metrics || {},
    });
  }

  const total = cases.length;
  const allPassed = passed === total && !halted;
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
  const verdict = allPassed ? 'Accepted' : results[results.length - 1]?.status || 'Wrong Answer';

  if (studentRoll) {
    await db.query(
      `INSERT INTO learning_coding_submissions
        (coding_problem_id, subject_id, topic_id, student_roll, student_id, language, source_code, verdict, passed_cases, total_cases, score_pct, is_submit)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        problem.id,
        problem.subject_id,
        problem.topic_id,
        studentRoll,
        studentId || null,
        String(language || 'python').toLowerCase(),
        String(code || '').slice(0, 64000),
        verdict,
        passed,
        total,
        pct,
        isSubmit ? 1 : 0,
      ]
    ).catch(() => {});

    await db.query(
      `INSERT INTO learning_practice_attempts
        (student_roll, student_id, subject_id, topic_id, attempt_mode, coding_problem_id,
         submitted_answer, is_correct, score, max_score)
       VALUES (?, ?, ?, ?, 'coding', ?, ?, ?, ?, ?)`,
      [
        studentRoll,
        studentId || null,
        problem.subject_id,
        problem.topic_id,
        problem.id,
        code.slice(0, 12000),
        allPassed ? 1 : 0,
        passed,
        total,
      ]
    );

    const assessedFlag = isSubmit ? 1 : 0;

    await db.query(
      `INSERT INTO learning_student_progress
        (student_roll, student_id, subject_id, topic_id, is_practiced, practiced_at, is_assessed, assessed_at, assessment_best_pct)
       VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP, ?, IF(? = 1, CURRENT_TIMESTAMP, NULL), IF(? = 1, ?, NULL))
       ON DUPLICATE KEY UPDATE
         is_practiced = 1,
         practiced_at = COALESCE(practiced_at, CURRENT_TIMESTAMP),
         is_assessed = GREATEST(is_assessed, ?),
         assessed_at = IF(? = 1 AND assessed_at IS NULL, CURRENT_TIMESTAMP, assessed_at),
         assessment_best_pct = IF(? = 1, GREATEST(COALESCE(assessment_best_pct, 0), ?), assessment_best_pct),
         is_mastered = IF(
           ? = 1 AND is_read = 1 AND GREATEST(COALESCE(assessment_best_pct, 0), ?) >= 80,
           1,
           is_mastered
         ),
         mastered_at = IF(
           ? = 1 AND is_read = 1 AND GREATEST(COALESCE(assessment_best_pct, 0), ?) >= 80 AND mastered_at IS NULL,
           CURRENT_TIMESTAMP,
           mastered_at
         ),
         last_studied_at = CURRENT_TIMESTAMP`,
      [
        studentRoll,
        studentId || null,
        problem.subject_id,
        problem.topic_id,
        assessedFlag,
        assessedFlag,
        assessedFlag,
        pct,
        assessedFlag,
        assessedFlag,
        assessedFlag,
        pct,
        assessedFlag,
        pct,
        assessedFlag,
        pct,
      ]
    );
  }

  return {
    error: false,
    verdict: allPassed ? 'Accepted' : results[results.length - 1]?.status || 'Wrong Answer',
    passed,
    total,
    scorePct: pct,
    isSubmit,
    detailedResults: results,
  };
}

module.exports = {
  executeSingleInput,
  evaluateCodingProblem,
};
