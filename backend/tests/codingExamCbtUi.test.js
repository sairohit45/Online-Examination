const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const codingExamsPath = path.resolve(__dirname, '..', '..', 'src', 'pages', 'student', 'CodingExams.tsx');

test('CodingExams exposes Online Test CBT layout, review/palette states, and timezone-safe date/option handling', () => {
  const src = fs.readFileSync(codingExamsPath, 'utf8');

  assert.match(src, /Online Test - \{selectedExam\.subject/);
  assert.match(src, /Time Left/);
  assert.match(src, /formattedHours/);
  assert.match(src, /formattedMinutes/);
  assert.match(src, /formattedSeconds/);
  assert.match(src, /Mark for review/);
  assert.match(src, /Submit Test/);
  assert.match(src, /Not Attempted/);
  assert.match(src, /Not Answered/);
  assert.match(src, /codingExamMarkedForReview/);
  assert.match(src, /codingExamVisitedQuestions/);
  assert.match(src, /getPaletteStatus/);
  assert.match(src, /pickNonEmptyOpts/);
  assert.match(src, /normalizeExamDateOnly\(exam\.exam_date\)/);
  assert.match(src, /if \(idx === null \|\| !questions\[idx\]\) return;/);
});
