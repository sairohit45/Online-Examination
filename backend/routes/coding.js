/**
 * backend/routes/coding.js
 * Full-stack coding platform router: run-code, submit-code,
 * leaderboard, submission history, and custom-input.
 *
 * Mounted at:  /api/coding
 */
'use strict';
const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const db      = require('../config/db');
const authMiddleware = require('../middleware/auth');
const {
  buildExamQuestionsFromRows,
  getAssignedQuestionsForExam,
  normalizeEffectiveAptitudeQuestion,
  gradeAptitudeResponse,
  reconcileAptitudeSubmission,
} = require('../utils/codingExamScoring');
const {
  normalizeLines,
  outputsMatch,
  resolveTestCases,
  parseQuestionMeta,
  reconcileSubmissionCounts,
} = require('../utils/codingTestCases');
const { submitJudge0 } = require('../utils/judge0Client');
const {
  normalizeDepartment,
  isSuperDept,
  submissionBelongsToDepartment,
  buildStudentLookup,
  resolveSubmissionStudent,
  submissionMatchesContext,
} = require('../utils/studentContextFilters');
const { isMasterRoll } = require('../utils/masterStudent');
const {
  scoreQuestion,
  getOptions,
  resolveCorrectIndex,
  getAcceptedAnswers,
  studentAnswerIndexes,
} = require('../utils/quizScoring');

// ─────────────────────────────────────────────────────────────────
// CONSTANTS  –  Judge0 CE (official community server, no API key!)
// ─────────────────────────────────────────────────────────────────
// Judge0 language IDs — https://ce.judge0.com/languages
const LANG_MAP = {
  python : 71,  // Python 3.8.1
  java   : 62,  // Java 13
  cpp    : 54,  // C++ (GCC 9.2)
  c      : 50,  // C (GCC 9.2)
  data_structures_c: 50, // Data Structures Using C (GCC 9.2)
  js     : 63,  // Node.js 12
};

const MAX_CODE_BYTES = 64 * 1024;  // 64 KB code size guard
const CPU_TIME_LIMIT  = 5;         // seconds
const WALL_TIME_LIMIT = 10;        // seconds

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────

async function fetchStudentLookupMap() {
  const [studentRows] = await db.query(
    'SELECT id, roll_number, full_name, department, section, year, semester FROM students'
  );
  return buildStudentLookup(studentRows);
}

async function fetchQuestionDepartmentsByIds(questionIds = []) {
  const ids = [...new Set(questionIds.map((id) => Number(id)).filter((n) => Number.isInteger(n) && n > 0))];
  const map = new Map();
  if (ids.length === 0) return map;
  const [rows] = await db.query('SELECT id, department FROM questions WHERE id IN (?)', [ids]);
  for (const row of rows || []) {
    map.set(Number(row.id), row.department || null);
  }
  return map;
}

function safeReconcileSubmissionCounts(sub, questionRaw) {
  try {
    return reconcileSubmissionCounts(sub, questionRaw);
  } catch {
    return sub;
  }
}

/** Call Judge0 CE community server (no API key needed) */
async function runJudge0(sourceCode, langId, stdin) {
  if (langId === 62) {
    // ── Java Execution: Judge0 CE requires the main class to be 'Main' ──
    // Since the frontend enforces 'public class Solution', we dynamically rename it 
    // to 'public class Main' behind the scenes to satisfy Judge0's compiler requirements.
    sourceCode = sourceCode.replace(/public\s+class\s+[A-Za-z0-9_]+/g, 'public class Main');
  }

  // ── Execute via Judge0 CE ──
  const body = {
    source_code     : sourceCode,
    language_id     : langId,
    stdin           : stdin || '',
    cpu_time_limit  : CPU_TIME_LIMIT,
    wall_time_limit : WALL_TIME_LIMIT,
  };

  const data = await submitJudge0(body);
  // Judge0 response: { stdout, stderr, compile_output, status: { id, description } }
  return {
    stdout       : (data.stdout || '').trimEnd(),
    stderr       : data.stderr || '',
    compileError : data.compile_output || '',
    statusId     : data.status?.id || 0,
    statusDesc   : data.status?.description || 'Unknown',
  };
}

// ─────────────────────────────────────────────────────────────────
// 1.  RUN / SUBMIT CODE
//     POST /api/coding/run-code and POST /api/execute
//
//  Body: { code, source_code, language, language_id, questionId, isSubmit=false,
//          includeHidden=false, studentId?, examId?, customInput?, stdin? }
// ─────────────────────────────────────────────────────────────────

function normalizeRunPayload(body = {}) {
  const normalized = {
    code: body.code || body.source_code || '',
    language: body.language || '',
    questionId: body.questionId || null,
    isSubmit: Boolean(body.isSubmit),
    includeHidden: Boolean(body.includeHidden),
    studentId: body.studentId || null,
    examId: body.examId || null,
    customInput: body.customInput ?? body.stdin ?? null,
  };

  // resolve language string if only language_id is given (legacy support)
  if (!normalized.language && body.language_id) {
    const legacyMap = { 71: 'python', 62: 'java', 54: 'cpp', 50: 'c', 63: 'js' };
    normalized.language = legacyMap[Number(body.language_id)] || '';
  }

  return normalized;
}

