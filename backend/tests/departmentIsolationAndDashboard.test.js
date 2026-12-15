const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  isSuperDept,
  normalizeDepartment,
  extractExamIdDepartment,
  submissionBelongsToDepartment,
} = require('../utils/studentContextFilters');

const ROOT = path.resolve(__dirname, '..', '..');
const readRel = (relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8');

test('isSuperDept scopes real academic departments like IT and CS while preserving CSMCSD', () => {
  assert.equal(isSuperDept('CSMCSD'), true);
  assert.equal(isSuperDept('ALL'), true);
  assert.equal(isSuperDept('ADMIN'), true);
  assert.equal(isSuperDept('SUPERADMIN'), true);
  assert.equal(isSuperDept('MASTER'), true);

  for (const dept of ['IT', 'CS', 'CSE', 'CSE(AI&ML)', 'CSE (Data Science)', 'ECE', 'EEE', 'ETM']) {
    assert.equal(isSuperDept(dept), false, `Expected ${dept} to be department-scoped`);
  }
});

test('submissionBelongsToDepartment blocks CSE(AI&ML) / other dept responses from leaking into CSE', () => {
  const csmStudentSub = {
    student_id: '23251A6601',
    department: 'CSE(AI&ML)',
    question_department: 'CSE(AI&ML)',
    exam_id: '2026-12-15_CSE(AI&ML)_A_3_2',
  };
  assert.equal(submissionBelongsToDepartment(csmStudentSub, 'CSE'), false);
  assert.equal(submissionBelongsToDepartment(csmStudentSub, 'CSE (AI & ML)'), true);

  const crossExamStudentSub = {
    student_id: '23251A0401',
    department: 'ECE',
    question_department: 'CSE',
    exam_id: '2026-12-15_CSE_A_2_1',
  };
  assert.equal(submissionBelongsToDepartment(crossExamStudentSub, 'CSE'), false);
  assert.equal(submissionBelongsToDepartment(crossExamStudentSub, 'ECE'), true);

  // Master / student row absent falls back strictly to question_department / exam_id segment (no substring match)
  const masterCsmSub = {
    student_id: '0',
    department: null,
    question_department: null,
    exam_id: '2026-12-15_CSE(AI&ML)_A_3_2',
  };
  assert.equal(extractExamIdDepartment(masterCsmSub.exam_id), 'CSE(AI&ML)');
  assert.equal(submissionBelongsToDepartment(masterCsmSub, 'CSE'), false);
  assert.equal(submissionBelongsToDepartment(masterCsmSub, 'CSE(AI&ML)'), true);
});

test('coding routes avoid substring LIKE leak on exam_id and share normalized filters', () => {
  const codingRoute = readRel('backend/routes/coding.js');
  assert.doesNotMatch(codingRoute, /cs\.exam_id[^;]*LIKE\s*\?/i);
  assert.match(codingRoute, /submissionBelongsToDepartment/);
  assert.match(codingRoute, /sqlExtractExamIdDepartment/);
});

test('admin dashboard-stats endpoint and Dashboard.tsx track students, quiz & coding exams, and responses', () => {
  const adminRoute = readRel('backend/routes/admin.js');
  const dashboardTsx = readRel('src/pages/admin/Dashboard.tsx');
  const submissionsDash = readRel('src/pages/admin/SubmissionsDashboard.tsx');
  const resultsScores = readRel('src/pages/admin/ResultsScores.tsx');

  assert.match(adminRoute, /router\.get\('\/dashboard-stats'/);
  assert.match(adminRoute, /SELECT COUNT\(\*\) as count FROM students/);
  assert.match(adminRoute, /countScopedCodingExamResponses/);
  assert.match(adminRoute, /sqlNormalizedDepartment\('r\.department'\)/);
  assert.equal(normalizeDepartment('CSE (AI & ML)'), normalizeDepartment('CSE(AI&ML)'));

  assert.match(dashboardTsx, /adminAPI\.getDashboardStats\(\)/);
  assert.match(submissionsDash, /isSuperDeptName/);
  assert.match(resultsScores, /isSuperDeptName/);
});
