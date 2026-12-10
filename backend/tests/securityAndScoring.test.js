'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { scoreQuestionSet, resolveCorrectIndex } = require('../utils/quizScoring');

describe('Quiz & Fill-in-the-Blank Scoring Engine', () => {
  it('scores letter, numeric index, and normalized option text accurately', () => {
    const questions = [
      {
        id: 101,
        question_type: 'mcq',
        option_a: 'O(1)',
        option_b: 'O(log N)',
        option_c: 'O(N)',
        option_d: 'O(N^2)',
        correct_option: 'B',
      },
      {
        id: 102,
        question_type: 'mcq',
        options: JSON.stringify(['Stack', 'Queue', 'Heap', 'Trie']),
        correct_answer_index: 2,
      },
    ];

    assert.equal(resolveCorrectIndex(questions[0]), 1);
    assert.equal(resolveCorrectIndex(questions[1]), 2);

    assert.equal(scoreQuestionSet(questions, { 101: 'b', 102: 'Heap' }), 2);
    assert.equal(scoreQuestionSet(questions, { 101: '1', 102: '2' }), 2);
    assert.equal(scoreQuestionSet(questions, { 101: 'O(N)', 102: 'Queue' }), 0);
  });

  it('scores fill_blank questions against accepted_answers and ignores blank submissions', () => {
    const questions = [
      {
        id: 201,
        question_type: 'fill_blank',
        accepted_answers: JSON.stringify(['strcmp', 'std::strcmp']),
      },
    ];

    assert.equal(scoreQuestionSet(questions, { 201: '  strcmp  ' }), 1);
    assert.equal(scoreQuestionSet(questions, { 201: '' }), 0);
    assert.equal(scoreQuestionSet(questions, {}), 0);
  });
});

describe('Master Student Environment Gate', () => {
  const originalRoll = process.env.MASTER_STUDENT_ROLL;
  const originalPass = process.env.MASTER_STUDENT_PASSWORD;
  const modulePath = require.resolve('../utils/masterStudent');

  afterEach(() => {
    delete require.cache[modulePath];
    if (originalRoll === undefined) delete process.env.MASTER_STUDENT_ROLL;
    else process.env.MASTER_STUDENT_ROLL = originalRoll;
    if (originalPass === undefined) delete process.env.MASTER_STUDENT_PASSWORD;
    else process.env.MASTER_STUDENT_PASSWORD = originalPass;
  });

  it('remains disabled when MASTER_STUDENT_ROLL or PASSWORD is missing', () => {
    delete process.env.MASTER_STUDENT_ROLL;
    delete process.env.MASTER_STUDENT_PASSWORD;
    delete require.cache[modulePath];

    const master = require('../utils/masterStudent');
    assert.equal(master.isMasterConfigured, false);
    assert.equal(master.isMasterRoll('MASTER'), false);
    assert.equal(master.isMasterRoll('23251A0501'), false);
  });

  it('matches configured roll number case-insensitively when env vars are set', () => {
    process.env.MASTER_STUDENT_ROLL = '23251A9999';
    process.env.MASTER_STUDENT_PASSWORD = 'SecretTestPassword!1';
    delete require.cache[modulePath];

    const master = require('../utils/masterStudent');
    assert.equal(master.isMasterConfigured, true);
    assert.equal(master.isMasterRoll('23251a9999'), true);
    assert.equal(master.isMasterRoll('OTHER'), false);
  });
});

describe('OTP Fail-Closed Production Check', () => {
  it('refuses OTP send in production when BREVO_API_KEY is absent', async () => {
    const prevEnv = process.env.NODE_ENV;
    const prevKey = process.env.BREVO_API_KEY;
    const prevBypass = process.env.ALLOW_TEST_OTP_BYPASS;

    try {
      process.env.NODE_ENV = 'production';
      delete process.env.BREVO_API_KEY;
      process.env.ALLOW_TEST_OTP_BYPASS = 'true';

      const { sendOTP } = require('../utils/email');
      const result = await sendOTP('test@test.com', '123456');
      assert.equal(result.success, false);
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
      if (prevKey === undefined) delete process.env.BREVO_API_KEY;
      else process.env.BREVO_API_KEY = prevKey;
      if (prevBypass === undefined) delete process.env.ALLOW_TEST_OTP_BYPASS;
      else process.env.ALLOW_TEST_OTP_BYPASS = prevBypass;
    }
  });
});

describe('Backend Security Hardening Regressions', () => {
  const readBackend = (relPath) =>
    fs.readFileSync(path.join(__dirname, '..', relPath), 'utf8');

  it('disables x-powered-by, orders rate limiters first, and omits hardcoded dept passwords in server.js', () => {
    const serverSrc = readBackend('server.js');
    assert.match(serverSrc, /app\.disable\(['"]x-powered-by['"]\)/);
    assert.doesNotMatch(serverSrc, /Gnitsexam@2026|Admin@2026/);

    const limiterIdx = serverSrc.indexOf("app.use('/api/student-auth/login', loginLimiter)");
    const mountIdx = serverSrc.indexOf("app.use('/api/student-auth', studentAuthRoutes)");
    assert.ok(limiterIdx !== -1 && mountIdx !== -1 && limiterIdx < mountIdx);
  });

  it('sources RapidAPI credentials exclusively from JUDGE0_API_KEY without hardcoded literals', () => {
    const judge0Src = readBackend('utils/judge0Client.js');
    assert.match(judge0Src, /process\.env\.JUDGE0_API_KEY/);
    assert.doesNotMatch(judge0Src, /['"]X-RapidAPI-Key['"]\s*:\s*['"][A-Za-z0-9_-]{16,}['"]/i);
    assert.match(readBackend('routes/student.js'), /submitJudge0/);
    assert.match(readBackend('routes/coding.js'), /submitJudge0/);
    assert.match(readBackend('services/executionEngine.js'), /submitJudge0/);
  });

  it('protects bulk student directory endpoints with requireAdminOrITAdmin', () => {
    const authSrc = readBackend('routes/studentAuth.js');
    assert.match(authSrc, /(?:const|function)\s+requireAdminOrITAdmin/);
    assert.match(authSrc, /router\.get\(['"]\/all['"],\s*requireAdminOrITAdmin/);
    assert.match(authSrc, /router\.delete\(['"]\/:id['"],\s*requireAdminOrITAdmin/);
    assert.match(authSrc, /router\.post\(['"]\/promote['"],\s*requireAdminOrITAdmin/);
    assert.match(authSrc, /crypto\.randomInt/);
  });

  it('protects hidden test cases and limits playground stdin size in coding.js', () => {
    const codingSrc = readBackend('routes/coding.js');
    assert.match(codingSrc, /32\s*\*\s*1024/);
    assert.match(codingSrc, /authMiddleware/);
  });
});
