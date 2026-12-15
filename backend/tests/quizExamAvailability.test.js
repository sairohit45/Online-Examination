const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const {
  normalizeDepartment,
  normalizeExamDateOnly,
  isCodingPayloadRow,
  matchesQuizContext,
} = require('../utils/studentContextFilters');
const { invalidateExamCache } = require('../utils/examReadCache');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    set(key, val) {
      this.headers[key] = val;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    },
  };
}

function getRouteHandler(router, method, routePath) {
  const targetMethod = method.toLowerCase();
  const layer = router.stack.find(
    (l) => l.route && l.route.path === routePath && l.route.methods[targetMethod]
  );
  assert.ok(layer, `Expected ${method.toUpperCase()} ${routePath} route to exist`);
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

function formatExpectedLocalDate(dateVal) {
  const dt = new Date(dateVal);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

test('studentContextFilters date, coding payload exclusion, and multi-dept quiz matching', () => {
  assert.equal(normalizeExamDateOnly('2026-12-15'), '2026-12-15');
  assert.equal(normalizeExamDateOnly('2026-12-15T00:00:00.000Z'), '2026-12-15');
  assert.equal(normalizeExamDateOnly(new Date(2026, 11, 15, 0, 0, 0)), '2026-12-15');
  assert.equal(
    normalizeExamDateOnly('2026-12-14T18:30:00.000Z'),
    formatExpectedLocalDate('2026-12-14T18:30:00.000Z')
  );

  assert.equal(
    isCodingPayloadRow({ question: JSON.stringify({ usageType: 'exam', title: 'Two Sum' }) }),
    true
  );
  assert.equal(
    isCodingPayloadRow({ question: JSON.stringify({ usageType: 'practice', title: 'DFS' }) }),
    true
  );
  assert.equal(
    isCodingPayloadRow({ question: 'What is the time complexity of binary search?' }),
    false
  );

  const quizRow = {
    department: 'CSE(AI&ML)',
    year: '3',
    semester: '1',
    section: 'Global',
    subject: 'Data Structures & Algorithms',
    exam_date: new Date(2026, 11, 15, 0, 0, 0),
  };
  const studentCtx = {
    department: 'CSE (AI & ML)',
    year: '3rd Year',
    semester: 'I Sem',
    section: 'Section A',
    subject: 'Data Structures & Algorithms',
    exam_date: '2026-12-15',
  };
  assert.equal(matchesQuizContext(quizRow, studentCtx, { allowGlobal: true }), true);
  assert.equal(
    matchesQuizContext({ ...quizRow, section: 'Section B' }, studentCtx, { allowGlobal: true }),
    false
  );
  assert.equal(
    matchesQuizContext({ ...quizRow, department: 'AI & DS' }, { ...studentCtx, department: 'ECE' }, { allowGlobal: true }),
    false
  );
  assert.equal(
    matchesQuizContext({ ...quizRow, department: 'AI & DS' }, { ...studentCtx, department: 'AIDS' }, { allowGlobal: true }),
    true
  );
  assert.equal(
    matchesQuizContext(
      { department: 'AI&DS', year: '2', semester: '2', section: 'B', subject: 'DBMS', exam_date: '2026-12-15' },
      { department: 'AI & DS', year: '2nd Year', semester: 'II Sem', section: 'Section B', subject: 'DBMS', exam_date: '2026-12-15' },
      { allowGlobal: true }
    ),
    true
  );
});

test('Quiz exam availability, question lookup, attempt check, and submit across departments', async () => {
  const dbPath = require.resolve('../config/db');
  const studentAuthPath = require.resolve('../routes/studentAuth');
  const studentPath = require.resolve('../routes/student');

  const prevDbCache = require.cache[dbPath];
  const prevStudentAuthCache = require.cache[studentAuthPath];
  const prevStudentCache = require.cache[studentPath];

  const state = {
    students: [
      {
        id: 101,
        roll_number: '23251A6601',
        full_name: 'Ananya',
        department: 'CSE (AI & ML)',
        year: '3rd Year',
        semester: 'I Sem',
        section: 'Section A',
      },
    ],
    examConfigs: [
      {
        id: 1,
        department: 'CSE(AI&ML)',
        year: '3',
        semester: '1',
        section: 'ALL',
        subject: 'Operating Systems',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        time_limit: 45,
        question_count: 2,
        shuffle_questions: 0,
        show_previous_score: 1,
        is_active: 1,
      },
      {
        id: 2,
        department: 'AI & DS',
        year: '2nd Year',
        semester: 'II Sem',
        section: 'B',
        subject: 'DBMS',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        time_limit: 30,
        question_count: 1,
        shuffle_questions: 0,
        show_previous_score: 1,
        is_active: 1,
      },
      {
        id: 3,
        department: 'ECE',
        year: '4th Year',
        semester: '1',
        section: 'Section A',
        subject: 'VLSI',
        exam_date: null,
        time_limit: 60,
        question_count: 1,
        shuffle_questions: 0,
        show_previous_score: 0,
        is_active: 1,
      },
      {
        id: 4,
        department: 'CSE (AI & ML)',
        year: '3rd Year',
        semester: 'I Sem',
        section: 'A',
        subject: 'Hidden Exam',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        time_limit: 20,
        is_active: 0,
      },
    ],
    questions: [
      {
        id: 11,
        department: 'CSE - AI & ML',
        year: '3rd Year',
        semester: '1',
        section: 'ALL',
        subject: 'Operating Systems',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        question: 'Which scheduling algorithm can cause starvation?',
        question_type: 'mcq',
        options: JSON.stringify(['']),
        option_a: 'FCFS',
        option_b: 'Round Robin',
        option_c: 'SJF',
        option_d: 'FIFO',
        correct_option: 'C',
        correct_answer_index: null,
        accepted_answers: null,
        time_limit: 15,
      },
      {
        id: 12,
        department: 'CSE(AI&ML)',
        year: '3',
        semester: 'I Sem',
        section: 'Global',
        subject: 'Operating Systems',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        question: 'The ____ bit distinguishes user mode from kernel mode.',
        question_type: 'fill_blank',
        options: null,
        option_a: null,
        option_b: null,
        option_c: null,
        option_d: null,
        correct_option: null,
        correct_answer_index: null,
        accepted_answers: JSON.stringify(['mode']),
        time_limit: 15,
      },
      {
        id: 13,
        department: 'CSE(AI&ML)',
        year: '3',
        semester: '1',
        section: 'ALL',
        subject: 'Operating Systems',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        question: JSON.stringify({ usageType: 'exam', title: 'Coding Question Should Be Excluded' }),
        question_type: 'mcq',
        options: null,
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_option: 'A',
      },
      {
        id: 14,
        department: 'AI&DS',
        year: '2',
        semester: '2',
        section: 'Section B',
        subject: 'DBMS',
        exam_date: new Date(2026, 11, 15, 0, 0, 0),
        question: 'Which normal form eliminates transitive dependency?',
        question_type: 'mcq',
        options: JSON.stringify(['1NF', '2NF', '3NF', 'BCNF']),
        correct_option: 'C',
        correct_answer_index: 2,
      },
      {
        id: 15,
        department: 'E.C.E',
        year: '4',
        semester: 'I Sem',
        section: 'A',
        subject: 'VLSI',
        exam_date: null,
        question: 'CMOS stands for Complementary MOS.',
        question_type: 'mcq',
        options: JSON.stringify(['True', 'False']),
        correct_option: 'A',
        correct_answer_index: 0,
      },
    ],
    responses: [],
  };

  const mockDb = {
    async query(sql, params = []) {
      const upper = String(sql).replace(/\s+/g, ' ').trim().toUpperCase();

      if (upper.startsWith('INSERT INTO RESPONSES')) {
        const colMatch = sql.match(/INSERT\s+INTO\s+responses\s*\(([^)]+)\)\s*VALUES/i);
        const cols = colMatch ? colMatch[1].split(',').map((c) => c.trim().toLowerCase()) : [];
        const record = {
          id: 900 + state.responses.length + 1,
          submitted_at: new Date(2026, 11, 15, 10, 0, 0),
        };
        cols.forEach((col, idx) => {
          record[col] = params[idx];
        });
        state.responses.push(record);
        return [{ insertId: record.id, affectedRows: 1 }];
      }

      if (upper.includes('FROM STUDENTS')) {
        const idOrRoll = params[0];
        const rows = state.students.filter(
          (s) => s.id === idOrRoll || String(s.roll_number).toUpperCase() === String(idOrRoll || '').toUpperCase()
        );
        return [rows];
      }

      if (upper.includes('FROM EXAM_CONFIGS')) {
        let rows = state.examConfigs;
        if (upper.includes('IS_ACTIVE = 1')) {
          rows = rows.filter((c) => Number(c.is_active) === 1);
        }
        if (upper.includes('DEPARTMENT') && params[0]) {
          const normParam = normalizeDepartment(params[0]);
          rows = rows.filter((c) => normalizeDepartment(c.department) === normParam);
        }
        return [rows];
      }

      if (upper.includes('FROM QUESTIONS')) {
        let rows = state.questions;
        if (upper.includes('DEPARTMENT') && params[0]) {
          const normParam = normalizeDepartment(params[0]);
          rows = rows.filter((q) => normalizeDepartment(q.department) === normParam);
        }
        return [rows];
      }

      if (upper.includes('FROM RESPONSES')) {
        const hasRoll = upper.includes('ROLL_NUMBER');
        const hasDept = upper.includes('DEPARTMENT');
        const rollIdx = hasRoll && upper.indexOf('ROLL_NUMBER') < (hasDept ? upper.indexOf('DEPARTMENT') : Infinity) ? 0 : (hasDept && hasRoll ? 1 : -1);
        const deptIdx = hasDept ? (hasRoll && rollIdx === 0 ? 1 : 0) : -1;
        const roll = rollIdx >= 0 ? String(params[rollIdx] || '').trim().toLowerCase() : '';
        const deptParam = deptIdx >= 0 && params[deptIdx] ? normalizeDepartment(params[deptIdx]) : '';
        const rows = state.responses.filter((r) => {
          if (roll && String(r.roll_number || '').trim().toLowerCase() !== roll) return false;
          if (deptParam && normalizeDepartment(r.department) !== deptParam) return false;
          return true;
        });
        return [rows];
      }

      return [[]];
    },
  };

  delete require.cache[studentAuthPath];
  delete require.cache[studentPath];
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: mockDb };

  const studentAuthRouter = require('../routes/studentAuth');
  const studentRouter = require('../routes/student');

  try {
    invalidateExamCache();

    // 1. Available Exams normalizes CSE (AI & ML) -> CSE(AI&ML), Global section, and returns plain YYYY-MM-DD
    const availHandler = getRouteHandler(studentAuthRouter, 'get', '/available-exams');
    const availReq = {
      student: {
        id: 101,
        rollNumber: '23251A6601',
        department: 'CSE (AI & ML)',
        year: '3rd Year',
        semester: 'I Sem',
        section: 'Section A',
      },
      query: {},
    };
    const availRes = createMockRes();
    await availHandler(availReq, availRes);
    assert.equal(availRes.statusCode, 200);
    assert.equal(availRes.body.length, 1);
    assert.equal(availRes.body[0].subject, 'Operating Systems');
    assert.equal(availRes.body[0].exam_date, '2026-12-15');
    assert.equal(availRes.body[0].question_count, 2);

    // 2. GET /questions matches CSE (AI & ML) + handles shifted ISO examDate + filters blank [''] options + excludes coding JSON
    const questionsHandler = getRouteHandler(studentRouter, 'get', '/questions');
    const shiftedIsoForDec15 = new Date(2026, 11, 15, 0, 0, 0).toISOString();
    const cseReq = {
      query: {
        department: 'CSE(AI&ML', // even malformed stripped parens from old callers or spaces match!
        section: 'Section A',
        year: '3rd Year',
        semester: 'I Sem',
        subject: 'Operating Systems',
        examDate: shiftedIsoForDec15,
      },
    };
    const cseRes = createMockRes();
    await questionsHandler(cseReq, cseRes);
    assert.equal(cseRes.statusCode, 200);
    assert.equal(cseRes.body.length, 2);
    assert.deepEqual(cseRes.body[0].options, ['FCFS', 'Round Robin', 'SJF', 'FIFO']);
    assert.equal(cseRes.body[1].question_type, 'fill_blank');

    // 3. GET /questions works across other departments (AI & DS, ECE undated fallback)
    const aidsRes = createMockRes();
    await questionsHandler(
      {
        query: {
          department: 'AI & DS',
          section: 'B',
          year: '2nd Year',
          semester: 'II Sem',
          subject: 'DBMS',
          examDate: '2026-12-15',
        },
      },
      aidsRes
    );
    assert.equal(aidsRes.statusCode, 200);
    assert.equal(aidsRes.body.length, 1);
    assert.equal(aidsRes.body[0].question, 'Which normal form eliminates transitive dependency?');

    const eceRes = createMockRes();
    await questionsHandler(
      {
        query: {
          department: 'ECE',
          section: 'Section A',
          year: '4th Year',
          semester: '1',
          subject: 'VLSI',
          examDate: '2026-12-15',
        },
      },
      eceRes
    );
    assert.equal(eceRes.statusCode, 200);
    assert.equal(eceRes.body.length, 1);
    assert.equal(eceRes.body[0].subject, 'VLSI');

    // 4. GET /exam-config matches CSE (AI & ML) -> CSE(AI&ML) Global active config
    const examConfigHandler = getRouteHandler(studentRouter, 'get', '/exam-config');
    const cfgRes = createMockRes();
    await examConfigHandler(
      {
        query: {
          department: 'CSE (AI & ML)',
          section: 'Section A',
          year: '3rd Year',
          semester: 'I Sem',
          subject: 'Operating Systems',
          examDate: shiftedIsoForDec15,
        },
      },
      cfgRes
    );
    assert.equal(cfgRes.statusCode, 200);
    assert.equal(Boolean(cfgRes.body.is_active), true);
    assert.equal(cfgRes.body.time_limit, 45);
    assert.equal(normalizeExamDateOnly(cfgRes.body.exam_date), '2026-12-15');

    // 5. POST /submit-exam scores & stores canonical YYYY-MM-DD exam_date, then GET /check-attempt blocks retake
    const submitHandler = getRouteHandler(studentRouter, 'post', '/submit-exam');
    const submitRes = createMockRes();
    await submitHandler(
      {
        body: {
          rollNumber: '23251A6601',
          name: 'Ananya',
          department: 'CSE (AI & ML)',
          section: 'Section A',
          year: '3rd Year',
          semester: 'I Sem',
          subject: 'Operating Systems',
          examDate: shiftedIsoForDec15,
          answers: { 11: 'C', 12: 'mode' },
          tabSwitched: false,
        },
      },
      submitRes
    );
    assert.equal(submitRes.statusCode, 200);
    assert.equal(submitRes.body.score, 2);
    assert.equal(submitRes.body.totalMarks, 2);
    assert.equal(state.responses.length, 1);
    assert.equal(normalizeExamDateOnly(state.responses[0].exam_date), '2026-12-15');

    const checkAttemptHandler = getRouteHandler(studentRouter, 'get', '/check-attempt');
    const attemptRes = createMockRes();
    await checkAttemptHandler(
      {
        query: {
          rollNumber: '23251A6601',
          department: 'CSE(AI&ML)',
          section: 'A',
          year: '3',
          semester: '1',
          subject: 'Operating Systems',
          examDate: '2026-12-15',
        },
      },
      attemptRes
    );
    assert.equal(attemptRes.statusCode, 200);
    assert.equal(attemptRes.body.isDuplicate, true);
  } finally {
    invalidateExamCache();
    delete require.cache[studentAuthPath];
    delete require.cache[studentPath];
    if (prevDbCache) require.cache[dbPath] = prevDbCache;
    else delete require.cache[dbPath];
    if (prevStudentAuthCache) require.cache[studentAuthPath] = prevStudentAuthCache;
    if (prevStudentCache) require.cache[studentPath] = prevStudentCache;
  }
});
