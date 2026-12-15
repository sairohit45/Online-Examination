const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { computeCodingExamScore, buildAptitudeReviewItem } = require('../utils/codingExamScoring');

const ROOT = path.resolve(__dirname, '..', '..');
const readRel = (relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('computeCodingExamScore calculates coding and aptitude breakdown with unanswered assigned questions', () => {
  const submissions = [
    { question_id: 101, language: 'python', score: 100, status: 'Accepted' },
    { question_id: 102, language: 'data_structures_c', score: 50, status: 'Wrong Answer' },
    { question_id: 201, language: 'aptitude', score: 100, status: 'Accepted' },
    { question_id: 202, language: 'aptitude', score: 0, status: 'Wrong Answer' },
  ];

  const assignedInfo = {
    totalQuestions: 5,
    codingCount: 2,
    aptitudeCount: 3, // includes unanswered Q203
    codingQuestionIds: [101, 102],
    aptitudeQuestionIds: [201, 202, 203],
  };

  const result = computeCodingExamScore(submissions, assignedInfo);
  assert.deepEqual(result, {
    passedQuestions: 2,
    totalQuestions: 5,
    codingPassed: 1,
    codingTotal: 2,
    aptitudeScore: 1,
    aptitudeTotal: 3,
    attemptedQuestions: 4,
    percentage: 40,
  });
});

test('computeCodingExamScore deduplicates best score per question and identifies aptitude from assigned IDs', () => {
  const submissions = [
    { question_id: 201, language: 'aptitude', score: 0, status: 'Wrong Answer' },
    { question_id: 201, language: 'aptitude', score: 100, status: 'Accepted' },
    { question_id: 202, language: '', score: 100, status: 'Accepted' },
  ];

  const assignedInfo = {
    totalQuestions: 2,
    codingCount: 0,
    aptitudeCount: 2,
    codingQuestionIds: [],
    aptitudeQuestionIds: [201, 202],
  };

  const result = computeCodingExamScore(submissions, assignedInfo);
  assert.deepEqual(result, {
    passedQuestions: 2,
    totalQuestions: 2,
    codingPassed: 0,
    codingTotal: 0,
    aptitudeScore: 2,
    aptitudeTotal: 2,
    attemptedQuestions: 2,
    percentage: 100,
  });
});

test('computeCodingExamScore preserves numeric totalAssignedQuestions compatibility', () => {
  const submissions = [
    { question_id: 1, language: 'c', score: 100, status: 'Accepted' },
    { question_id: 2, language: 'aptitude', score: 100, status: 'Accepted' },
  ];

  const result = computeCodingExamScore(submissions, 4);
  assert.equal(result.passedQuestions, 2);
  assert.equal(result.totalQuestions, 4);
  assert.equal(result.codingPassed, 1);
  assert.equal(result.aptitudeScore, 1);
  assert.equal(result.percentage, 50);
});

test('studentAuth routes and PreviousScores page expose aptitude score fields and UI', () => {
  const studentAuth = readRel('backend/routes/studentAuth.js');
  const previousScores = readRel('src/pages/student/PreviousScores.tsx');

  assert.match(studentAuth, /aptitude_score:\s*aptitudeScore/);
  assert.match(studentAuth, /aptitude_total:\s*aptitudeTotal/);
  assert.match(studentAuth, /aptitudeScore,/);
  assert.match(studentAuth, /aptitudeTotal,/);

  assert.match(previousScores, /Aptitude Score/);
  assert.match(previousScores, /score\.aptitude_score/);
  assert.match(previousScores, /codingDetail\.summary\.aptitudeScore/);
  assert.match(studentAuth, /aptitudeQuestions/);
  assert.match(previousScores, /codingDetail\.aptitudeQuestions/);
  assert.match(previousScores, /student_answer_letter/);
  assert.match(previousScores, /correct_option_letter/);
});

test('buildAptitudeReviewItem maps submitted and unanswered aptitude options for Quiz-style review', () => {
  const questionRow = {
    id: 301,
    subject: 'DSA',
    question_type: 'mcq',
    options: JSON.stringify(['Queue', 'Stack', 'Tree', 'Graph']),
    correct_answer_index: 1,
    question: JSON.stringify({
      usageType: 'exam',
      kind: 'aptitude',
      title: 'LIFO Structure',
      description: 'Which structure uses LIFO?',
      options: ['Queue', 'Stack', 'Tree', 'Graph'],
      correctIndex: 1,
    }),
  };

  const wrongSub = buildAptitudeReviewItem(questionRow, {
    id: 55,
    question_id: 301,
    code: 'A. Queue',
    score: 0,
    status: 'Wrong Answer',
  });
  assert.equal(wrongSub.student_answer_letter, 'A');
  assert.equal(wrongSub.correct_option_letter, 'B');
  assert.equal(wrongSub.is_correct, false);
  assert.equal(wrongSub.has_attempted, true);
  assert.deepEqual(wrongSub.options, ['Queue', 'Stack', 'Tree', 'Graph']);

  const unanswered = buildAptitudeReviewItem(questionRow, null);
  assert.equal(unanswered.student_answer_letter, '');
  assert.equal(unanswered.correct_option_letter, 'B');
  assert.equal(unanswered.is_correct, false);
  assert.equal(unanswered.has_attempted, false);
  assert.equal(unanswered.status, 'Unanswered');
  assert.deepEqual(unanswered.options, ['Queue', 'Stack', 'Tree', 'Graph']);
});
