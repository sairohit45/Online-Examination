const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { computeCodingExamScore } = require('../utils/codingExamScoring');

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
});
