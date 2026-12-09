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