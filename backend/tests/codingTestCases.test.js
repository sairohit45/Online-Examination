/**
 * backend/tests/codingTestCases.test.js
 * Unit tests for Coding & Aptitude-in-Coding question metadata and submission reconciliation.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseQuestionMeta,
  reconcileSubmissionCounts,
} = require('../utils/codingTestCases');

test('parseQuestionMeta extracts aptitude title and 1-question evaluation bounds', () => {
  const raw = JSON.stringify({
    usageType: 'exam',
    kind: 'aptitude',
    questionType: 'mcq',
    description: 'What is the time complexity of binary search on a sorted array of N elements?',
    options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
  });

  const meta = parseQuestionMeta(raw);
  assert.equal(meta.isAptitude, true);
  assert.equal(meta.visibleCount, 1);
  assert.equal(meta.hiddenCount, 0);
  assert.equal(meta.expectedTotal, 1);
  assert.match(meta.title, /binary search/i);
});

test('reconcileSubmissionCounts sets passed_test_cases and total_test_cases cleanly for aptitude rows', () => {
  const raw = JSON.stringify({
    usageType: 'exam',
    kind: 'aptitude',
    title: 'Permutation count',
    description: 'How many ways can 3 items be arranged?',
  });

  const accepted = reconcileSubmissionCounts(
    { id: 1, exam_id: '2026-12-15_CSE_A_3_2', language: 'aptitude', status: 'Accepted', score: 100, passed_test_cases: 0, total_test_cases: 0 },
    raw
  );
  assert.equal(accepted.is_aptitude, true);
  assert.equal(accepted.passed_test_cases, 1);
  assert.equal(accepted.total_test_cases, 1);
  assert.equal(accepted.question_title, 'Permutation count');

  const wrong = reconcileSubmissionCounts(
    { id: 2, exam_id: '2026-12-15_CSE_A_3_2', language: 'aptitude', status: 'Wrong Answer', score: 0, passed_test_cases: 0, total_test_cases: 0 },
    raw
  );
  assert.equal(wrong.is_aptitude, true);
  assert.equal(wrong.passed_test_cases, 0);
  assert.equal(wrong.total_test_cases, 1);
});
