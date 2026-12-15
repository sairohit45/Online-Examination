/**
 * backend/tests/aptitudePreviousScoreFix.test.js
 * Regression tests for Coding Exam aptitude grading, batched persistence,
 * GET /submissions limit, PreviousScores reconciliation, and Master attempt grouping.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  normalizeEffectiveAptitudeQuestion,
  gradeAptitudeResponse,
  reconcileAptitudeSubmission,
  rescoreStoredAptitudeSubmissions,
  buildAptitudeReviewItem,
} = require('../utils/codingExamScoring');

function findRouteHandler(router, method, routePath) {
  const layer = router.stack.find(
    (l) => l.route && l.route.path === routePath && l.route.methods[method.toLowerCase()]
  );
  assert.ok(layer, `Expected route ${method.toUpperCase()} ${routePath} to be registered`);
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function withStubbedRoutes(mockQuery, fn) {
  const dbPath = require.resolve('../config/db');
  const codingPath = require.resolve('../routes/coding');
  const studentAuthPath = require.resolve('../routes/studentAuth');

  const prevDb = require.cache[dbPath];
  const prevCoding = require.cache[codingPath];
  const prevStudentAuth = require.cache[studentAuthPath];

  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: { query: mockQuery },
  };
  delete require.cache[codingPath];
  delete require.cache[studentAuthPath];

  try {
    const { router: codingRouter } = require('../routes/coding');
    const studentAuthRouter = require('../routes/studentAuth');
    return fn({ codingRouter, studentAuthRouter });
  } finally {
    if (prevDb) require.cache[dbPath] = prevDb;
    else delete require.cache[dbPath];

    if (prevCoding) require.cache[codingPath] = prevCoding;
    else delete require.cache[codingPath];

    if (prevStudentAuth) require.cache[studentAuthPath] = prevStudentAuth;
    else delete require.cache[studentAuthPath];
  }
}

test('normalizeEffectiveAptitudeQuestion ignores empty SQL JSON arrays and default mcq masking fill_blank', () => {
  const mcqRow = {
    id: 501,
    question_type: 'mcq',
    options: '[]',
    correct_answer_index: null,
    accepted_answers: '[]',
    question: JSON.stringify({
      kind: 'aptitude',
      questionType: 'mcq',
      questionText: 'What is 2 + 2?',
      options: ['3', '4', '5', '6'],
      correctIndex: 1,
    }),
  };

  const normMcq = normalizeEffectiveAptitudeQuestion(mcqRow);
  assert.deepEqual(normMcq.options, ['3', '4', '5', '6']);
  assert.equal(normMcq.correct_answer_index, 1);
  assert.equal(normMcq.question_type, 'mcq');

  const fillRow = {
    id: 502,
    question_type: 'mcq', // SQL NOT NULL DEFAULT 'mcq'
    options: [],
    correct_answer_index: null,
    accepted_answers: '[]',
    question: JSON.stringify({
      kind: 'aptitude',
      questionType: 'fill_blank',
      questionText: 'HTTP status for OK?',
      acceptedAnswers: ['200'],
    }),
  };

  const normFill = normalizeEffectiveAptitudeQuestion(fillRow);
  assert.equal(normFill.question_type, 'fill_blank');
  assert.deepEqual(normFill.accepted_answers, ['200']);
});

test('gradeAptitudeResponse, reconcileAptitudeSubmission, and buildAptitudeReviewItem agree when DB options=[]', () => {
  const qRow = {
    id: 601,
    question_type: 'mcq',
    options: '[]',
    correct_answer_index: null,
    accepted_answers: '[]',
    question: JSON.stringify({
      kind: 'aptitude',
      questionType: 'mcq',
      title: 'Time Complexity',
      questionText: 'Binary search complexity?',
      options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(1)'],
      correctIndex: 1,
    }),
  };

  const graded = gradeAptitudeResponse(qRow, '1');
  assert.equal(graded.passed, true);
  assert.equal(graded.score, 100);
  assert.equal(graded.status, 'Accepted');
  assert.equal(graded.formattedCode, 'B. O(log n)');

  const gradedWrong = gradeAptitudeResponse(qRow, '0');
  assert.equal(gradedWrong.passed, false);
  assert.equal(gradedWrong.score, 0);
  assert.equal(gradedWrong.status, 'Wrong Answer');
  assert.equal(gradedWrong.formattedCode, 'A. O(n)');

  const fillQRow = {
    id: 602,
    question_type: 'mcq', // SQL default
    options: '[]',
    correct_answer_index: null,
    accepted_answers: '[]',
    question: JSON.stringify({
      kind: 'aptitude',
      questionType: 'fill_blank',
      questionText: '2 + 2 = ?',
      acceptedAnswers: ['4', 'four'],
    }),
  };
  const gradedFill = gradeAptitudeResponse(fillQRow, '4');
  assert.equal(gradedFill.passed, true);
  assert.equal(gradedFill.score, 100);
  assert.equal(gradedFill.status, 'Accepted');
  assert.equal(gradedFill.formattedCode, '4');

  const misgradedSub = {
    id: 9001,
    question_id: 601,
    language: 'aptitude',
    code: 'B. O(log n)',
    score: 0,
    status: 'Wrong Answer',
    passed_test_cases: 0,
    total_test_cases: 1,
  };
  const healed = reconcileAptitudeSubmission(misgradedSub, qRow);
  assert.equal(healed.score, 100);
  assert.equal(healed.status, 'Accepted');
  assert.equal(healed.passed_test_cases, 1);

  const review = buildAptitudeReviewItem(qRow, healed);
  assert.equal(review.is_correct, true);
  assert.equal(review.score, 100);
  assert.equal(review.status, 'Accepted');
  assert.equal(review.student_answer, 'B. O(log n)');
  assert.equal(review.correct_answer, 'B. O(log n)');

  const rawIndexReview = buildAptitudeReviewItem(qRow, {
    id: 9002,
    question_id: 601,
    language: 'aptitude',
    code: '0',
    score: 0,
    status: 'Wrong Answer',
  });
  assert.equal(rawIndexReview.has_attempted, true);
  assert.equal(rawIndexReview.is_correct, false);
  assert.equal(rawIndexReview.student_answer_letter, 'A');
  assert.equal(rawIndexReview.student_answer, 'A. O(n)');
  assert.equal(rawIndexReview.correct_option_letter, 'B');
  assert.equal(rawIndexReview.correct_answer, 'B. O(log n)');

  const wrongSub = reconcileAptitudeSubmission(
    { ...misgradedSub, code: 'A. O(n)' },
    qRow
  );
  assert.equal(wrongSub.score, 0);
  assert.equal(wrongSub.status, 'Wrong Answer');
});

test('POST /aptitude-submissions/bulk batches 30 aptitude answers cleanly even with empty DB columns', async () => {
  const queries = [];
  const fakeQuestions = Array.from({ length: 30 }, (_, idx) => ({
    id: 700 + idx,
    question_type: 'mcq',
    options: '[]',
    correct_answer_index: null,
    correct_option: null,
    accepted_answers: '[]',
    question: JSON.stringify(
      idx % 5 === 0
        ? {
            kind: 'aptitude',
            questionType: 'fill_blank',
            questionText: `Fill Q${idx + 1}`,
            acceptedAnswers: [`ans-${idx + 1}`],
          }
        : {
            kind: 'aptitude',
            questionType: 'mcq',
            questionText: `MCQ Q${idx + 1}`,
            options: ['Opt 0', 'Opt 1', 'Opt 2', 'Opt 3'],
            correctIndex: idx % 4,
          }
    ),
  }));

  const mockQuery = async (sql, params) => {
    queries.push({ sql: String(sql), params });
    if (String(sql).includes('FROM questions')) {
      return [fakeQuestions];
    }
    if (String(sql).includes('SELECT id, question_id')) {
      return [[]];
    }
    if (String(sql).includes('INSERT INTO code_submissions')) {
      return [{ affectedRows: 30 }];
    }
    return [[]];
  };

  await withStubbedRoutes(mockQuery, async ({ codingRouter }) => {
    const bulkHandler = findRouteHandler(codingRouter, 'post', '/aptitude-submissions/bulk');
    const items = fakeQuestions.map((q, idx) => ({
      questionId: String(q.id),
      answer: idx % 5 === 0 ? `ans-${idx + 1}` : String(idx % 4),
    }));

    const req = {
      body: {
        studentId: '123',
        examId: '2026-12-15_CSE_A_3_2',
        items,
        tabSwitched: false,
      },
    };
    const res = createMockRes();
    await bulkHandler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.savedCount, 30);
    assert.equal(res.body.results.length, 30);
    assert.ok(res.body.results.every((r) => r.passed === true && r.score === 100));

    const insertQueries = queries.filter((q) => q.sql.includes('INSERT INTO code_submissions'));
    assert.equal(insertQueries.length, 1, 'Expected all 30 inserts in one SQL statement');
  });
});

test('GET /submissions uses default limit 200 instead of 20 so 32-question exams are not truncated', async () => {
  const captured = [];
  const mockQuery = async (sql, params) => {
    captured.push({ sql: String(sql), params });
    return [[]];
  };

  await withStubbedRoutes(mockQuery, async ({ codingRouter }) => {
    const getSubsHandler = findRouteHandler(codingRouter, 'get', '/submissions');
    const req = { query: { studentId: '123', examId: '2026-12-15_CSE_A_3_2' } };
    const res = createMockRes();
    await getSubsHandler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(captured.length, 1);
    const limitParam = captured[0].params[captured[0].params.length - 1];
    assert.ok(limitParam >= 200, `Expected default limit >= 200, got ${limitParam}`);
  });
});

test('GET /previous-scores heals aptitude scores and keeps Master coding + aptitude together', async () => {
  const examId = '2026-12-15_CSE_A_3_2';
  const examQuestions = [
    {
      id: 1,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      subject: 'DSA & Aptitude',
      exam_date: '2026-12-15',
      question_type: 'coding',
      options: null,
      option_a: null,
      option_b: null,
      option_c: null,
      option_d: null,
      correct_option: null,
      correct_answer_index: null,
      accepted_answers: null,
      question: JSON.stringify({
        usageType: 'exam',
        kind: 'coding',
        title: 'Two Sum',
        testCases: [{ input: '1', output: '1' }],
      }),
    },
    {
      id: 2,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      subject: 'DSA & Aptitude',
      exam_date: '2026-12-15',
      question_type: 'mcq',
      options: '[]',
      option_a: null,
      option_b: null,
      option_c: null,
      option_d: null,
      correct_option: null,
      correct_answer_index: null,
      accepted_answers: '[]',
      question: JSON.stringify({
        usageType: 'exam',
        kind: 'aptitude',
        questionType: 'mcq',
        questionText: '2 + 3 = ?',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
      }),
    },
  ];

  // Separated by > 45 minutes so old 1800s bucketing would split into two rows
  const subs = [
    {
      id: 10,
      student_id: 0,
      question_id: 1,
      exam_id: examId,
      code: 'print(1)',
      language: 'python',
      passed_test_cases: 1,
      total_test_cases: 1,
      score: 100,
      status: 'Accepted',
      tab_switched: 0,
      created_at: new Date('2026-12-15T10:00:00Z'),
    },
    {
      id: 11,
      student_id: 0,
      question_id: 2,
      exam_id: examId,
      code: 'B. 5',
      language: 'aptitude',
      passed_test_cases: 0,
      total_test_cases: 1,
      score: 0, // legacy mis-graded 0 when options='[]'
      status: 'Wrong Answer',
      tab_switched: 0,
      created_at: new Date('2026-12-15T10:45:00Z'),
    },
  ];

  const mockQuery = async (sql) => {
    const s = String(sql);
    if (s.includes('FROM responses')) return [[]];
    if (s.includes('FROM code_submissions')) return [subs];
    if (s.includes('FROM questions')) return [examQuestions];
    return [[]];
  };

  await withStubbedRoutes(mockQuery, async ({ studentAuthRouter }) => {
    const prevHandler = findRouteHandler(studentAuthRouter, 'get', '/previous-scores');
    const req = {
      student: { rollNumber: process.env.MASTER_ROLL_NUMBER || 'MASTER01', isMaster: true },
    };
    const res = createMockRes();
    await prevHandler(req, res);

    assert.equal(res.statusCode, 200);
    const codingResults = Array.isArray(res.body)
      ? res.body.filter((r) => r.type === 'coding')
      : (res.body?.codingResults || []);
    assert.equal(codingResults.length, 1, 'Expected coding and aptitude merged in one attempt');
    const row = codingResults[0];
    assert.equal(row.coding_score, 1);
    assert.equal(row.coding_total, 1);
    assert.equal(row.aptitude_score, 1);
    assert.equal(row.aptitude_total, 1);
    assert.equal(row.score, 2);
    assert.equal(row.total_marks, 2);
  });
});

test('GET /admin/submissions heals aptitude scores even without includeCode', async () => {
  const queries = [];
  const subRows = [
    {
      id: 701,
      student_id: 42,
      question_id: 2,
      exam_id: '2026-12-15_CSE_A_3_2',
      language: 'aptitude',
      status: 'Wrong Answer',
      score: 0,
      passed_test_cases: 0,
      total_test_cases: 1,
      execution_time: 0,
      memory: 0,
      tab_switched: 0,
      created_at: new Date('2026-12-15T10:30:00Z'),
    },
  ];
  const qRows = [
    {
      id: 2,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      subject: 'Aptitude',
      exam_date: '2026-12-15',
      question_type: 'mcq',
      options: '[]',
      option_a: null,
      option_b: null,
      option_c: null,
      option_d: null,
      correct_option: null,
      correct_answer_index: null,
      accepted_answers: '[]',
      question: JSON.stringify({
        usageType: 'exam',
        kind: 'aptitude',
        questionType: 'mcq',
        questionText: '2 + 3 = ?',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
      }),
    },
  ];
  const mockQuery = async (sql) => {
    const s = String(sql);
    queries.push(s);
    if (s.includes('FROM code_submissions') && s.includes('ORDER BY created_at DESC')) return [subRows];
    if (s.includes('SELECT id, code FROM code_submissions')) return [[{ id: 701, code: 'B. 5' }]];
    if (s.includes('FROM students')) {
      return [[{ id: 42, full_name: 'Student One', roll_number: '23B81A0501', department: 'CSE', section: 'A', year: '3', semester: '2' }]];
    }
    if (s.includes('FROM questions')) return [qRows];
    return [[]];
  };

  await withStubbedRoutes(mockQuery, async ({ codingRouter }) => {
    const adminSubsHandler = findRouteHandler(codingRouter, 'get', '/admin/submissions');
    const req = { query: { examId: 'Exams' }, admin: { role: 'admin', department: null } };
    const res = createMockRes();
    await adminSubsHandler(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.submissions.length, 1);
    assert.equal(res.body.submissions[0].score, 100);
    assert.equal(res.body.submissions[0].status, 'Accepted');
    assert.equal(res.body.submissions[0].passed_test_cases, 1);
    assert.equal(res.body.submissions[0].assigned_aptitude_count, 1);
    assert.equal(res.body.submissions[0].code, undefined);
  });
});

test('frontend sources wire bulk aptitude saving, limit=200, and Coding/Aptitude breakdowns', () => {
  const apiSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'lib', 'api.ts'), 'utf8');
  assert.match(apiSrc, /saveAptitudeSubmissionsBulk/);
  assert.match(apiSrc, /\/aptitude-submissions\/bulk/);
  assert.match(apiSrc, /limit\s*=\s*200/);

  const examSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'pages', 'student', 'CodingExams.tsx'),
    'utf8'
  );
  assert.match(examSrc, /saveAptitudeSubmissionsBulk/);
  assert.match(examSrc, /CODING SCORE:/);
  assert.match(examSrc, /APTITUDE SCORE:/);

  const resultsSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'ResultsScores.tsx'),
    'utf8'
  );
  assert.match(resultsSrc, /aptitude_score/);
  assert.match(resultsSrc, /Aptitude Score/);

  const subsDashSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'pages', 'admin', 'SubmissionsDashboard.tsx'),
    'utf8'
  );
  assert.match(subsDashSrc, /Aptitude Score/);
  assert.match(subsDashSrc, /Aptitude: \{selectedSub\.aptitudeCorrectCount/);

  const prevScoresSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'pages', 'student', 'PreviousScores.tsx'),
    'utf8'
  );
  assert.match(prevScoresSrc, /Correct Answer/);
  assert.match(prevScoresSrc, /Wrong Answer/);
  assert.match(prevScoresSrc, /Your Answer/);

  assert.match(subsDashSrc, /handleRescoreAptitude/);
  assert.match(resultsSrc, /codingAPI\.rescoreAptitude/);
});

test('rescoreStoredAptitudeSubmissions backfills old aptitude rows in DB safely', async () => {
  const updates = [];
  const dbRows = [
    {
      id: 801,
      student_id: 42,
      question_id: 2,
      exam_id: '2026-12-15_CSE_A_3_2',
      code: 'B. 5',
      language: 'aptitude',
      score: 0,
      status: 'Wrong Answer',
      passed_test_cases: 0,
      total_test_cases: 1,
      question_department: 'CSE',
      question: JSON.stringify({
        usageType: 'exam',
        kind: 'aptitude',
        questionType: 'mcq',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
      }),
      question_type: 'mcq',
      options: '[]',
      option_a: null,
      option_b: null,
      option_c: null,
      option_d: null,
      correct_answer_index: null,
      correct_option: null,
      accepted_answers: '[]',
    },
    {
      id: 802,
      student_id: 42,
      question_id: 3,
      exam_id: '2026-12-15_CSE_A_3_2',
      code: '(Unanswered)',
      language: 'aptitude',
      score: 0,
      status: 'Unanswered',
      passed_test_cases: 0,
      total_test_cases: 1,
      question_department: 'CSE',
      question: JSON.stringify({
        usageType: 'exam',
        kind: 'aptitude',
        questionType: 'mcq',
        options: ['1', '2'],
        correctIndex: 0,
      }),
      question_type: 'mcq',
      options: '[]',
      option_a: null,
      option_b: null,
      option_c: null,
      option_d: null,
      correct_answer_index: null,
      correct_option: null,
      accepted_answers: '[]',
    },
  ];

  const mockDb = {
    query: async (sql, params) => {
      const s = String(sql);
      if (s.includes('FROM code_submissions cs')) return [dbRows];
      if (s.includes('UPDATE code_submissions')) {
        updates.push(params);
        return [{ affectedRows: 1 }];
      }
      return [[]];
    },
  };

  const summary = await rescoreStoredAptitudeSubmissions(mockDb);
  assert.equal(summary.totalScanned, 2);
  assert.equal(summary.updatedCount, 1);
  assert.deepEqual(updates, [[100, 'Accepted', 1, 1, 801]]);
});
