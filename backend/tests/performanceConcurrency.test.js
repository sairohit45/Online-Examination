'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const { verifyPassword, shutdownPasswordPool } = require('../utils/passwordVerify');
const { invalidateExamCache } = require('../utils/examReadCache');

test.after(async () => {
  await shutdownPasswordPool();
});

test('verifyPassword validates matching and non-matching bcrypt hashes via worker_threads', async () => {
  const hash = await bcrypt.hash('StudentPass!123', 8);
  const [ok, bad] = await Promise.all([
    verifyPassword('StudentPass!123', hash),
    verifyPassword('WrongPass!123', hash),
  ]);
  assert.equal(ok, true);
  assert.equal(bad, false);
});

test('GET /available-coding-exams caches catalog across concurrent students', async () => {
  invalidateExamCache();
  const dbPath = require.resolve('../config/db');
  const studentAuthPath = require.resolve('../routes/studentAuth');
  const prevDb = require.cache[dbPath];
  const prevAuth = require.cache[studentAuthPath];

  let questionTableScans = 0;
  const fakeQuestions = [
    ...Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      subject: 'OS',
      exam_date: '2026-12-15',
      question: `Plain quiz question ${i + 1}`,
    })),
    {
      id: 100,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      subject: 'Coding Assessment',
      exam_date: '2026-12-15',
      question: JSON.stringify({
        usageType: 'exam',
        kind: 'coding',
        isActive: true,
        timer: 90,
      }),
    },
  ];

  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: {
      query: async (sql, params) => {
        const s = String(sql);
        if (s.includes('FROM students')) {
          return [[{ department: 'CSE', section: 'A', year: '3', semester: '2' }]];
        }
        if (s.includes('FROM questions')) {
          questionTableScans++;
          return [fakeQuestions];
        }
        return [[]];
      },
    },
  };
  delete require.cache[studentAuthPath];

  try {
    const studentAuthRouter = require('../routes/studentAuth');
    const layer = studentAuthRouter.stack.find(
      (l) => l.route && l.route.path === '/available-coding-exams' && l.route.methods.get
    );
    assert.ok(layer, 'Expected GET /available-coding-exams route');
    const handler = layer.route.stack[layer.route.stack.length - 1].handle;

    const responses = await Promise.all(
      Array.from({ length: 25 }, (_, i) => {
        const res = {
          statusCode: 200,
          body: null,
          status(code) { this.statusCode = code; return this; },
          json(payload) { this.body = payload; return this; },
        };
        return handler({ student: { rollNumber: `23251A05${String(i).padStart(2, '0')}`, isMaster: false } }, res).then(() => res);
      })
    );

    assert.equal(questionTableScans, 1, 'Expected questions catalog scan to be coalesced and cached');
    assert.ok(responses.every((r) => r.statusCode === 200 && Array.isArray(r.body) && r.body.length === 1));
  } finally {
    invalidateExamCache();
    delete require.cache[studentAuthPath];
    if (prevDb) require.cache[dbPath] = prevDb;
    else delete require.cache[dbPath];
    if (prevAuth) require.cache[studentAuthPath] = prevAuth;
  }
});

test('runCodeHandler evaluates test cases concurrently after first-case check and masks hidden cases', async () => {
  invalidateExamCache();
  const dbPath = require.resolve('../config/db');
  const codingPath = require.resolve('../routes/coding');
  const judge0Path = require.resolve('../utils/judge0Client');
  const prevDb = require.cache[dbPath];
  const prevCoding = require.cache[codingPath];
  const prevJudge0 = require.cache[judge0Path];

  let activeCalls = 0;
  let maxConcurrentSeen = 0;

  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: {
      query: async () => [[{
        question: JSON.stringify({
          testCases: [
            { input: '1', output: '1' },
            { input: '2', output: '2' },
            { input: '3', output: '3' },
            { input: '4', output: '4' },
            { input: '5', output: '5' },
          ],
          hiddenCases: [
            { input: 'secret', output: 'secret' },
          ],
        }),
      }]],
    },
  };
  require.cache[judge0Path] = {
    id: judge0Path,
    filename: judge0Path,
    loaded: true,
    exports: {
      submitJudge0: async (body) => {
        activeCalls++;
        if (activeCalls > maxConcurrentSeen) maxConcurrentSeen = activeCalls;
        await new Promise((r) => setTimeout(r, 20));
        activeCalls--;
        return {
          stdout: body.stdin,
          stderr: '',
          compile_output: '',
          status: { id: 3, description: 'Accepted' },
        };
      },
    },
  };
  delete require.cache[codingPath];

  try {
    const { runCodeHandler } = require('../routes/coding');
    const res = {
      statusCode: 200,
      body: null,
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.body = payload; return this; },
    };

    await runCodeHandler({
      body: { code: 'print(input())', language: 'python', questionId: 42, isSubmit: true },
    }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.passed, 6);
    assert.equal(res.body.total, 6);
    assert.equal(res.body.result, 'Accepted');
    assert.ok(maxConcurrentSeen >= 2, `Expected parallel Judge0 test-case batching, saw max=${maxConcurrentSeen}`);
    assert.equal(res.body.detailedResults[5].input, '(hidden)');
    assert.equal(res.body.detailedResults[5].expectedOutput, '(hidden)');
  } finally {
    invalidateExamCache();
    delete require.cache[codingPath];
    if (prevDb) require.cache[dbPath] = prevDb;
    else delete require.cache[dbPath];
    if (prevJudge0) require.cache[judge0Path] = prevJudge0;
    else delete require.cache[judge0Path];
    if (prevCoding) require.cache[codingPath] = prevCoding;
  }
});
