const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');
const readRel = (relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('backend Judge0 routes map data_structures_c to GCC C (language id 50)', () => {
  const codingRoute = readRel('backend/routes/coding.js');
  const studentRoute = readRel('backend/routes/student.js');

  assert.match(codingRoute, /c\s*:\s*50\b/);
  assert.match(codingRoute, /data_structures_c\s*:\s*50\b/);
  assert.match(studentRoute, /data_structures_c\s*:\s*50\b/);
});

test('toMonacoLanguage maps data_structures_c variants to c', () => {
  const tsSource = readRel('src/lib/coding-exam-summary.ts');
  const fnMatch = tsSource.match(/export function toMonacoLanguage\(lang\?: string\): string \{([\s\S]*?)\n\}/);
  assert.ok(fnMatch, 'Expected toMonacoLanguage function in src/lib/coding-exam-summary.ts');

  const toMonacoLanguage = vm.runInNewContext(`(function toMonacoLanguage(lang) {${fnMatch[1]}\n})`);
  assert.equal(toMonacoLanguage('data_structures_c'), 'c');
  assert.equal(toMonacoLanguage('Data Structures Using C'), 'c');
  assert.equal(toMonacoLanguage('c'), 'c');
  assert.equal(toMonacoLanguage('js'), 'javascript');
});

test('student CodingExams and CodingPractice expose Data Structures Using C option with C Monaco highlighting', () => {
  const codingExams = readRel('src/pages/student/CodingExams.tsx');
  const codingPractice = readRel('src/pages/student/CodingPractice.tsx');

  assert.match(codingExams, /value="data_structures_c"[^>]*>Data Structures Using C</);
  assert.match(codingExams, /else if \(progLang === 'data_structures_c'\)\s*\{\s*resolvedLang = 'data_structures_c';/);
  assert.match(codingExams, /language === 'data_structures_c' \? 'c' : language/);

  assert.match(codingPractice, /\['data_structures_c',\s*'DATA STRUCTURES \(C\)'\]/);
  assert.match(codingPractice, /language === 'data_structures_c' \? 'c' : language/);
});
