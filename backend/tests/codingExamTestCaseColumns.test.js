const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');
const readRel = (relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

function loadCodingSummaryModule() {
  const esbuildPath = path.join(ROOT, 'node_modules', 'esbuild');
  if (!fs.existsSync(esbuildPath)) return null;
  const esbuild = require(esbuildPath);
  const tsSource = readRel('src/lib/coding-exam-summary.ts');
  const { code } = esbuild.transformSync(tsSource, {
    loader: 'ts',
    format: 'cjs',
    target: 'es2020',
  });
  const mod = { exports: {} };
  const fn = vm.runInNewContext(`(function(exports, require, module) { ${code}\n})`, {
    console,
  });
  fn(mod.exports, require, mod);
  return mod.exports;
}

test('SubmissionsDashboard and backend attach and render dynamic per-question coding test-case columns', () => {
  const codingRoute = readRel('backend/routes/coding.js');
  const dashboardTsx = readRel('src/pages/admin/SubmissionsDashboard.tsx');

  assert.match(codingRoute, /row\.assigned_coding_questions\s*=/);
  assert.match(dashboardTsx, /extractCodingQuestionColumns/);
  assert.match(dashboardTsx, /codingQuestionColumns\.map/);
  assert.match(dashboardTsx, /sub\.codingTestCasesByQuestion\?\.\[col\.questionId\]/);
  assert.match(dashboardTsx, /\{sub\.codingPassedCount\}\/\{sub\.totalCodingQuestions\}/);
  assert.doesNotMatch(dashboardTsx, /Passed TC \(1st Q\)/);
  assert.doesNotMatch(dashboardTsx, /Passed TC \(2nd Q\)/);
});

test('shuffled coding questions align by questionId and auto-create 3rd coding question column', (t) => {
  const mod = loadCodingSummaryModule();
  if (!mod) {
    t.skip('Root esbuild dependency not available to transpile TypeScript module');
    return;
  }

  const { summarizeCodingExamSubmissions, extractCodingQuestionColumns } = mod;

  // Exam pool has 3 coding questions (101, 102, 103) plus 1 aptitude question (201).
  // Student A attempted 103 first, then 101 (shuffled order).
  // Student B attempted 102 and 103 (different assigned subset), plus retry with higher passedTC on partial score.
  const rawSubmissions = [
    {
      id: 1,
      roll_number: '23251A0501',
      student_name: 'Alice',
      exam_id: '2026-12-15_CSE_A_3_2',
      question_id: 103,
      question_title: 'Balanced Stack',
      language: 'python',
      status: 'Accepted',
      score: 100,
      passed_test_cases: 5,
      total_test_cases: 5,
      assigned_questions_count: 4,
      assigned_coding_count: 3,
      assigned_aptitude_count: 1,
      assigned_coding_question_ids: [101, 102, 103],
      assigned_coding_questions: [
        { id: 101, title: 'Reverse Array' },
        { id: 102, title: 'Binary Search' },
        { id: 103, title: 'Balanced Stack' },
      ],
      created_at: '2026-12-15T10:00:00Z',
    },
    {
      id: 2,
      roll_number: '23251A0501',
      student_name: 'Alice',
      exam_id: '2026-12-15_CSE_A_3_2',
      question_id: 101,
      question_title: 'Reverse Array',
      language: 'python',
      status: 'Wrong Answer',
      score: 60,
      passed_test_cases: 3,
      total_test_cases: 5,
      created_at: '2026-12-15T10:05:00Z',
    },
    {
      id: 3,
      roll_number: '23251A0501',
      student_name: 'Alice',
      exam_id: '2026-12-15_CSE_A_3_2',
      question_id: 201,
      question_title: 'Time Complexity MCQ',
      language: 'aptitude',
      is_aptitude: true,
      status: 'Accepted',
      score: 100,
      passed_test_cases: 1,
      total_test_cases: 1,
      created_at: '2026-12-15T10:06:00Z',
    },
    {
      id: 4,
      roll_number: '23251A0502',
      student_name: 'Bob',
      exam_id: '2026-12-15_CSE_A_3_2',
      question_id: 102,
      question_title: 'Binary Search',
      language: 'c',
      status: 'Wrong Answer',
      score: 40,
      passed_test_cases: 1,
      total_test_cases: 4,
      assigned_questions_count: 3,
      assigned_coding_count: 2,
      assigned_aptitude_count: 1,
      assigned_coding_question_ids: [102, 103],
      assigned_coding_questions: [
        { id: 102, title: 'Binary Search' },
        { id: 103, title: 'Balanced Stack' },
      ],
      created_at: '2026-12-15T10:01:00Z',
    },
    {
      id: 5,
      roll_number: '23251A0502',
      student_name: 'Bob',
      exam_id: '2026-12-15_CSE_A_3_2',
      question_id: 102,
      question_title: 'Binary Search',
      language: 'c',
      status: 'Wrong Answer',
      score: 40,
      passed_test_cases: 2,
      total_test_cases: 4,
      created_at: '2026-12-15T10:03:00Z',
    },
    {
      id: 6,
      roll_number: '23251A0502',
      student_name: 'Bob',
      exam_id: '2026-12-15_CSE_A_3_2',
      question_id: 103,
      question_title: 'Balanced Stack',
      language: 'c',
      status: 'Wrong Answer',
      score: 40,
      passed_test_cases: 2,
      total_test_cases: 5,
      created_at: '2026-12-15T10:04:00Z',
    },
  ];

  const summaries = summarizeCodingExamSubmissions(rawSubmissions);
  assert.equal(summaries.length, 2);

  const columns = extractCodingQuestionColumns(summaries);
  assert.deepEqual(JSON.parse(JSON.stringify(columns)), [
    { questionId: 101, title: 'Reverse Array' },
    { questionId: 102, title: 'Binary Search' },
    { questionId: 103, title: 'Balanced Stack' },
  ]);

  const alice = summaries.find((s) => s.rollNumber === '23251A0501');
  const bob = summaries.find((s) => s.rollNumber === '23251A0502');

  assert.equal(alice.codingTestCasesByQuestion[101].passed, 3);
  assert.equal(alice.codingTestCasesByQuestion[101].total, 5);
  assert.equal(alice.codingTestCasesByQuestion[102], undefined);
  assert.equal(alice.codingTestCasesByQuestion[103].passed, 5);
  assert.equal(alice.codingTestCasesByQuestion[103].total, 5);

  assert.equal(bob.codingTestCasesByQuestion[101], undefined);
  assert.equal(bob.codingTestCasesByQuestion[102].passed, 2);
  assert.equal(bob.codingTestCasesByQuestion[102].total, 4);
  assert.equal(bob.codingTestCasesByQuestion[103].passed, 2);
  assert.equal(bob.codingTestCasesByQuestion[103].total, 5);
});
