'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { matchesStudentContext } = require('../utils/studentContextFilters');

test('assignment roster matches equivalent department, year, semester, and section labels', () => {
  const student = {
    department: 'CSE (AI & ML)',
    year: '1st Year',
    semester: 'Sem I',
    section: 'Section A',
  };

  assert.equal(matchesStudentContext(student, {
    department: 'CSE(AI&ML)',
    year: '1',
    semester: '1',
    section: 'A',
  }), true);
});

test('assignment roster excludes students from a different selected class group', () => {
  const student = {
    department: 'CSE (AI & ML)',
    year: '1st Year',
    semester: 'Sem I',
    section: 'Section A',
  };

  assert.equal(matchesStudentContext(student, {
    department: 'CSE(AI&ML)',
    year: '2',
    semester: '2',
    section: 'B',
  }), false);
});

test('global section ("ALL" or "Global") matches every student section', () => {
  const studentA = { department: 'CSE(AI&ML)', year: '2nd Year', semester: 'I Sem', section: 'A' };
  const studentB = { department: 'CSE(AI&ML)', year: '2nd Year', semester: 'I Sem', section: 'Section B' };

  for (const globalLabel of ['ALL', 'Global']) {
    const filter = { department: 'CSE (AI & ML)', year: '2', semester: '1', section: globalLabel };
    assert.equal(matchesStudentContext(studentA, filter), true);
    assert.equal(matchesStudentContext(studentB, filter), true);
  }
});