async function runCodeHandler(req, res) {
  try {
    const payload = normalizeRunPayload(req.body);
    const { code, language, questionId, isSubmit, includeHidden, customInput, studentId, examId } = payload;

    if (!code || !language) {
      return res.status(400).json({ error: 'code and language are required' });
    }

    if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
      return res.status(400).json({ error: 'Code exceeds 64 KB limit.' });
    }

    if (customInput && Buffer.byteLength(String(customInput), 'utf8') > 32 * 1024) {
      return res.status(400).json({ error: 'Standard input exceeds 32 KB limit.' });
    }

    const lang   = language.toLowerCase();
    const langId = LANG_MAP[lang];
    if (!langId) {
      return res.status(400).json({ error: `Unsupported language: ${language}` });
    }

    // ── Custom / Run mode (no questionId supplied) ──
    if ((customInput !== null && customInput !== undefined) || !questionId) {
      const data = await runJudge0(code, langId, customInput || '');
      return res.json({
        customMode   : true,
        stdout       : data.stdout       || '',
        stderr       : data.stderr       || '',
        compileError : data.compileError || '',
        time         : '0',
        memory       : '0',
        status       : data.statusDesc,
      });
    }

    // ── Normal test-case mode (requires questionId)
    const [rows] = await db.query(
      'SELECT question FROM questions WHERE id = ?',
      [questionId]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Question not found' });
    }

    let questionData = {};
    try { questionData = JSON.parse(rows[0].question); } catch { /**/ }

    const testCases = resolveTestCases(questionData, isSubmit, includeHidden);
    const total     = testCases.length;

    let passed            = 0;
    let score             = 0;
    let totalScore        = 0;
    let isExecutionHalted = false;
    const detailedResults = [];
    let totalTime         = 0;
    let maxMemory         = 0;

    for (let i = 0; i < testCases.length; i++) {
      if (isExecutionHalted) break;

      const tc     = testCases[i];
      const weight = tc.weight || 1;
      totalScore  += weight;

      let data;
      try {
        data = await runJudge0(code, langId, tc.input || '');
      } catch (fetchErr) {
        detailedResults.push({
          testCase      : i + 1,
          status        : 'API Error',
          passed        : false,
          error         : fetchErr.message,
          input         : tc.input  || '',
          expectedOutput: tc.output || '',
          actualOutput  : '',
          isHidden      : !!tc.isHidden,
        });
        isExecutionHalted = true;
        break;
      }

      const compilerError = data.compileError || '';
      const runtimeError  = data.stderr       || '';
      const stdout        = data.stdout        || '';
      const statusId      = data.statusId      || 0;

      // ── Error classification (Judge0 status IDs) ──
      let displayStatus = 'Accepted';
      let currentPass   = false;

      if (statusId === 5) {
        displayStatus     = 'Time Limit Exceeded';
        isExecutionHalted = true;
      } else if (compilerError) {
        displayStatus     = 'Compilation Error';
        isExecutionHalted = true;
      } else if (runtimeError || (statusId > 3 && statusId !== 4)) {
        displayStatus     = 'Runtime Error';
        isExecutionHalted = true;
      } else {
        // ── Strict multi-line normalised comparison ──
        const hasExpected = (tc.output || '').trim().length > 0;
        if (!hasExpected || outputsMatch(stdout, tc.output)) {
          currentPass   = true;
          displayStatus = 'Accepted';
          passed++;
          score += weight;
        } else {
          displayStatus = 'Wrong Answer';
        }
      }

      detailedResults.push({
        testCase      : i + 1,
        status        : displayStatus,
        passed        : currentPass,
        input         : tc.isHidden ? '(hidden)' : (tc.input  || ''),
        expectedOutput: tc.isHidden ? '(hidden)' : (tc.output || ''),
        actualOutput  : tc.isHidden ? (currentPass ? 'Passed (hidden)' : '(hidden)') : stdout,
        compileError  : compilerError,
        runtimeError  : runtimeError,
        time          : '0',
        memory        : 0,
        weight,
        isHidden      : !!tc.isHidden,
      });
    }

    const finalResult = (passed === total && !isExecutionHalted)
      ? 'Accepted'
      : (isExecutionHalted
          ? detailedResults[detailedResults.length - 1]?.status || 'Error'
          : 'Wrong Answer');

    return res.json({
      success       : true,
      passed,
      total,
      score,
      totalScore,
      result        : finalResult,
      execTime      : totalTime.toFixed(3).toString(), // Ensure string for consistency
      memory        : maxMemory,
      detailedResults,
    });

  } catch (err) {
    console.error('[coding/run-code]', err);
    return res.status(500).json({ error: err.message });
  }
}

router.post('/run-code', runCodeHandler);
router.post('/execute', runCodeHandler);

// ── POST /api/coding/submissions ──
function evaluateCodeFlow(code = '', language = 'java', questionSubject = '') {
  if (!code || code.trim().length === 0) return 0;
  const lines = code.split('\n').filter(l => l.trim().length > 0);
  if (lines.length < 3) return 10;

  let score = 0;
  const lang = String(language).toLowerCase();
  const codeLower = code.toLowerCase();

  if (lang.includes('java')) {
    if (codeLower.includes('class ')) score += 15;
    if (codeLower.includes('extends ') || codeLower.includes('implements ')) score += 10;
    if (codeLower.includes('public static void main') || codeLower.includes('void ') || codeLower.includes('int ')) score += 10;
  } else if (lang.includes('python')) {
    if (codeLower.includes('def ')) score += 15;
    if (codeLower.includes('class ')) score += 10;
    if (codeLower.includes('import ')) score += 10;
  } else {
    if (codeLower.includes('#include') || codeLower.includes('function') || codeLower.includes('class')) score += 15;
    if (codeLower.includes('int main') || codeLower.includes('void ') || codeLower.includes('def')) score += 15;
  }

  if (codeLower.includes('scanner') || codeLower.includes('cin') || codeLower.includes('input(') || codeLower.includes('sys.stdin')) score += 10;
  if (codeLower.includes('system.out.print') || codeLower.includes('cout') || codeLower.includes('print(') || codeLower.includes('console.log')) score += 10;
  if (codeLower.includes('for') || codeLower.includes('while') || codeLower.includes('if')) score += 15;
  
  const subj = (questionSubject || '').toLowerCase();
  if (subj.includes('inheritance') && (codeLower.includes('extends') || codeLower.includes('super'))) score += 15;
  else if (subj.includes('polymorphism') && (codeLower.includes('override') || codeLower.includes('@override') || codeLower.includes('virtual'))) score += 15;
  else if (lines.length >= 15) score += 15;
  else if (lines.length >= 8) score += 10;

  return Math.min(75, Math.max(15, score));
}

