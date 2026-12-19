const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  isSuperDept,
  normalizeDepartment,
  extractExamIdDepartment,
  submissionBelongsToDepartment,
  buildStudentLookup,
  resolveSubmissionStudent,
  submissionMatchesContext,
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

test('coding routes avoid substring LIKE leak, cross-table student joins, and ORDER BY question blobs', () => {
  const codingRoute = readRel('backend/routes/coding.js');
  const adminRoute = readRel('backend/routes/admin.js');
  const studentAuthRoute = readRel('backend/routes/studentAuth.js');

  assert.doesNotMatch(codingRoute, /cs\.exam_id[^;]*LIKE\s*\?/i);
  assert.doesNotMatch(codingRoute, /JOIN\s+students\s+s/i);
  assert.doesNotMatch(adminRoute, /JOIN\s+students\s+s/i);
  assert.doesNotMatch(studentAuthRoute, /JOIN\s+students\s+s/i);
  assert.match(codingRoute, /submissionBelongsToDepartment/);
  assert.match(codingRoute, /submissionMatchesContext/);
  assert.match(codingRoute, /fetchStudentLookupMap/);
});

test('submissionMatchesContext filters CSE 3rd Year cleanly without cross-dept leak or year mismatch', () => {
  const lookup = buildStudentLookup([
    { id: 10, roll_number: '23251A0501', full_name: 'CSE Student', department: 'CSE', section: 'A', year: '3rd Year', semester: 'I Sem' },
    { id: 11, roll_number: '23251A6601', full_name: 'CSM Student', department: 'CSE(AI&ML)', section: 'A', year: '3rd Year', semester: 'I Sem' },
  ]);

  const cseStu = resolveSubmissionStudent(lookup, '10');
  const csmStu = resolveSubmissionStudent(lookup, '23251a6601');
  assert.equal(cseStu.roll_number, '23251A0501');
  assert.equal(csmStu.id, 11);

  const cseRow = { department: cseStu.department, year: cseStu.year, semester: cseStu.semester, section: cseStu.section, exam_id: '2026-12-15_CSE_A_3_1' };
  const csmRow = { department: csmStu.department, year: csmStu.year, semester: csmStu.semester, section: csmStu.section, exam_id: '2026-12-15_CSE(AI&ML)_A_3_1' };

  assert.equal(submissionMatchesContext(cseRow, { department: 'CSE', year: '3rd Year' }), true);
  assert.equal(submissionMatchesContext(csmRow, { department: 'CSE', year: '3rd Year' }), false);
  assert.equal(submissionMatchesContext(csmRow, { department: 'CSE (AI & ML)', year: '3' }), true);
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
  assert.match(dashboardTsx, /Across All Departments/);
  assert.match(submissionsDash, /isSuperDeptName/);
  assert.match(resultsScores, /isSuperDeptName/);
});

test('dashboard-stats and global-responses-count report global live responses across all departments for dept-scoped admins', async () => {
  const dbPath = require.resolve('../config/db');
  const adminPath = require.resolve('../routes/admin');
  const prevDb = require.cache[dbPath];
  const prevAdmin = require.cache[adminPath];

  require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: {
      query: async (sql, params) => {
        const s = String(sql);
        if (s.includes('FROM students WHERE')) return [[{ count: 10 }]];
        if (s.includes('SELECT id, roll_number, department FROM students')) {
          return [[
            { id: 1, roll_number: '23251A0501', department: 'CSE' },
            { id: 2, roll_number: '23251A0401', department: 'ECE' },
          ]];
        }
        if (s.includes('SELECT roll_number FROM responses WHERE')) {
          return [[{ roll_number: '23251A0501' }, { roll_number: '23251A0502' }]];
        }
        if (s.includes('SELECT COUNT(*) as count FROM responses')) {
          return [[{ count: 5 }]]; // 2 CSE + 3 other depts
        }
        if (s.includes('FROM code_submissions WHERE exam_id IS NOT NULL')) {
          return [[
            { student_id: '1', question_id: 10, exam_id: '2026-12-19_CSE_A_3_1' },
            { student_id: '2', question_id: 20, exam_id: '2026-12-19_ECE_A_3_1' },
          ]];
        }
        if (s.includes('SELECT id, department FROM questions')) {
          return [[
            { id: 10, department: 'CSE' },
            { id: 20, department: 'ECE' },
          ]];
        }
        return [[]];
      },
    },
  };
  delete require.cache[adminPath];

  try {
    const adminRouter = require('../routes/admin');
    const getHandler = (routePath) => {
      const layer = adminRouter.stack.find((l) => l.route && l.route.path === routePath && l.route.methods.get);
      assert.ok(layer, `Expected GET ${routePath}`);
      return layer.route.stack[layer.route.stack.length - 1].handle;
    };

    const dashRes = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(p) { this.body = p; return this; } };
    await getHandler('/dashboard-stats')({ admin: { role: 'admin', department: 'CSE' } }, dashRes);
    assert.equal(dashRes.statusCode, 200);
    assert.equal(dashRes.body.totalResponses, 3); // 2 CSE quiz + 1 CSE coding
    assert.equal(dashRes.body.globalResponses, 7); // 5 all-dept quiz + 2 all-dept coding

    const globalRes = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(p) { this.body = p; return this; } };
    await getHandler('/global-responses-count')({ admin: { role: 'admin', department: 'CSE' } }, globalRes);
    assert.equal(globalRes.statusCode, 200);
    assert.equal(globalRes.body.count, 7);
  } finally {
    delete require.cache[adminPath];
    if (prevDb) require.cache[dbPath] = prevDb;
    else delete require.cache[dbPath];
    if (prevAdmin) require.cache[adminPath] = prevAdmin;
  }
});
