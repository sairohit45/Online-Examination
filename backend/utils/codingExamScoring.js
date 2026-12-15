/**
 * backend/utils/codingExamScoring.js
 * Shared exam question lookup, assignment counting, and X/Y question-based
 * score calculation for Coding Examinations.
 */
'use strict';

const { isMasterRoll } = require('./masterStudent');
const { isGlobalSection } = require('./studentContextFilters');

function normDept(value) {
  return String(value || '').replace(/[\s()._-]/g, '').toLowerCase();
}

function normSec(value) {
  return String(value || '')
    .replace(/^section\s+/i, '')
    .replace(/[\s()._-]/g, '')
    .toLowerCase();
}

function normYear(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\s()._-]/g, '')
    .replace(/year|st|nd|rd|th/g, '');
}

function normSem(value) {
  const clean = String(value || '')
    .toLowerCase()
    .replace(/[\s()._-]/g, '')
    .replace(/semester|sem/g, '');
  if (clean === 'i' || clean === '1') return '1';
  if (clean === 'ii' || clean === '2') return '2';
  return clean;
}

function normDate(value) {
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
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString().slice(0, 10);
}

/**
 * Coding exam IDs are formatted as:
 *   `${dateOnly}_${department}_${section}_${year}_${semester}`
 */
function parseExamContextFromId(examId) {
  const raw = String(examId || '').trim();
  if (!raw) {
    return { dateStr: '', department: '', section: '', year: '', semester: '' };
  }
  const parts = raw.split('_');
  if (parts.length < 5) {
    return {
      dateStr: normDate(parts[0]),
      department: '',
      section: '',
      year: '',
      semester: '',
    };
  }
  return {
    dateStr: normDate(parts[0]),
    department: parts[1] || '',
    section: parts[2] || '',
    year: parts[3] || '',
    semester: parts.slice(4).join('_') || '',
  };
}

function buildExamQuestionsFromRows(rows) {
  const examQuestions = [];
  for (const q of rows || []) {
    try {
      const parsed = typeof q.question === 'string' ? JSON.parse(q.question) : q.question;
      if (parsed && parsed.usageType === 'exam') {
        const isAptitude = Boolean(
          parsed.kind === 'aptitude' ||
          parsed.questionCategory === 'aptitude' ||
          q.question_type === 'fill_blank'
        );
        examQuestions.push({
          id: q.id,
          department: q.department,
          section: q.section,
          year: q.year,
          semester: q.semester,
          exam_date: q.exam_date,
          isAptitude,
          assignedStudents: Array.isArray(parsed.assignedStudents)
            ? parsed.assignedStudents.map((r) => String(r).toUpperCase().trim()).filter(Boolean)
            : [],
        });
      }
    } catch {
      // Ignore malformed legacy question rows
    }
  }
  return examQuestions;
}

async function loadExamQuestions(db) {
  const [rows] = await db.query(
    'SELECT id, department, section, year, semester, exam_date, question, question_type FROM questions'
  );
  return buildExamQuestionsFromRows(rows);
}

function isContextMissing(value) {
  const clean = String(value || '').trim().toUpperCase();
  return !clean || clean === 'ALL' || clean === 'UNDEFINED' || clean === 'NULL';
}

function getAssignedQuestionsForExam(
  examQuestions,
  { rollNumber, department, section, year, semester, examId, submittedQuestionIds = [] } = {}
) {
  const parsedExam = parseExamContextFromId(examId);
  const roll = String(rollNumber || '').toUpperCase().trim();
  const bypassStudentList = isMasterRoll(roll);

  const effDept = isContextMissing(department) ? parsedExam.department : department;
  const effSec = isContextMissing(section) ? parsedExam.section : section;
  const effYear = isContextMissing(year) ? parsedExam.year : year;
  const effSem = isContextMissing(semester) ? parsedExam.semester : semester;

  const targetDept = normDept(effDept);
  const targetSec = normSec(effSec);
  const targetYear = normYear(effYear);
  const targetSem = normSem(effSem);
  const targetDate = parsedExam.dateStr;

  const uniqueSubmitted = new Set(
    (Array.isArray(submittedQuestionIds) ? submittedQuestionIds : [])
      .map((id) => Number(id))
      .filter((id) => Number.isFinite(id) && id > 0)
  );

  const matched = (examQuestions || [])
    .filter((q) => {
      if (targetDate) {
        const qDate = normDate(q.exam_date);
        if (qDate && qDate !== targetDate) return false;
        if (!qDate && targetDate) return false;
      }

      if (targetDept && normDept(q.department) !== targetDept) return false;

      const qSec = normSec(q.section);
      if (targetSec && !isGlobalSection(targetSec) && qSec && !isGlobalSection(qSec) && qSec !== targetSec) {
        return false;
      }

      if (targetYear && normYear(q.year) !== targetYear) return false;
      if (targetSem && normSem(q.semester) !== targetSem) return false;

      if (Array.isArray(q.assignedStudents) && q.assignedStudents.length > 0 && !bypassStudentList) {
        if (!roll || !q.assignedStudents.includes(roll)) return false;
      }

      return true;
    })
    .sort((a, b) => Number(a.id) - Number(b.id));

  const codingQuestionIds = matched.filter((q) => !q.isAptitude).map((q) => Number(q.id));
  const aptitudeQuestionIds = matched.filter((q) => q.isAptitude).map((q) => Number(q.id));

  return {
    totalQuestions: Math.max(matched.length, uniqueSubmitted.size, 1),
    codingQuestionIds,
    aptitudeQuestionIds,
    codingCount: codingQuestionIds.length,
    aptitudeCount: aptitudeQuestionIds.length,
  };
}