// Save submission result after frontend evaluation
router.post('/submissions', async (req, res) => {
  try {
    let { 
      studentId, questionId, examId, code, language, status, 
      passedTestCases, totalTestCases, score, executionTime, memory,
      tabSwitched, stdout, stderr
    } = req.body;

    if (studentId === undefined || studentId === null || String(studentId).trim() === '' || !questionId) {
      return res.status(400).json({ error: 'studentId and questionId are required' });
    }

    let finalScore = score || 0;
    const isAptitudeLang = String(language || '').trim().toLowerCase() === 'aptitude';
    if (!isAptitudeLang && finalScore < 100 && code) {
      const flowScore = evaluateCodeFlow(code, language, '');
      finalScore = Math.max(finalScore, flowScore);
    }

    let safePassed = Number(passedTestCases) || 0;
    let safeTotal = Number(totalTestCases) || 0;
    if (examId) {
      const [qRows] = await db.query('SELECT question FROM questions WHERE id = ? LIMIT 1', [questionId]);
      if (qRows.length > 0 && qRows[0].question) {
        const reconciled = reconcileSubmissionCounts(
          {
            exam_id: examId,
            status,
            score: finalScore,
            passed_test_cases: safePassed,
            total_test_cases: safeTotal,
          },
          qRows[0].question
        );
        safePassed = reconciled.passed_test_cases;
        safeTotal = reconciled.total_test_cases;
      }
    }

    // Check for existing best submission for this student/problem/exam
    const isMaster = parseInt(studentId) === 0;
    const [existing] = isMaster ? [[]] : await db.query(
      `SELECT id, score FROM code_submissions 
       WHERE student_id = ? AND question_id = ? AND (exam_id = ? OR (exam_id IS NULL AND ? IS NULL))`,
      [studentId, questionId, examId || null, examId || null]
    );

    if (!isMaster && existing.length > 0) {
      if (finalScore >= existing[0].score) {
        await db.query(
          `UPDATE code_submissions 
           SET code = ?, language = ?, status = ?, 
               passed_test_cases = ?, total_test_cases = ?, 
               score = ?, execution_time = ?, memory = ?, 
               tab_switched = ?, stdout = ?, stderr = ?,
               created_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [
            code, language, status, 
            safePassed, safeTotal, finalScore, 
            executionTime || 0, memory || 0,
            tabSwitched ? 1 : 0,
            stdout || null, stderr || null,
            existing[0].id
          ]
        );
        return res.json({ success: true, updated: true, submissionId: existing[0].id });
      } else {
        return res.json({ success: true, updated: false, message: 'Higher score already exists' });
      }
    }

    // New submission
    const [result] = await db.query(
      `INSERT INTO code_submissions 
        (student_id, question_id, exam_id, code, language, status, 
         passed_test_cases, total_test_cases, score, execution_time, memory, tab_switched, stdout, stderr) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId, questionId, examId || null, code, language, status, 
        safePassed, safeTotal, finalScore, 
        executionTime || 0, memory || 0,
        tabSwitched ? 1 : 0,
        stdout || null, stderr || null
      ]
    );

    res.json({ success: true, submissionId: result.insertId });
  } catch (err) {
    console.error('[coding/submissions/post]', err);
    res.status(500).json({ error: err.message });
  }
});

// Batch-grade and record multiple Aptitude (MCQ or Fill-in-the-Blank) answers inside a Coding Exam
router.post('/aptitude-submissions/bulk', async (req, res) => {
  try {
    const { studentId, examId, items, tabSwitched } = req.body || {};

    if (studentId === undefined || studentId === null || String(studentId).trim() === '') {
      return res.status(400).json({ error: 'studentId is required' });
    }
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'items array is required' });
    }
    if (items.length === 0) {
      return res.json({ success: true, results: [] });
    }

    // Deduplicate by questionId while keeping the last submitted answer for each question
    const dedupedByQuestion = new Map();
    for (const entry of items) {
      const qId = Number(entry?.questionId);
      if (Number.isFinite(qId) && qId > 0) {
        dedupedByQuestion.set(qId, entry?.answer ?? '');
      }
    }

    const questionIds = Array.from(dedupedByQuestion.keys());
    if (questionIds.length === 0) {
      return res.json({ success: true, results: [] });
    }

    const [qRows] = await db.query(
      `SELECT id, question, question_type, options, option_a, option_b, option_c, option_d,
              correct_answer_index, correct_option, accepted_answers
       FROM questions
       WHERE id IN (?)`,
      [questionIds]
    );
    const questionMap = new Map((qRows || []).map((row) => [Number(row.id), row]));

    const isMaster = parseInt(studentId, 10) === 0;
    const normalizedExamId = examId || null;
    const [existingRows] = !isMaster
      ? await db.query(
          `SELECT id, question_id
           FROM code_submissions
           WHERE student_id = ? AND question_id IN (?) AND (exam_id = ? OR (exam_id IS NULL AND ? IS NULL))
           ORDER BY id DESC`,
          [studentId, questionIds, normalizedExamId, normalizedExamId]
        )
      : [[]];

    const existingIdByQuestion = new Map();
    for (const row of existingRows || []) {
      const qId = Number(row.question_id);
      if (!existingIdByQuestion.has(qId)) {
        existingIdByQuestion.set(qId, row.id);
      }
    }

    const results = [];
    const inserts = [];
    const updates = [];
    const safeTabSwitched = tabSwitched ? 1 : 0;

    for (const [qId, answer] of dedupedByQuestion.entries()) {
      const qRow = questionMap.get(qId);
      if (!qRow) {
        results.push({ questionId: qId, passed: false, score: 0, status: 'Question not found', missing: true });
        continue;
      }

      const graded = gradeAptitudeResponse(qRow, answer);
      results.push({
        questionId: qId,
        passed: graded.passed,
        score: graded.score,
        status: graded.status,
      });

      const existingId = !isMaster ? existingIdByQuestion.get(qId) : null;
      if (existingId) {
        updates.push(
          db.query(
            `UPDATE code_submissions
             SET code = ?, language = 'aptitude', status = ?,
                 passed_test_cases = ?, total_test_cases = ?,
                 score = ?, execution_time = 0, memory = 0,
                 tab_switched = ?, stdout = NULL, stderr = NULL,
                 created_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [
              graded.formattedCode,
              graded.status,
              graded.passedTestCases,
              graded.totalTestCases,
              graded.score,
              safeTabSwitched,
              existingId,
            ]
          )
        );
      } else {
        inserts.push([
          studentId,
          qId,
          normalizedExamId,
          graded.formattedCode,
          'aptitude',
          graded.status,
          graded.passedTestCases,
          graded.totalTestCases,
          graded.score,
          0,
          0,
          safeTabSwitched,
          null,
          null,
        ]);
      }
    }

    if (inserts.length > 0) {
      const placeholders = inserts.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      await db.query(
        `INSERT INTO code_submissions
          (student_id, question_id, exam_id, code, language, status,
           passed_test_cases, total_test_cases, score, execution_time, memory,
           tab_switched, stdout, stderr)
         VALUES ${placeholders}`,
        inserts.flat()
      );
    }

    if (updates.length > 0) {
      await Promise.all(updates);
    }

    res.json({ success: true, savedCount: inserts.length + updates.length, results });
  } catch (err) {
    console.error('[coding/aptitude-submissions/bulk]', err);
    res.status(500).json({ error: err.message });
  }
});

// Admin utility: re-grade stored aptitude submissions against normalized question data
router.post('/admin/rescore-aptitude', authMiddleware, async (req, res) => {
  try {
    const { examId, studentId } = req.body || {};
    let sql = `SELECT cs.id, cs.code, cs.language, cs.score, cs.status, cs.passed_test_cases, cs.total_test_cases,
                      q.question, q.question_type, q.options, q.option_a, q.option_b, q.option_c, q.option_d,
                      q.correct_answer_index, q.correct_option, q.accepted_answers
               FROM code_submissions cs
               JOIN questions q ON q.id = cs.question_id
               WHERE LOWER(cs.language) = 'aptitude'`;
    const params = [];
    if (examId) {
      sql += ' AND cs.exam_id = ?';
      params.push(examId);
    }
    if (studentId !== undefined && studentId !== null && String(studentId).trim() !== '') {
      sql += ' AND cs.student_id = ?';
      params.push(studentId);
    }

    const [rows] = await db.query(sql, params);
    let updatedCount = 0;

    for (const row of rows || []) {
      const rawCode = String(row.code || '').trim();
      if (!rawCode || rawCode === '(Unanswered)') continue;
      const graded = gradeAptitudeResponse(row, rawCode);
      if (
        Number(row.score) !== graded.score ||
        String(row.status || '') !== graded.status ||
        Number(row.passed_test_cases) !== graded.passedTestCases ||
        Number(row.total_test_cases) !== graded.totalTestCases
      ) {
        await db.query(
          `UPDATE code_submissions
           SET score = ?, status = ?, passed_test_cases = ?, total_test_cases = ?
           WHERE id = ?`,
          [graded.score, graded.status, graded.passedTestCases, graded.totalTestCases, row.id]
        );
        updatedCount += 1;
      }
    }

    res.json({ success: true, totalScanned: (rows || []).length, updatedCount });
  } catch (err) {
    console.error('[coding/admin/rescore-aptitude]', err);
    res.status(500).json({ error: err.message });
  }
});

// Grade and record an Aptitude (MCQ or Fill-in-the-Blank) answer inside a Coding Exam
router.post('/aptitude-submission', async (req, res) => {
  try {
    const { studentId, questionId, examId, answer, tabSwitched } = req.body || {};

    if (studentId === undefined || studentId === null || String(studentId).trim() === '' || !questionId) {
      return res.status(400).json({ error: 'studentId and questionId are required' });
    }

    const [qRows] = await db.query(
      `SELECT id, question, question_type, options, option_a, option_b, option_c, option_d,
              correct_option, correct_answer_index, accepted_answers
       FROM questions WHERE id = ? LIMIT 1`,
      [questionId]
    );
    if (!qRows.length) {
      return res.status(404).json({ error: 'Question not found' });
    }

    const row = qRows[0];
    const graded = gradeAptitudeResponse(row, answer);
    const passed = graded.passed;
    const score = graded.score;
    const status = graded.status;
    const passedTestCases = graded.passedTestCases;
    const totalTestCases = graded.totalTestCases;
    const formattedAnswer = graded.formattedCode;

    const isMaster = parseInt(studentId, 10) === 0 || isMasterRoll(studentId);
    const [existing] = isMaster
      ? [[]]
      : await db.query(
          `SELECT id, score FROM code_submissions
           WHERE student_id = ? AND question_id = ? AND (exam_id = ? OR (exam_id IS NULL AND ? IS NULL))`,
          [studentId, questionId, examId || null, examId || null]
        );

    if (!isMaster && existing.length > 0) {
      await db.query(
        `UPDATE code_submissions
         SET code = ?, language = 'aptitude', status = ?,
             passed_test_cases = ?, total_test_cases = ?,
             score = ?, execution_time = 0, memory = 0,
             tab_switched = ?, stdout = NULL, stderr = NULL,
             created_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [formattedAnswer, status, passedTestCases, totalTestCases, score, tabSwitched ? 1 : 0, existing[0].id]
      );
      return res.json({ success: true, updated: true, submissionId: existing[0].id, passed, score, status });
    }

    const [result] = await db.query(
      `INSERT INTO code_submissions
        (student_id, question_id, exam_id, code, language, status,
         passed_test_cases, total_test_cases, score, execution_time, memory, tab_switched, stdout, stderr)
       VALUES (?, ?, ?, ?, 'aptitude', ?, ?, ?, ?, 0, 0, ?, NULL, NULL)`,
      [studentId, questionId, examId || null, formattedAnswer, status, passedTestCases, totalTestCases, score, tabSwitched ? 1 : 0]
    );

    res.json({ success: true, submissionId: result.insertId, passed, score, status });
  } catch (err) {
    console.error('[coding/aptitude-submission/post]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 2.  SUBMISSION HISTORY
//     GET /api/coding/submissions?studentId=&questionId=
// ─────────────────────────────────────────────────────────────────
router.get('/submissions', async (req, res) => {
  try {
    const { studentId, questionId, examId, limit: rawLimit } = req.query;
    const limit = Math.min(Math.max(parseInt(String(rawLimit ?? '200'), 10) || 200, 1), 500);
    if (!studentId) return res.status(400).json({ error: 'studentId required' });

    let sql = `SELECT cs.id, cs.question_id, cs.exam_id, cs.language, cs.status, cs.score, 
                      cs.passed_test_cases, cs.total_test_cases, cs.execution_time, cs.memory, cs.created_at, cs.code,
                      q.question as question_json
               FROM code_submissions cs
               LEFT JOIN questions q ON q.id = cs.question_id
               WHERE cs.student_id = ?`;
    const params = [studentId];

    if (questionId) { sql += ' AND cs.question_id = ?'; params.push(questionId); }
    if (examId) { sql += ' AND cs.exam_id = ?'; params.push(examId); }
    sql += ' ORDER BY cs.created_at DESC LIMIT ?';
    params.push(parseInt(limit, 10));

    const [rows] = await db.query(sql, params);
    const submissions = rows.map(r => {
      const reconciled = reconcileSubmissionCounts(r, r.question_json);
      const { question_json, ...rest } = reconciled;
      return rest;
    });
    res.json({ submissions });
  } catch (err) {
    console.error('[coding/submissions/get]', err);
    res.status(500).json({ error: err.message });
  }
});
// 3.  LEADERBOARD
//     GET /api/coding/leaderboard?examId=&limit=50
// ─────────────────────────────────────────────────────────────────
router.get('/leaderboard', async (req, res) => {
  try {
    const { examId, limit = 50 } = req.query;
    const maxLimit = Math.min(parseInt(limit, 10), 200);

    // Enforce department scoping for standard administrators
    let adminDept = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role === 'admin' && decoded.department && !isSuperDept(decoded.department)) {
          adminDept = decoded.department;
        }
      } catch (err) {}
    }

    const params = [];
    let sql = 'SELECT student_id, score, execution_time, created_at FROM code_submissions WHERE 1=1';

    if (examId && examId !== 'ALL') {
      sql += ' AND exam_id = ?';
      params.push(examId);
    } else {
      sql += ' AND exam_id IS NULL'; // Practice leaderboard
    }

    const [[subRows], studentLookup] = await Promise.all([
      db.query(sql, params),
      fetchStudentLookupMap(),
    ]);

    const normAdminDept = adminDept ? normalizeDepartment(adminDept) : null;
    const agg = new Map();

    for (const r of subRows || []) {
      const stu = resolveSubmissionStudent(studentLookup, r.student_id);
      if (!stu) continue;
      if (normAdminDept && normalizeDepartment(stu.department) !== normAdminDept) continue;

      const key = String(r.student_id);
      const prev = agg.get(key);
      const createdAtMs = r.created_at ? new Date(r.created_at).getTime() : 0;
      if (!prev) {
        agg.set(key, {
          student_id: r.student_id,
          name: stu.full_name,
          roll_number: stu.roll_number,
          department: stu.department,
          total_score: Number(r.score) || 0,
          total_time: Number(r.execution_time) || 0,
          problems_solved: 1,
          last_submitted: r.created_at,
          _lastMs: createdAtMs,
        });
      } else {
        prev.total_score += Number(r.score) || 0;
        prev.total_time += Number(r.execution_time) || 0;
        prev.problems_solved += 1;
        if (createdAtMs > prev._lastMs) {
          prev._lastMs = createdAtMs;
          prev.last_submitted = r.created_at;
        }
      }
    }

    const ranked = Array.from(agg.values())
      .sort((a, b) => (b.total_score - a.total_score) || (a.total_time - b.total_time))
      .slice(0, maxLimit)
      .map(({ _lastMs, ...row }, i) => ({ rank: i + 1, ...row }));
    res.json({ leaderboard: ranked });
  } catch (err) {
    console.error('[coding/leaderboard]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 4.  ADMIN: ALL SUBMISSIONS
//     GET /api/coding/admin/submissions
// ─────────────────────────────────────────────────────────────────
router.get('/admin/submissions', authMiddleware, async (req, res) => {
  try {
    let {
      examId, studentId, questionId, status,
      date, department, year, semester, subject,
      section, language,
      limit = 50
    } = req.query;

    const adminDept = req.admin && req.admin.department;
    if (adminDept && !isSuperDept(adminDept)) {
      department = adminDept;
    }

    const includeCode = req.query.includeCode === 'true';
    const requestedLimit = Math.min(Math.max(parseInt(limit, 10) || 200, 1), 20000);
    const hasPostLookupFilters = Boolean(
      (department && department !== 'ALL') ||
      (year && year !== 'ALL') ||
      (semester && semester !== 'ALL') ||
      (section && section !== 'ALL') ||
      (subject && subject !== 'ALL')
    );
    const sqlLimit = hasPostLookupFilters
      ? Math.min(Math.max(requestedLimit * 10, 20000), 50000)
      : requestedLimit;

    // Single-table lightweight metadata query avoids MySQL sort-memory overflow and cross-table collation errors.
    let sql = `
      SELECT id, student_id, question_id, exam_id, language, status, score,
             passed_test_cases, total_test_cases, execution_time, memory,
             tab_switched, created_at
      FROM code_submissions
      WHERE 1=1
    `;
    const params = [];

    if (examId === 'Practice') {
      sql += ' AND exam_id IS NULL';
    } else if (examId === 'Exams') {
      sql += ' AND exam_id IS NOT NULL';
    } else if (examId && examId !== 'ALL') {
      sql += ' AND exam_id = ?';
      params.push(examId);
    }

    if (studentId) { sql += ' AND student_id = ?'; params.push(studentId); }
    if (questionId) { sql += ' AND question_id = ?'; params.push(questionId); }
    if (status && status !== 'ALL') { sql += ' AND status = ?'; params.push(status); }
    if (date) {
      sql += ' AND (DATE(created_at) = ? OR exam_id LIKE ?)';
      params.push(date, `${date}%`);
    }
    if (language && language !== 'ALL') { sql += ' AND language = ?'; params.push(language); }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(sqlLimit);

    const [[subRows], studentLookup, [questionRows]] = await Promise.all([
      db.query(sql, params),
      fetchStudentLookupMap(),
      db.query(
        `SELECT id, department, section, year, semester, subject, exam_date, question_type, question,
                options, option_a, option_b, option_c, option_d,
                correct_option, correct_answer_index, accepted_answers
         FROM questions`
      ),
    ]);

    const questionsById = new Map();
    for (const q of questionRows || []) {
      questionsById.set(Number(q.id), q);
    }

    const rows = [];
    for (const cs of subRows || []) {
      const stu = resolveSubmissionStudent(studentLookup, cs.student_id);
      const q = questionsById.get(Number(cs.question_id));
      const merged = {
        ...cs,
        student_name: stu?.full_name || 'Master Student',
        roll_number: stu?.roll_number || cs.student_id,
        department: stu?.department || null,
        section: stu?.section || null,
        year: stu?.year || null,
        semester: stu?.semester || null,
        question_department: q?.department || null,
        question_section: q?.section || null,
        question_year: q?.year || null,
        question_semester: q?.semester || null,
        question_subject: q?.subject || null,
        question_type: q?.question_type || null,
        question_json: q?.question || null,
      };
      if (!submissionMatchesContext(merged, { date, department, year, semester, section, subject })) {
        continue;
      }
      rows.push(merged);
      if (rows.length >= requestedLimit) break;
    }

    if (rows.length > 0) {
      if (includeCode) {
        const selectedIds = rows.map((r) => r.id);
        const [codeRows] = await db.query(
          'SELECT id, code, stdout, stderr FROM code_submissions WHERE id IN (?)',
          [selectedIds]
        );
        const codeMap = new Map();
        for (const cr of codeRows || []) codeMap.set(cr.id, cr);
        for (const row of rows) {
          const extra = codeMap.get(row.id);
          if (extra) {
            row.code = extra.code;
            row.stdout = extra.stdout;
            row.stderr = extra.stderr;
          }
        }
      } else {
        const aptitudeRowIds = rows
          .filter((r) => String(r.language || '').trim().toLowerCase() === 'aptitude' || String(r.question_type || '').trim().toLowerCase() === 'fill_blank')
          .map((r) => r.id);
        if (aptitudeRowIds.length > 0) {
          const [aptCodeRows] = await db.query(
            'SELECT id, code FROM code_submissions WHERE id IN (?)',
            [aptitudeRowIds]
          );
          const aptCodeMap = new Map();
          for (const cr of aptCodeRows || []) aptCodeMap.set(cr.id, cr.code);
          for (const row of rows) {
            if (aptCodeMap.has(row.id)) {
              row.code = aptCodeMap.get(row.id);
            }
          }
        }
      }
    }

    // Calculate assigned questions breakdown per student+exam cleanly via shared helper
    try {
      const examQuestions = buildExamQuestionsFromRows(questionRows);
      const submittedByGroup = new Map();
      rows.forEach(row => {
        if (!row.exam_id) return;
        const gKey = `${row.roll_number || ''}_${row.exam_id}`;
        if (!submittedByGroup.has(gKey)) submittedByGroup.set(gKey, new Set());
        submittedByGroup.get(gKey).add(row.question_id);
      });

      const countCache = new Map();
      rows.forEach(row => {
        if (!row.exam_id) {
          row.assigned_questions_count = 1;
          return;
        }
        const gKey = `${row.roll_number || ''}_${row.exam_id}`;
        const cacheKey = `${gKey}_${row.department || ''}_${row.section || ''}_${row.year || ''}_${row.semester || ''}`;
        if (!countCache.has(cacheKey)) {
          const submittedIds = Array.from(submittedByGroup.get(gKey) || []);
          const assignedInfo = getAssignedQuestionsForExam(examQuestions, {
            rollNumber: row.roll_number,
            department: row.department,
            section: row.section,
            year: row.year,
            semester: row.semester,
            examId: row.exam_id,
            submittedQuestionIds: submittedIds,
          });
          assignedInfo.assignedCodingQuestions = (assignedInfo.codingQuestionIds || []).map((qId) => {
            const qRow = questionsById.get(Number(qId));
            const meta = qRow?.question ? parseQuestionMeta(qRow.question) : null;
            return { id: Number(qId), title: meta?.title || '' };
          });
          countCache.set(cacheKey, assignedInfo);
        }
        const info = countCache.get(cacheKey);
        row.assigned_questions_count = info.totalQuestions;
        row.assigned_coding_count = info.codingCount;
        row.assigned_aptitude_count = info.aptitudeCount;
        row.assigned_coding_question_ids = info.codingQuestionIds;
        row.assigned_coding_questions = info.assignedCodingQuestions;
        row.assigned_aptitude_question_ids = info.aptitudeQuestionIds;
      });
    } catch (err) {
      console.error('[coding/admin/submissions] Error calculating assigned counts:', err);
    }

    const submissions = rows.map(row => {
      const q = questionsById.get(Number(row.question_id));
      let reconciled = safeReconcileSubmissionCounts(row, row.question_json);
      if (q) {
        reconciled = reconcileAptitudeSubmission(reconciled, q);
      }
      const {
        question_json,
        question_section,
        question_year,
        question_semester,
        ...rest
      } = reconciled;
      if (!includeCode) delete rest.code;
      return rest;
    });

    res.json({ submissions });
  } catch (err) {
    console.error('[coding/admin/submissions]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 5.  ADMIN: SUBMISSION DETAIL
//     GET /api/coding/admin/submission/:id
// ─────────────────────────────────────────────────────────────────
router.get('/admin/submission/:id', authMiddleware, async (req, res) => {
  try {
    const [subRows] = await db.query('SELECT * FROM code_submissions WHERE id = ?', [req.params.id]);
    if (!subRows.length) return res.status(404).json({ error: 'Submission not found' });

    const csRow = subRows[0];
    const [[qRows], studentLookup] = await Promise.all([
      csRow.question_id
        ? db.query(
            `SELECT department as question_department, subject as question_subject,
                    question as question_json, question_type, options, option_a, option_b, option_c, option_d,
                    correct_option, correct_answer_index, accepted_answers, image_url
             FROM questions WHERE id = ? LIMIT 1`,
            [csRow.question_id]
          )
        : Promise.resolve([[]]),
      fetchStudentLookupMap(),
    ]);

    const stu = resolveSubmissionStudent(studentLookup, csRow.student_id);
    const qRow = qRows[0] || {};
    const row = {
      ...csRow,
      student_name: stu?.full_name || 'Master Student',
      roll_number: stu?.roll_number || csRow.student_id,
      department: stu?.department || null,
      ...qRow,
    };

    // Block dept-scoped admins from reading other depts' submissions
    if (req.admin && req.admin.department && !isSuperDept(req.admin.department)) {
      if (!submissionBelongsToDepartment(row, req.admin.department)) {
        return res.status(403).json({ error: 'Forbidden: You do not have access to submissions from other departments' });
      }
    }

    let reconciled = safeReconcileSubmissionCounts(row, row.question_json);
    const meta = parseQuestionMeta(row.question_json);
    let parsedQ = {};
    try { parsedQ = typeof row.question_json === 'string' ? JSON.parse(row.question_json) : (row.question_json || {}); } catch {}
    const isAptitude = Boolean(meta.isAptitude || String(row.language || '').toLowerCase() === 'aptitude');
    const effQ = normalizeEffectiveAptitudeQuestion({ ...row, question: row.question_json }, parsedQ);
    if (isAptitude) {
      reconciled = reconcileAptitudeSubmission(reconciled, { ...row, question: row.question_json });
    }
    const options = isAptitude ? getOptions(effQ) : [];
    const correctIdx = isAptitude && effQ.question_type !== 'fill_blank' ? resolveCorrectIndex(effQ, options) : null;
    const accepted = isAptitude && effQ.question_type === 'fill_blank' ? getAcceptedAnswers(effQ) : [];
    const correctAnswerText = isAptitude
      ? (effQ.question_type === 'fill_blank'
          ? accepted.join(', ')
          : (correctIdx != null ? `${'ABCD'[correctIdx] || correctIdx + 1}. ${options[correctIdx] || ''}` : (row.correct_option || '')))
      : undefined;

    const { question_json, option_a, option_b, option_c, option_d, correct_option, correct_answer_index, accepted_answers, ...submissionData } = reconciled;
    res.json({
      submission: {
        ...submissionData,
        is_aptitude: isAptitude,
        question_title: submissionData.question_title || meta.title,
        question_text: isAptitude ? (parsedQ.description || parsedQ.questionText || '') : undefined,
        question_type: isAptitude ? effQ.question_type : undefined,
        options: isAptitude ? options : undefined,
        correct_answer: correctAnswerText,
        image_url: row.image_url || parsedQ.imageUrl || null,
        visible_cases_count: submissionData.visible_cases_count ?? meta.visibleCount,
        hidden_cases_count: submissionData.hidden_cases_count ?? meta.hiddenCount,
      },
    });
  } catch (err) {
    console.error('[coding/admin/submission]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// ADMIN: UPDATE SUBMISSION SCORE (MANUAL GRADING)
// ─────────────────────────────────────────────────────────────────
router.put('/admin/submission/:id/score', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { score } = req.body;

    const [subRows] = await db.query(
      'SELECT id, student_id, question_id, exam_id FROM code_submissions WHERE id = ?',
      [id]
    );
    if (!subRows.length) return res.status(404).json({ error: 'Submission not found' });

    if (req.admin && req.admin.department && !isSuperDept(req.admin.department)) {
      const [studentLookup, qDeptMap] = await Promise.all([
        fetchStudentLookupMap(),
        fetchQuestionDepartmentsByIds([subRows[0].question_id]),
      ]);
      const stu = resolveSubmissionStudent(studentLookup, subRows[0].student_id);
      const authRow = {
        ...subRows[0],
        department: stu?.department || null,
        question_department: qDeptMap.get(Number(subRows[0].question_id)) || null,
      };
      if (!submissionBelongsToDepartment(authRow, req.admin.department)) {
        return res.status(403).json({ error: 'Forbidden: You do not have access to submissions from other departments' });
      }
    }

    await db.query('UPDATE code_submissions SET score = ?, status = ? WHERE id = ?', [score, 'Manual Grade', id]);
    res.json({ success: true, message: 'Score updated manually' });
  } catch (err) {
    console.error('[coding/admin/submission/score/put]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 6.  PROBLEM LIST
//     GET /api/coding/problems?department=&year=&semester=
// ─────────────────────────────────────────────────────────────────
router.get('/problems', async (req, res) => {
  try {
    let { department, year, semester, usageType } = req.query;
    const params = [];
    let sql = `SELECT id, department, section, year, semester, subject, question
               FROM questions WHERE 1=1`;

    if (department) {
      sql += ` AND REPLACE(REPLACE(REPLACE(department,' ',''),'(',''),')','') = ?`;
      params.push(department.replace(/[\s()]/g, ''));
    }
    if (year)     { sql += ' AND year = ?';     params.push(year);     }
    if (semester) { sql += ' AND semester = ?'; params.push(semester); }

    const [rows] = await db.query(sql, params);

    const problems = rows
      .map(r => {
        try {
          const p = JSON.parse(r.question);
          if (usageType && p.usageType !== usageType) return null;
          return {
            id         : r.id,
            title      : p.title      || '(Untitled)',
            difficulty : p.difficulty || 'Medium',
            usageType  : p.usageType  || 'practice',
            department : r.department,
            year       : r.year,
            semester   : r.semester,
          };
        } catch { return null; }
      })
      .filter(Boolean);

    res.json({ problems });
  } catch (err) {
    console.error('[coding/problems]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 7.  ADMIN STATS
// ─────────────────────────────────────────────────────────────────
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const adminDept = req.admin && req.admin.department;
    const isScoped = Boolean(adminDept && !isSuperDept(adminDept));
    const [[subRows], studentLookup] = await Promise.all([
      db.query('SELECT student_id, question_id, exam_id, status FROM code_submissions'),
      isScoped ? fetchStudentLookupMap() : Promise.resolve(null),
    ]);
    const qDeptMap = isScoped
      ? await fetchQuestionDepartmentsByIds(subRows.map((r) => r.question_id))
      : null;

    let total = 0;
    let accepted = 0;
    const distinctStudents = new Set();

    for (const r of subRows || []) {
      if (isScoped) {
        const stu = resolveSubmissionStudent(studentLookup, r.student_id);
        const checkRow = {
          ...r,
          department: stu?.department || null,
          question_department: qDeptMap.get(Number(r.question_id)) || null,
        };
        if (!submissionBelongsToDepartment(checkRow, adminDept)) continue;
      }
      total += 1;
      if (r.status === 'Accepted') accepted += 1;
      distinctStudents.add(String(r.student_id));
    }

    res.json({
      total_submissions : total,
      accepted_count    : accepted,
      success_rate      : total > 0 ? ((accepted / total) * 100).toFixed(1) : '0',
      active_students   : distinctStudents.size,
    });
  } catch (err) {
    console.error('[coding/stats]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 8.  GLOBAL CODING PRACTICE QUESTIONS
// ─────────────────────────────────────────────────────────────────

// POST /api/coding/practice/questions -> Save question (Admin only)
router.post('/practice/questions', authMiddleware, async (req, res) => {
  try {
    const { 
      title, description, difficulty, topic, 
      input_format, output_format, visible_test_cases, hidden_test_cases 
    } = req.body;

    if (!title || !description || !difficulty || !topic) {
      return res.status(400).json({ error: 'title, description, difficulty, and topic are required' });
    }

    const [result] = await db.query(
      `INSERT INTO coding_practice_questions 
        (title, description, difficulty, topic, input_format, output_format, visible_test_cases, hidden_test_cases) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, description, difficulty, topic, 
        input_format || '', output_format || '', 
        JSON.stringify(visible_test_cases || []), 
        JSON.stringify(hidden_test_cases || [])
      ]
    );

    res.json({ success: true, id: result.insertId, message: 'Practice question added successfully' });
  } catch (err) {
    console.error('[coding/practice/questions/post]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/coding/practice/topics?difficulty=Easy -> Fetch unique topics
router.get('/practice/topics', async (req, res) => {
  try {
    const { difficulty } = req.query;
    if (!difficulty) return res.status(400).json({ error: 'difficulty is required' });

    const [rows] = await db.query(
      'SELECT DISTINCT topic FROM coding_practice_questions WHERE difficulty = ? AND is_deleted = FALSE ORDER BY topic ASC',
      [difficulty]
    );

    const topics = rows.map(r => r.topic);
    res.json(topics);
  } catch (err) {
    console.error('[coding/practice/topics/get]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/coding/practice/questions?difficulty=&topic= -> Fetch filtered
// Note: hidden_test_cases are returned ONLY to authenticated admin tokens
router.get('/practice/questions', async (req, res) => {
  try {
    const { difficulty, topic } = req.query;

    let includeHidden = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
        if (decoded?.role === 'admin' || decoded?.role === 'itadmin') {
          includeHidden = true;
        }
      } catch {}
    }
    
    let sql = 'SELECT * FROM coding_practice_questions WHERE is_deleted = FALSE';
    const params = [];

    if (difficulty) {
      sql += ' AND difficulty = ?';
      params.push(difficulty);
    }
    if (topic) {
      sql += ' AND topic = ?';
      params.push(topic);
    }

    // If both specified, return ONLY the first one (no randomization)
    if (difficulty && topic) {
      sql += ' ORDER BY id ASC LIMIT 1';
    } else {
      sql += ' ORDER BY created_at DESC';
    }

    const [rows] = await db.query(sql, params);
    
    if (rows.length === 0 && difficulty && topic) {
      return res.json({ data: [], message: 'No questions available' });
    }

    const formatted = rows.map(r => {
      const base = {
        ...r,
        visible_test_cases: typeof r.visible_test_cases === 'string' ? JSON.parse(r.visible_test_cases) : r.visible_test_cases,
      };
      if (includeHidden) {
        base.hidden_test_cases = typeof r.hidden_test_cases === 'string' ? JSON.parse(r.hidden_test_cases) : r.hidden_test_cases;
      } else {
        delete base.hidden_test_cases;
      }
      return base;
    });

    // Backwards compatibility for Admin list (questions) vs Student strict (data)
    res.json({ questions: formatted, data: formatted });
  } catch (err) {
    console.error('[coding/practice/questions/get]', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/coding/practice/questions/:id -> Update question (Admin only)
router.put('/practice/questions/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      title, description, difficulty, topic, 
      input_format, output_format, visible_test_cases, hidden_test_cases 
    } = req.body;

    if (!title || !description || !difficulty || !topic) {
      return res.status(400).json({ error: 'title, description, difficulty, and topic are required' });
    }

    await db.query(
      `UPDATE coding_practice_questions 
       SET title = ?, description = ?, difficulty = ?, topic = ?, 
           input_format = ?, output_format = ?, 
           visible_test_cases = ?, hidden_test_cases = ?
       WHERE id = ?`,
      [
        title, description, difficulty, topic, 
        input_format || '', output_format || '', 
        JSON.stringify(visible_test_cases || []), 
        JSON.stringify(hidden_test_cases || []),
        id
      ]
    );

    res.json({ success: true, message: 'Practice question updated successfully' });
  } catch (err) {
    console.error('[coding/practice/questions/put]', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/coding/practice/questions/:id -> Delete question (Admin only)
router.delete('/practice/questions/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Optional Safety Check: Is it in use?
    // We'll check if there are any submissions for this question in the last 30 minutes
    const [activeSubmissions] = await db.query(
      'SELECT id FROM code_submissions WHERE question_id = ? AND created_at > NOW() - INTERVAL 30 MINUTE LIMIT 1',
      [id]
    );

    if (activeSubmissions.length > 0) {
      return res.status(400).json({ 
        error: "Cannot delete question: It has been recently submitted by a student and may be part of an active session." 
      });
    }

    // SOFT DELETE
    await db.query('UPDATE coding_practice_questions SET is_deleted = TRUE WHERE id = ?', [id]);
    res.json({ success: true, message: 'Practice question deleted successfully (Soft Delete)' });
  } catch (err) {
    console.error('[coding/practice/questions/delete]', err);
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────
// 9.  ANALYTICS: STUDENT
// ─────────────────────────────────────────────────────────────────
router.get('/analytics/student', async (req, res) => {
  try {
    const { studentId } = req.query;
    if (!studentId) return res.status(400).json({ error: 'studentId is required' });

    // 1. Coding Practice stats
    const [[{ practiceTotal }]] = await db.query(
      'SELECT COUNT(*) as practiceTotal FROM coding_practice_questions WHERE is_deleted = FALSE'
    );
    const [[practiceExecuted]] = await db.query(
      `SELECT COUNT(DISTINCT question_id) as executed, 
              COUNT(CASE WHEN status = 'Accepted' THEN 1 END) as passed,
              COUNT(*) as totalSubmissions
       FROM code_submissions WHERE student_id = ? AND exam_id IS NULL`,
      [studentId]
    );

    // 2. Coding Exams stats
    // Note: Available exams is an estimate based on all "exam" type questions
    const [[{ examTotal }]] = await db.query(
      "SELECT COUNT(*) as examTotal FROM questions WHERE JSON_VALID(question) AND JSON_EXTRACT(question, '$.usageType') = 'exam'"
    );
    const [[examExecuted]] = await db.query(
      `SELECT COUNT(DISTINCT question_id) as executed, 
              COUNT(CASE WHEN status = 'Accepted' THEN 1 END) as passed,
              COUNT(*) as totalSubmissions
       FROM code_submissions WHERE student_id = ? AND exam_id IS NOT NULL`,
      [studentId]
    );

    // 3. Performance Trend (last 10 submissions)
    const [trend] = await db.query(
      `SELECT created_at as date, score FROM code_submissions 
       WHERE student_id = ? ORDER BY created_at DESC LIMIT 10`,
      [studentId]
    );

    res.json({
      practice: {
        executed: practiceExecuted.executed || 0,
        available: practiceTotal || 0,
        passRate: practiceExecuted.totalSubmissions > 0 
          ? ((practiceExecuted.passed / practiceExecuted.totalSubmissions) * 100).toFixed(1) 
          : 0
      },
      exams: {
        executed: examExecuted.executed || 0,
        available: examTotal || 0,
        passRate: examExecuted.totalSubmissions > 0 
          ? ((examExecuted.passed / examExecuted.totalSubmissions) * 100).toFixed(1) 
          : 0
      },
      stats: {
        totalExams: examExecuted.executed || 0,
        avgScore: practiceExecuted.totalSubmissions > 0 ? 85 : 0, // mock fallback
        accuracy: examExecuted.totalSubmissions > 0 
          ? ((examExecuted.passed / examExecuted.totalSubmissions) * 100).toFixed(0) 
          : 0
      },
      performanceTrend: trend.reverse(),
      topics: [] // Placeholder for future topic-wise analysis
    });
  } catch (err) {
    console.error('[coding/analytics/student]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/coding/analytics/exam/:examId -> Admin Analytics
router.get('/analytics/exam/:examId', authMiddleware, async (req, res) => {
  try {
    const { examId } = req.params;
    const adminDept = req.admin && req.admin.department;
    const isScoped = Boolean(adminDept && !isSuperDept(adminDept));
    const [[subRows], studentLookup] = await Promise.all([
      db.query('SELECT student_id, question_id, exam_id, score, status FROM code_submissions WHERE exam_id = ?', [examId]),
      isScoped ? fetchStudentLookupMap() : Promise.resolve(null),
    ]);
    const qDeptMap = isScoped
      ? await fetchQuestionDepartmentsByIds(subRows.map((r) => r.question_id))
      : null;

    const participantsSet = new Set();
    const scoreCounts = new Map();
    let scoreSum = 0;
    let passed = 0;
    let total = 0;

    for (const r of subRows || []) {
      if (isScoped) {
        const stu = resolveSubmissionStudent(studentLookup, r.student_id);
        const checkRow = {
          ...r,
          department: stu?.department || null,
          question_department: qDeptMap.get(Number(r.question_id)) || null,
        };
        if (!submissionBelongsToDepartment(checkRow, adminDept)) continue;
      }
      total += 1;
      const numericScore = Number(r.score) || 0;
      scoreSum += numericScore;
      if (r.status === 'Accepted') passed += 1;
      participantsSet.add(String(r.student_id));
      scoreCounts.set(numericScore, (scoreCounts.get(numericScore) || 0) + 1);
    }

    const sortedScores = Array.from(scoreCounts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([score, count]) => ({ range: `${score}`, count }));

    res.json({
      summary: {
        participants: participantsSet.size,
        avgScore: total > 0 ? (scoreSum / total).toFixed(1) : '0.0',
        successRate: total > 0 ? ((passed / total) * 100).toFixed(1) : 0
      },
      distribution: sortedScores,
      passFail: [
        { name: 'Passed', value: passed },
        { name: 'Failed', value: total - passed }
      ]
    });
  } catch (err) {
    console.error('[coding/analytics/exam]', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/coding/admin/submission/:id -> Admin: Delete submission
router.delete('/admin/submission/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const [subRows] = await db.query(
      'SELECT id, student_id, question_id, exam_id FROM code_submissions WHERE id = ?',
      [id]
    );
    if (!subRows.length) return res.status(404).json({ error: 'Submission not found' });

    if (req.admin && req.admin.department && !isSuperDept(req.admin.department)) {
      const [studentLookup, qDeptMap] = await Promise.all([
        fetchStudentLookupMap(),
        fetchQuestionDepartmentsByIds([subRows[0].question_id]),
      ]);
      const stu = resolveSubmissionStudent(studentLookup, subRows[0].student_id);
      const authRow = {
        ...subRows[0],
        department: stu?.department || null,
        question_department: qDeptMap.get(Number(subRows[0].question_id)) || null,
      };
      if (!submissionBelongsToDepartment(authRow, req.admin.department)) {
        return res.status(403).json({ error: 'Forbidden: You do not have access to submissions from other departments' });
      }
    }

    await db.query('DELETE FROM code_submissions WHERE id = ?', [id]);
    res.json({ success: true, message: 'Submission deleted successfully' });
  } catch (err) {
    console.error('[coding/admin/submission/delete]', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/coding/admin/submissions/bulk-delete -> Admin: Delete multiple submissions at once
router.post('/admin/submissions/bulk-delete', authMiddleware, async (req, res) => {
  try {
    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const ids = [...new Set(rawIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];
    if (ids.length === 0) {
      return res.status(400).json({ error: 'At least one valid submission id is required.' });
    }

    if (req.admin && req.admin.department && !isSuperDept(req.admin.department)) {
      const [subRows] = await db.query(
        'SELECT id, student_id, question_id, exam_id FROM code_submissions WHERE id IN (?)',
        [ids]
      );
      const [studentLookup, qDeptMap] = await Promise.all([
        fetchStudentLookupMap(),
        fetchQuestionDepartmentsByIds(subRows.map((r) => r.question_id)),
      ]);
      const unauthorized = subRows.some((r) => {
        const stu = resolveSubmissionStudent(studentLookup, r.student_id);
        return !submissionBelongsToDepartment(
          {
            ...r,
            department: stu?.department || null,
            question_department: qDeptMap.get(Number(r.question_id)) || null,
          },
          req.admin.department
        );
      });
      if (unauthorized) {
        return res.status(403).json({ error: 'Forbidden: Cannot delete submissions from other departments.' });
      }
    }

    const [result] = await db.query('DELETE FROM code_submissions WHERE id IN (?)', [ids]);
    res.json({
      success: true,
      deletedCount: result?.affectedRows || ids.length,
      message: `${result?.affectedRows || ids.length} submission record(s) deleted successfully`,
    });
  } catch (err) {
    console.error('[coding/admin/submissions/bulk-delete]', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, runCodeHandler, runJudge0, LANG_MAP, outputsMatch };
