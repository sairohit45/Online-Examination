'use strict';

function normalizeDepartment(value) {
  return String(value || '').toLowerCase().replace(/[\s()&_-]/g, '');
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
  matchesStudentContext,
  normalizeDepartment,
  normalizeYear,
  normalizeSemester,
  normalizeSection,
  isGlobalSection,
};