function countAssignedQuestionsForExam(examQuestions, options = {}) {
  return getAssignedQuestionsForExam(examQuestions, options).totalQuestions;
}

function isCodingSubmissionPassed(sub) {
  if (!sub) return false;
  return Number(sub.score) >= 100 || String(sub.status || '').trim() === 'Accepted';
}

function isAptitudeSubmission(sub, aptitudeIdSet = new Set()) {
  if (!sub) return false;
  if (sub.is_aptitude === true) return true;
  if (String(sub.language || '').trim().toLowerCase() === 'aptitude') return true;
  if (String(sub.question_type || '').trim().toLowerCase() === 'fill_blank') return true;
  const qId = sub.question_id ?? sub.questionId;
  if (qId != null && aptitudeIdSet.has(String(qId))) return true;
  const rawQ = sub.question_json ?? sub.question_raw ?? (typeof sub.question === 'object' ? sub.question : null);
  if (rawQ) {
    try {
      const parsed = typeof rawQ === 'string' ? JSON.parse(rawQ) : rawQ;
      if (parsed && (parsed.kind === 'aptitude' || parsed.questionCategory === 'aptitude')) return true;
    } catch {
      // Ignore malformed legacy question payload
    }
  }
  return false;
}

function computeCodingExamScore(submissionsForExam, totalAssignedOrInfo = 1) {
  const isAssignedObj = totalAssignedOrInfo && typeof totalAssignedOrInfo === 'object';
  const aptitudeIdSet = new Set(
    isAssignedObj && Array.isArray(totalAssignedOrInfo.aptitudeQuestionIds)
      ? totalAssignedOrInfo.aptitudeQuestionIds.map((id) => String(id))
      : []
  );
  const bestByQuestion = new Map();

  for (const sub of submissionsForExam || []) {
    const qId = sub?.question_id ?? sub?.questionId;
    if (qId == null) continue;
    const key = String(qId);
    const curScore = Number(sub.score) || 0;
    const curPassed = isCodingSubmissionPassed(sub);
    const curIsAptitude = isAptitudeSubmission(sub, aptitudeIdSet);
    const prev = bestByQuestion.get(key);
    if (!prev) {
      bestByQuestion.set(key, { score: curScore, passed: curPassed, isAptitude: curIsAptitude });
    } else if (curScore > prev.score || (curPassed && !prev.passed)) {
      bestByQuestion.set(key, { score: curScore, passed: curPassed, isAptitude: prev.isAptitude || curIsAptitude });
    } else if (curIsAptitude && !prev.isAptitude) {
      bestByQuestion.set(key, { ...prev, isAptitude: true });
    }
  }

  let passedQuestions = 0;
  let codingPassed = 0;
  let codingAttempted = 0;
  let aptitudeScore = 0;
  let aptitudeAttempted = 0;

  for (const entry of bestByQuestion.values()) {
    if (entry.passed) passedQuestions += 1;
    if (entry.isAptitude) {
      aptitudeAttempted += 1;
      if (entry.passed) aptitudeScore += 1;
    } else {
      codingAttempted += 1;
      if (entry.passed) codingPassed += 1;
    }
  }

  const codingTotal = isAssignedObj
    ? Math.max(Number(totalAssignedOrInfo.codingCount) || 0, codingAttempted)
    : codingAttempted;
  const aptitudeTotal = isAssignedObj
    ? Math.max(Number(totalAssignedOrInfo.aptitudeCount) || 0, aptitudeAttempted)
    : aptitudeAttempted;
  const assignedTotal = isAssignedObj
    ? Number(totalAssignedOrInfo.totalQuestions) || 0
    : Number(totalAssignedOrInfo) || 0;
  const totalQuestions = Math.max(assignedTotal, codingTotal + aptitudeTotal, bestByQuestion.size, 1);
  const percentage = Math.round((passedQuestions / totalQuestions) * 100);

  return {
    passedQuestions,
    totalQuestions,
    codingPassed,
    codingTotal,
    aptitudeScore,
    aptitudeTotal,
    attemptedQuestions: bestByQuestion.size,
    percentage,
  };
}

module.exports = {
  normDept,
  normSec,
  normYear,
  normSem,
  normDate,
  parseExamContextFromId,
  buildExamQuestionsFromRows,
  loadExamQuestions,
  getAssignedQuestionsForExam,
  countAssignedQuestionsForExam,
  isCodingSubmissionPassed,
  isAptitudeSubmission,
  computeCodingExamScore,
};
