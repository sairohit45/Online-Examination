/**
 * backend/tests/codingExamScoring.test.js
 * Unit tests for Coding Exam question-based scoring (e.g., 2/2 and 1/2).
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseExamContextFromId,
  getAssignedQuestionsForExam,
  countAssignedQuestionsForExam,
  computeCodingExamScore,
} = require('../utils/codingExamScoring');

const sampleExamQuestions = [
  {
    id: 101,
    department: 'CSE(AI&ML)',
    section: 'A',
    year: '2nd Year',
    semester: 'I Sem',
    exam_date: '2026-12-09',
    assignedStudents: [],
  },
  {
    id: 102,
    department: 'CSE(AI&ML)',
    section: 'A',
    year: '2nd Year',
    semester: 'I Sem',
    exam_date: '2026-12-09',
    assignedStudents: [],
  },
  {
    id: 103,
    department: 'CSE(AI&ML)',
    section: 'A',
    year: '2nd Year',
    semester: 'I Sem',
    exam_date: '2026-12-09',
    assignedStudents: ['23251A6699'],
  },
];

test('parseExamContextFromId extracts date, dept, section, year, and semester', () => {
  const ctx = parseExamContextFromId('2026-12-09_CSE(AI&ML)_A_2nd Year_I Sem');
  assert.deepEqual(ctx, {
    dateStr: '2026-12-09',
    department: 'CSE(AI&ML)',
    section: 'A',
    year: '2nd Year',
    semester: 'I Sem',
  });
});

test('2 out of 2 questions scored 100 yields 2/2', () => {
  const examId = '2026-12-09_CSE(AI&ML)_A_2nd Year_I Sem';
  const subs = [
    { question_id: 101, score: 100, status: 'Accepted' },
    { question_id: 102, score: 100, status: 'Accepted' },
  ];

  const totalAssigned = countAssignedQuestionsForExam(sampleExamQuestions, {
    rollNumber: '23251A6601',
    department: 'CSE(AI&ML)',
    section: 'A',
    year: '2nd Year',
    semester: 'I Sem',
    examId,
    submittedQuestionIds: subs.map((s) => s.question_id),
  });

  assert.equal(totalAssigned, 2);
  const res = computeCodingExamScore(subs, totalAssigned);
  assert.equal(res.passedQuestions, 2);
  assert.equal(res.totalQuestions, 2);
  assert.equal(res.percentage, 100);
});

test('1 out of 2 questions executed/passed yields 1/2 even when unsubmitted Q2 is omitted or Q2 fails', () => {
  const examId = '2026-12-09_CSE(AI&ML)_A_2nd Year_I Sem';

  // Case A: student only submitted/executed 1 out of 2 questions
  const oneExecuted = [{ question_id: 101, score: 100, status: 'Accepted' }];
  const totalAssigned = countAssignedQuestionsForExam(sampleExamQuestions, {
    rollNumber: '23251A6602',
    examId,
    submittedQuestionIds: [101],
  });
  assert.equal(totalAssigned, 2);

  const resOneOnly = computeCodingExamScore(oneExecuted, totalAssigned);
  assert.equal(resOneOnly.passedQuestions, 1);
  assert.equal(resOneOnly.totalQuestions, 2);
  assert.equal(resOneOnly.percentage, 50);

  // Case B: student executed both, Q1 passed with 100, Q2 failed with partial score 55
  const onePassedOneFailed = [
    { question_id: 101, score: 100, status: 'Accepted' },
    { question_id: 102, score: 55, status: 'Failed' },
  ];
  const resPartial = computeCodingExamScore(onePassedOneFailed, totalAssigned);
  assert.equal(resPartial.passedQuestions, 1);
  assert.equal(resPartial.totalQuestions, 2);
});

test('duplicate attempts for the same question do not inflate passed count', () => {
  const res = computeCodingExamScore(
    [
      { question_id: 101, score: 100, status: 'Accepted' },
      { question_id: 101, score: 100, status: 'Accepted' },
      { question_id: 102, score: 0, status: 'Failed' },
    ],
    2
  );
  assert.equal(res.passedQuestions, 1);
  assert.equal(res.totalQuestions, 2);
});

test('Master student sees all exam questions bypassing per-student allowlists', () => {
  const prevRoll = process.env.MASTER_STUDENT_ROLL;
  const prevPass = process.env.MASTER_STUDENT_PASSWORD;
  const masterPath = require.resolve('../utils/masterStudent');
  const scoringPath = require.resolve('../utils/codingExamScoring');
  try {
    process.env.MASTER_STUDENT_ROLL = '22251A6601';
    process.env.MASTER_STUDENT_PASSWORD = 'test-master-password';
    delete require.cache[masterPath];
    delete require.cache[scoringPath];
    const { countAssignedQuestionsForExam: freshCount } = require('../utils/codingExamScoring');
    const totalForMaster = freshCount(sampleExamQuestions, {
      rollNumber: '22251A6601',
      examId: '2026-12-09_CSE(AI&ML)_A_2nd Year_I Sem',
    });
    assert.equal(totalForMaster, 3);
  } finally {
    if (prevRoll === undefined) delete process.env.MASTER_STUDENT_ROLL;
    else process.env.MASTER_STUDENT_ROLL = prevRoll;
    if (prevPass === undefined) delete process.env.MASTER_STUDENT_PASSWORD;
    else process.env.MASTER_STUDENT_PASSWORD = prevPass;
    delete require.cache[masterPath];
    delete require.cache[scoringPath];
  }
});

test('Global section ("ALL" / "Global") questions are counted for every available section on that date', () => {
  const mixedQuestions = [
    ...sampleExamQuestions,
    {
      id: 104,
      department: 'CSE(AI&ML)',
      section: 'ALL',
      year: '2nd Year',
      semester: 'I Sem',
      exam_date: '2026-12-09',
      assignedStudents: [],
    },
    {
      id: 105,
      department: 'CSE(AI&ML)',
      section: 'Global',
      year: '2nd Year',
      semester: 'I Sem',
      exam_date: '2026-12-10', // different date -> must not leak into 2026-12-09
      assignedStudents: [],
    },
  ];

  // Section A has 2 section-A questions + 1 Global question on 2026-12-09 = 3
  assert.equal(
    countAssignedQuestionsForExam(mixedQuestions, {
      rollNumber: '23251A6601',
      department: 'CSE(AI&ML)',
      section: 'A',
      year: '2nd Year',
      semester: 'I Sem',
      examId: '2026-12-09_CSE(AI&ML)_A_2nd Year_I Sem',
    }),
    3
  );

  // Section B has 0 section-B questions + 1 Global question on 2026-12-09 = 1
  assert.equal(
    countAssignedQuestionsForExam(mixedQuestions, {
      rollNumber: '23251A6602',
      department: 'CSE(AI&ML)',
      section: 'B',
      year: '2nd Year',
      semester: 'I Sem',
      examId: '2026-12-09_CSE(AI&ML)_B_2nd Year_I Sem',
    }),
    1
  );
});

test('getAssignedQuestionsForExam separates coding and aptitude IDs in ascending question order', () => {
  const mixedQuestions = [
    {
      id: 205,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      exam_date: '2026-12-15',
      isAptitude: true,
      assignedStudents: [],
    },
    {
      id: 202,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      exam_date: '2026-12-15',
      isAptitude: false,
      assignedStudents: [],
    },
    {
      id: 201,
      department: 'CSE',
      section: 'ALL',
      year: '3',
      semester: '2',
      exam_date: '2026-12-15',
      isAptitude: false,
      assignedStudents: [],
    },
    {
      id: 206,
      department: 'CSE',
      section: 'A',
      year: '3',
      semester: '2',
      exam_date: '2026-12-15',
      isAptitude: true,
      assignedStudents: ['23251A0599'],
    },
  ];

  const breakdown = getAssignedQuestionsForExam(mixedQuestions, {
    rollNumber: '23251A0501',
    department: 'CSE',
    section: 'A',
    year: '3',
    semester: '2',
    examId: '2026-12-15_CSE_A_3_2',
  });

  assert.equal(breakdown.totalQuestions, 3);
  assert.equal(breakdown.codingCount, 2);
  assert.equal(breakdown.aptitudeCount, 1);
  assert.deepEqual(breakdown.codingQuestionIds, [201, 202]);
  assert.deepEqual(breakdown.aptitudeQuestionIds, [205]);
});

test('codingPassed requires passing all test cases: 0/2, 1/2, 2/2, 3/3', () => {
  const nonePassed = computeCodingExamScore(
    [
      { question_id: 101, passed_test_cases: 0, total_test_cases: 2, score: 35, status: 'Failed' },
      { question_id: 102, passed_test_cases: 2, total_test_cases: 3, score: 67, status: 'Wrong Answer' },
    ],
    { totalQuestions: 2, codingCount: 2, aptitudeCount: 0 }
  );
  assert.equal(nonePassed.codingPassed, 0);
  assert.equal(nonePassed.codingTotal, 2);

  const onePassed = computeCodingExamScore(
    [
      { question_id: 101, passed_test_cases: 2, total_test_cases: 2, score: 100, status: 'Accepted' },
      { question_id: 102, passed_test_cases: 1, total_test_cases: 3, score: 33, status: 'Wrong Answer' },
    ],
    { totalQuestions: 2, codingCount: 2, aptitudeCount: 0 }
  );
  assert.equal(onePassed.codingPassed, 1);
  assert.equal(onePassed.codingTotal, 2);

  const allThreePassed = computeCodingExamScore(
    [
      { question_id: 101, passed_test_cases: 2, total_test_cases: 2, score: 100, status: 'Accepted' },
      { question_id: 102, passed_test_cases: 3, total_test_cases: 3, score: 100, status: 'Accepted' },
      { question_id: 103, passed_test_cases: 4, total_test_cases: 4, score: 100, status: 'Accepted' },
    ],
    { totalQuestions: 3, codingCount: 3, aptitudeCount: 0 }
  );
  assert.equal(allThreePassed.codingPassed, 3);
  assert.equal(allThreePassed.codingTotal, 3);
});
