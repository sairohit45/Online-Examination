'use strict';

const SUPER_DEPTS = ['CSMCSD', 'ALL', 'ADMIN', 'SUPERADMIN', 'MASTER'];

function normalizeDepartment(value) {
  return String(value || '').toLowerCase().replace(/[\s()&_-]/g, '');
}

function isSuperDept(value) {
  const norm = normalizeDepartment(value).toUpperCase();
  return !!norm && SUPER_DEPTS.includes(norm);
}

function sqlNormalizedDepartment(columnExpr) {
  return `LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(${columnExpr}, ''), ' ', ''), '(', ''), ')', ''), '&', ''), '-', ''), '_', ''))`;
}

function extractExamIdDepartment(examId) {
  const raw = String(examId || '').trim();
  const parts = raw.split('_');
  return parts.length >= 2 ? parts[1].trim() : '';
}

function sqlExtractExamIdDepartment(examIdExpr = 'cs.exam_id') {
  return `CASE WHEN ${examIdExpr} LIKE '%\\_%' THEN TRIM(SUBSTRING_INDEX(SUBSTRING_INDEX(${examIdExpr}, '_', 2), '_', -1)) ELSE '' END`;
}

function submissionBelongsToDepartment(row, targetDepartment) {
  const targetNorm = normalizeDepartment(targetDepartment);
  if (!targetNorm || targetNorm === 'all') return true;
  if (!row) return false;

  const studentDeptRaw = String(row.student_department ?? row.department ?? '').trim();
  if (studentDeptRaw && studentDeptRaw.toUpperCase() !== 'ALL') {
    return normalizeDepartment(studentDeptRaw) === targetNorm;
  }

  const questionDept = String(row.question_department ?? '').trim();
  if (questionDept && questionDept.toUpperCase() !== 'ALL') {
    return normalizeDepartment(questionDept) === targetNorm;
  }

  const examDept = extractExamIdDepartment(row.exam_id ?? row.examId);
  return examDept ? normalizeDepartment(examDept) === targetNorm : false;
}

function normalizeYear(value) {
  let normalized = String(value || '').toLowerCase().replace(/year/g, '').replace(/[\s()._-]/g, '');
  const wordYear = normalized.match(/^(first|second|third|fourth)/);
  if (wordYear) {
    const wordToNumber = { first: '1', second: '2', third: '3', fourth: '4' };
    normalized = wordToNumber[wordYear[1]] + normalized.slice(wordYear[1].length);
  }
  return normalized.replace(/(st|nd|rd|th)$/g, '');
}

function normalizeSemester(value) {
  const normalized = String(value || '')
    .toLowerCase()
    .replace(/semester|sem/g, '')
    .replace(/[\s()._-]/g, '');
  if (normalized === 'i' || normalized === '1') return '1';
  if (normalized === 'ii' || normalized === '2') return '2';
  return normalized;
}

function normalizeSection(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/section/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function isGlobalSection(value) {
  const norm = normalizeSection(value);
  return norm === 'all' || norm === 'global';
}

function isWildcardContextValue(value) {
  const norm = String(value || '').trim().toLowerCase();
  return !norm || norm === 'all' || norm === 'global';
}

function matchesStudentContext(student, context = {}) {
  const dimensions = [
    ['department', normalizeDepartment],
    ['year', normalizeYear],
    ['semester', normalizeSemester],
    ['section', normalizeSection],
  ];

  return dimensions.every(([field, normalize]) => {
    if (isWildcardContextValue(context[field])) return true;
    if (field === 'section' && (isGlobalSection(context[field]) || isGlobalSection(student[field]))) {
      return true;
    }
    return normalize(student[field]) === normalize(context[field]);
  });
}

module.exports = {
  SUPER_DEPTS,
  matchesStudentContext,
  normalizeDepartment,
  isSuperDept,
  sqlNormalizedDepartment,
  extractExamIdDepartment,
  sqlExtractExamIdDepartment,
  submissionBelongsToDepartment,
  normalizeYear,
  normalizeSemester,
  normalizeSection,
  isGlobalSection,
};