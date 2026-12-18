'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { invalidateExamCache } = require('../utils/examReadCache');

function findRouteHandler(router, method, routePath) {
  const layer = router.stack.find(
    (l) => l.route && l.route.path === routePath && l.route.methods[method.toLowerCase()]
  );
  assert.ok(layer, `Expected route ${method.toUpperCase()} ${routePath}`);
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

function withStubbedAuth(mockQuery, fn) {
  invalidateExamCache();
  const dbPath = require.resolve('../config/db');
  const authPath = require.resolve('../routes/studentAuth');
  const prevDb = require.cache[dbPath];
  const prevAuth = require.cache[authPath];

  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: { query: mockQuery },
  };
  delete require.cache[authPath];

  try {
    const router = require('../routes/studentAuth');
    return fn(router);
  } finally {
    invalidateExamCache();
    delete require.cache[authPath];
    if (prevDb) require.cache[dbPath] = prevDb;
    else delete require.cache[dbPath];
    if (prevAuth) require.cache[authPath] = prevAuth;
  }
}

test('GET /previous-scores returns locked quiz & coding rows with redacted scores when turned off', async () => {
  const codingExamId = '2026-12-18_CSE_A_3_2';
  const mockQuery = async (sql) => {
    const s = String(sql);
    if (s.includes('FROM students WHERE roll_number')) {
      return [[{ id: 55, roll_number: '23251A0501', department: 'CSE', section: 'A', year: '3', semester: '2' }]];
    }
    if (s.includes('FROM responses r')) {
      return [[
        {
          id: 101,
          subject: 'Locked Quiz',
          score: 18,
          total_marks: 20,
          tab_switched: 0,
          submitted_at: new Date('2026-12-18T10:00:00Z'),
          exam_date: '2026-12-18',
          department: 'CSE',
          section: 'A',
          year: '3',
          semester: '2',
          type: 'mcq',
          question_ids: null,
        },
        {
          id: 102,
          subject: 'Open Quiz',
          score: 15,
          total_marks: 20,
          tab_switched: 0,
          submitted_at: new Date('2026-12-17T10:00:00Z'),
          exam_date: '2026-12-17',
          department: 'CSE',
          section: 'A',
          year: '3',
          semester: '2',
          type: 'mcq',
          question_ids: null,
        },
      ]];
    }
    if (s.includes('FROM code_submissions')) {
      return [[
        {
          id: 201,
          student_id: '55',
          question_id: 901,
          exam_id: codingExamId,
          code: 'print(1)',
          language: 'python',
          passed_test_cases: 1,
          total_test_cases: 1,
          score: 100,
          status: 'Accepted',
          tab_switched: 0,
          created_at: new Date('2026-12-18T09:00:00Z'),
        },
      ]];
    }
    if (s.includes('FROM questions')) {
      return [[
        {
          id: 901,
          department: 'CSE',
          section: 'A',
          year: '3',
          semester: '2',
          subject: 'DSA Lab',
          exam_date: '2026-12-18',
          question_type: 'coding',
          question: JSON.stringify({
            usageType: 'exam',
            kind: 'coding',
            showPrev: false,
            testCases: [{ input: '1', output: '1' }],
          }),
        },
      ]];
    }
    if (s.includes('FROM exam_configs')) {
      return [[
        { department: 'CSE', section: 'A', year: '3', semester: '2', subject: 'Locked Quiz', show_previous_scores: 0, exam_date: '2026-12-18' },
        { department: 'CSE', section: 'A', year: '3', semester: '2', subject: 'Open Quiz', show_previous_scores: 1, exam_date: '2026-12-17' },
      ]];
    }
    return [[]];
  };

  await withStubbedAuth(mockQuery, async (router) => {
    const handler = findRouteHandler(router, 'get', '/previous-scores');
    const res = createMockRes();
    await handler({ student: { rollNumber: '23251A0501', isMaster: false } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.length, 3);

    const lockedQuiz = res.body.find((r) => r.subject === 'Locked Quiz');
    assert.equal(lockedQuiz.is_locked, true);
    assert.equal(lockedQuiz.score, null);
    assert.equal(lockedQuiz.total_marks, null);

    const openQuiz = res.body.find((r) => r.subject === 'Open Quiz');
    assert.equal(openQuiz.is_locked, false);
    assert.equal(openQuiz.score, 15);
    assert.equal(openQuiz.total_marks, 20);

    const lockedCoding = res.body.find((r) => r.type === 'coding');
    assert.equal(lockedCoding.is_locked, true);
    assert.equal(lockedCoding.score, null);
    assert.equal(lockedCoding.total_marks, null);
    assert.equal(lockedCoding.coding_score, null);
    assert.equal(lockedCoding.coding_total, null);
    assert.equal(lockedCoding.aptitude_score, null);
    assert.equal(lockedCoding.aptitude_total, null);
  });
});

test('detail endpoints return 403 locked when previous score is turned off', async () => {
  const mockQuery = async (sql) => {
    const s = String(sql);
    if (s.includes('FROM responses WHERE id = ?')) {
      return [[{
        id: 101,
        roll_number: '23251A0501',
        department: 'CSE',
        section: 'A',
        year: '3',
        semester: '2',
        subject: 'Locked Quiz',
        exam_date: '2026-12-18',
      }]];
    }
    if (s.includes('FROM exam_configs')) {
      return [[{ department: 'CSE', section: 'A', year: '3', semester: '2', subject: 'Locked Quiz', show_previous_scores: 0, exam_date: '2026-12-18' }]];
    }
    if (s.includes('SELECT exam_id, student_id, created_at FROM code_submissions')) {
      return [[{ exam_id: '2026-12-18_CSE_A_3_2', student_id: '55', created_at: new Date() }]];
    }
    if (s.includes('FROM students WHERE roll_number')) {
      return [[{ id: 55, roll_number: '23251A0501', department: 'CSE', section: 'A', year: '3', semester: '2' }]];
    }
    if (s.includes('FROM code_submissions cs')) {
      return [[{
        id: 201,
        question_id: 901,
        question_raw: JSON.stringify({ usageType: 'exam', kind: 'coding', showPrev: false }),
      }]];
    }
    return [[]];
  };

  await withStubbedAuth(mockQuery, async (router) => {
    const quizDetailHandler = findRouteHandler(router, 'get', '/score-details/:responseId');
    const quizRes = createMockRes();
    await quizDetailHandler({ params: { responseId: '101' }, student: { rollNumber: '23251A0501' } }, quizRes);
    assert.equal(quizRes.statusCode, 403);
    assert.equal(quizRes.body.locked, true);

    const codingDetailHandler = findRouteHandler(router, 'get', '/coding-score-details/:id');
    const codingRes = createMockRes();
    await codingDetailHandler({ params: { id: '201' }, student: { rollNumber: '23251A0501' } }, codingRes);
    assert.equal(codingRes.statusCode, 403);
    assert.equal(codingRes.body.locked, true);
  });
});

test('PreviousScores UI renders Locked state for locked rows', () => {
  const src = fs.readFileSync(
    path.join(__dirname, '..', '..', 'src', 'pages', 'student', 'PreviousScores.tsx'),
    'utf8'
  );
  assert.match(src, /score\.is_locked/);
  assert.match(src, /renderLockedBadge/);
  assert.match(src, /Locked/);
});
