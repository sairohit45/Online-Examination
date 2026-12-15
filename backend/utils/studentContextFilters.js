'use strict';

const SUPER_DEPTS = ['CSMCSD', 'ALL', 'ADMIN', 'SUPERADMIN', 'MASTER'];

function normalizeDepartment(value) {
  return String(value || '').toLowerCase().replace(/[\s()&_./-]/g, '');
}

function isSuperDept(value) {
  const norm = normalizeDepartment(value).toUpperCase();
  return !!norm && SUPER_DEPTS.includes(norm);
}

function sqlNormalizedDepartment(columnExpr) {
  return `LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(${columnExpr}, ''), ' ', ''), '(', ''), ')', ''), '&', ''), '-', ''), '_', ''), '.', ''), '/', ''))`;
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

function buildStudentLookup(students = []) {
  const byId = new Map();
  const byRoll = new Map();
  for (const s of students || []) {
    if (!s) continue;
    if (s.id != null) byId.set(String(s.id).trim(), s);
    if (s.roll_number) byRoll.set(String(s.roll_number).trim().toLowerCase(), s);
  }
  return { byId, byRoll };
}

function resolveSubmissionStudent(lookup, studentId) {
  if (!lookup || studentId == null) return null;
  const raw = String(studentId).trim();
  if (!raw) return null;
  if (/^\d+$/.test(raw)) {
    const byIdMatch = lookup.byId.get(raw);
    if (byIdMatch) return byIdMatch;
  }
  return lookup.byRoll.get(raw.toLowerCase()) || lookup.byId.get(raw) || null;
}

function parseExamIdFields(examId) {
  const parts = String(examId || '').trim().split('_');
  if (parts.length < 5) {
    return { date: '', department: '', section: '', year: '', semester: '' };
  }
  return {
    date: parts[0].trim(),
    department: parts[1].trim(),
    section: parts[2].trim(),
    year: parts[3].trim(),
    semester: parts.slice(4).join('_').trim(),
  };
}

function submissionMatchesContext(row, filters = {}) {
  if (!row) return false;
  const { date, department, year, semester, section, subject } = filters;

  if (date) {
    const createdStr = row.created_at
      ? (row.created_at instanceof Date ? row.created_at.toISOString().slice(0, 10) : String(row.created_at).slice(0, 10))
      : '';
    const examStr = String(row.exam_id || '').trim();
    if (createdStr && createdStr !== date && !examStr.startsWith(date)) return false;
    if (!createdStr && !examStr.startsWith(date)) return false;
  }

  if (department && department !== 'ALL') {
    if (!submissionBelongsToDepartment(row, department)) return false;
  }

  const examCtx = parseExamIdFields(row.exam_id);

  if (year && year !== 'ALL') {
    const targetYr = normalizeYear(year);
    const stuYr = normalizeYear(row.year);
    const examYr = normalizeYear(examCtx.year);
    const qYr = normalizeYear(row.question_year);
    if (stuYr && stuYr !== 'all') {
      if (stuYr !== targetYr) return false;
    } else if (examYr !== targetYr && qYr !== targetYr) {
      return false;
    }
  }

  if (semester && semester !== 'ALL') {
    const targetSem = normalizeSemester(semester);
    const stuSem = normalizeSemester(row.semester);
    const examSem = normalizeSemester(examCtx.semester);
    const qSem = normalizeSemester(row.question_semester);
    if (stuSem && stuSem !== 'all') {
      if (stuSem !== targetSem) return false;
    } else if (examSem !== targetSem && qSem !== targetSem) {
      return false;
    }
  }

  if (section && section !== 'ALL') {
    const targetSec = normalizeSection(section);
    const stuSec = normalizeSection(row.section);
    const examSec = normalizeSection(examCtx.section);
    const qSec = normalizeSection(row.question_section);
    if (stuSec && stuSec !== 'all') {
      if (stuSec !== targetSec) return false;
    } else if (examSec !== targetSec && qSec !== targetSec && !isGlobalSection(examSec) && !isGlobalSection(qSec)) {
      return false;
    }
  }

  if (subject && subject !== 'ALL') {
    if (String(row.question_subject || '').trim() !== String(subject).trim()) return false;
  }

  return true;
}

function normalizeExamDateOnly(value) {
  if (!value) return '';
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const str = String(value).trim();
  if (!str || str.toLowerCase() === 'no-date') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T00:00:00(?:\.0+)?Z?$/i.test(str)) {
    return str.slice(0, 10);
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const prefixMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return prefixMatch ? prefixMatch[1] : '';
}

function normalizeSubject(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function isCodingPayloadRow(row) {
  if (!row || typeof row.question !== 'string') return false;
  const trimmed = row.question.trim();
  if (!trimmed.startsWith('{')) return false;
  try {
    const parsed = JSON.parse(trimmed);
    return Boolean(parsed && (parsed.usageType === 'exam' || parsed.usageType === 'practice'));
  } catch {
    return false;
  }
}

function matchesQuizContext(row, ctx = {}, options = {}) {
  if (!row) return false;
  const { allowGlobal = true, matchSubject = true, matchDate = true } = options;

  if (!isWildcardContextValue(ctx.department)) {
    if (normalizeDepartment(row.department) !== normalizeDepartment(ctx.department)) {
      return false;
    }
  }

  if (!isWildcardContextValue(ctx.year)) {
    if (normalizeYear(row.year) !== normalizeYear(ctx.year)) {
      return false;
    }
  }

  if (!isWildcardContextValue(ctx.semester)) {
    if (normalizeSemester(row.semester) !== normalizeSemester(ctx.semester)) {
      return false;
    }
  }

  if (!isWildcardContextValue(ctx.section)) {
    const rowIsGlobal = isGlobalSection(row.section);
    if (!(allowGlobal && rowIsGlobal)) {
      if (normalizeSection(row.section) !== normalizeSection(ctx.section)) {
        return false;
      }
    }
  }

  if (matchSubject && ctx.subject && String(ctx.subject).trim()) {
    if (normalizeSubject(row.subject) !== normalizeSubject(ctx.subject)) {
      return false;
    }
  }

  if (matchDate) {
    const targetDate = normalizeExamDateOnly(ctx.exam_date ?? ctx.examDate);
    if (targetDate) {
      const rowDate = normalizeExamDateOnly(row.exam_date);
      if (!rowDate || rowDate !== targetDate) {
        return false;
      }
    }
  }

  return true;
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
  buildStudentLookup,
  resolveSubmissionStudent,
  parseExamIdFields,
  submissionMatchesContext,
  normalizeYear,
  normalizeSemester,
  normalizeSection,
  isGlobalSection,
  normalizeExamDateOnly,
  normalizeSubject,
  isCodingPayloadRow,
  matchesQuizContext,
};