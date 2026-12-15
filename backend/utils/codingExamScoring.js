/**
 * backend/utils/codingExamScoring.js
 * Shared exam question lookup, assignment counting, and X/Y question-based
 * score calculation for Coding Examinations.
 */
'use strict';

const { isMasterRoll } = require('./masterStudent');
const {
  isGlobalSection,
  normalizeDepartment,
  normalizeSection,
  normalizeYear,
  normalizeSemester,
  isSuperDept,
  submissionBelongsToDepartment,
  buildStudentLookup,
  resolveSubmissionStudent,
} = require('./studentContextFilters');
const {
  getOptions,
  resolveCorrectIndex,
  getAcceptedAnswers,
  studentAnswerIndexes,
  scoreQuestion,
} = require('./quizScoring');

function normDept(value) {
  return normalizeDepartment(value);
}

function normSec(value) {
  return normalizeSection(value);
}

function normYear(value) {
  return normalizeYear(value);
}

function normSem(value) {
  return normalizeSemester(value);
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
      const isAptPayload = Boolean(
        parsed && (parsed.kind === 'aptitude' || parsed.questionCategory === 'aptitude')
      );
      if (parsed && (parsed.usageType === 'exam' || (!parsed.usageType && isAptPayload))) {
        const isAptitude = Boolean(isAptPayload || q.question_type === 'fill_blank');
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

function parseQuestionObject(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function pickNonEmptyList(...candidates) {
  for (const raw of candidates) {
    if (Array.isArray(raw)) {
      const cleaned = raw.map((v) => String(v ?? '').trim()).filter(Boolean);
      if (cleaned.length > 0) return cleaned;
    } else if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed || trimmed === '[]' || trimmed.toLowerCase() === 'null') continue;
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.map((v) => String(v ?? '').trim()).filter(Boolean);
          if (cleaned.length > 0) return cleaned;
        } else if (parsed != null && String(parsed).trim()) {
          return [String(parsed).trim()];
        }
      } catch {
        return [trimmed];
      }
    }
  }
  return null;
}

/**
 * Merges DB columns with fallback fields inside `question` JSON so empty SQL
 * placeholders (`[]`, `"[]"`, or default `'mcq'`) never mask aptitude options,
 * questionType (`fill_blank`), correctIndex, or acceptedAnswers.
 */
function normalizeEffectiveAptitudeQuestion(questionRow = {}, parsedJson = null) {
  const row = questionRow && typeof questionRow === 'object' ? questionRow : {};
  const parsed =
    parsedJson && typeof parsedJson === 'object'
      ? parsedJson
      : parseQuestionObject(row.question ?? row.question_json);

  const rowOpts = getOptions({ options: row.options });
  const jsonOpts = getOptions({ options: parsed.options });
  const colOpts = getOptions(row);
  const resolvedOptions =
    rowOpts.length > 0 ? rowOpts : jsonOpts.length > 0 ? jsonOpts : colOpts.length > 0 ? colOpts : [];

  const rawRowType = String(row.question_type || '').trim().toLowerCase();
  const rawJsonType = String(parsed.questionType || '').trim().toLowerCase();
  const questionType =
    rawRowType === 'fill_blank' || rawJsonType === 'fill_blank'
      ? 'fill_blank'
      : rawJsonType && (!rawRowType || rawRowType === 'mcq')
        ? rawJsonType
        : rawRowType || rawJsonType || 'mcq';

  const rawIdx = row.correct_answer_index;
  const jsonIdx = parsed.correctIndex ?? parsed.correct_answer_index;
  const correctIndex =
    rawIdx !== null && rawIdx !== undefined && rawIdx !== '' && Number.isFinite(Number(rawIdx)) && Number(rawIdx) >= 0
      ? Number(rawIdx)
      : jsonIdx !== null && jsonIdx !== undefined && jsonIdx !== '' && Number.isFinite(Number(jsonIdx)) && Number(jsonIdx) >= 0
        ? Number(jsonIdx)
        : null;

  const acceptedAnswers = pickNonEmptyList(
    row.accepted_answers,
    parsed.acceptedAnswers,
    parsed.accepted_answers
  );

  const correctOption =
    row.correct_option || parsed.correctOption || parsed.correctAnswer || parsed.correct_answer || null;

  return {
    ...row,
    question_type: questionType,
    options: resolvedOptions,
    correct_answer_index: correctIndex,
    correct_option: correctOption,
    accepted_answers: acceptedAnswers,
  };
}

/**
 * Grades a student's aptitude answer (index, option letter/text, or fill-in-the-blank)
 * and formats the stored response consistently for code_submissions.
 */
function gradeAptitudeResponse(questionRow = {}, rawAnswer = '') {
  const effectiveQuestion = normalizeEffectiveAptitudeQuestion(questionRow);
  const rawStr = rawAnswer == null ? '' : String(rawAnswer).trim();
  const hasAttempted = rawStr !== '' && rawStr !== '(Unanswered)';

  let passed = false;
  let score = 0;
  let formattedCode = '(Unanswered)';

  if (hasAttempted) {
    passed = Boolean(scoreQuestion(effectiveQuestion, rawStr));
    score = passed ? 100 : 0;

    if (effectiveQuestion.question_type !== 'fill_blank' && effectiveQuestion.options.length > 0) {
      const idxSet = studentAnswerIndexes(rawStr, effectiveQuestion.options);
      const pickedIdx = idxSet.size === 1 ? Array.from(idxSet)[0] : null;
      if (pickedIdx != null && effectiveQuestion.options[pickedIdx] !== undefined) {
        const letter = String.fromCharCode(65 + pickedIdx);
        formattedCode = `${letter}. ${effectiveQuestion.options[pickedIdx]}`;
      } else {
        formattedCode = rawStr;
      }
    } else {
      formattedCode = rawStr;
    }
  }

  return {
    effectiveQuestion,
    hasAttempted,
    passed,
    score,
    status: passed ? 'Accepted' : hasAttempted ? 'Wrong Answer' : 'Unanswered',
    passedTestCases: passed ? 1 : 0,
    totalTestCases: 1,
    formattedCode,
  };
}

/**
 * Self-heals historical aptitude submissions that have a real saved answer in `code`
 * but were stored as 0/Wrong Answer when empty DB JSON columns (`[]`) hid options/answers.
 */
function reconcileAptitudeSubmission(sub, questionRow) {
  if (!sub || !questionRow) return sub;
  const lang = String(sub.language || '').trim().toLowerCase();
  if (lang !== 'aptitude' && !isAptitudeSubmission(sub)) return sub;

  const alreadyPassed = Number(sub.score) >= 100 || String(sub.status || '').trim() === 'Accepted';
  if (alreadyPassed) {
    return {
      ...sub,
      score: 100,
      status: 'Accepted',
      passed_test_cases: 1,
      total_test_cases: 1,
    };
  }

  const rawCode = String(sub.code || '').trim();
  if (!rawCode || rawCode === '(Unanswered)') return sub;

  const graded = gradeAptitudeResponse(questionRow, rawCode);
  if (!graded.passed) return sub;

  return {
    ...sub,
    score: 100,
    status: 'Accepted',
    passed_test_cases: 1,
    total_test_cases: 1,
  };
}

/**
 * Re-grades stored aptitude rows in `code_submissions` against normalized
 * question definitions (safe to run on boot and from admin Rescore actions).
 */
async function rescoreStoredAptitudeSubmissions(db, { examId, studentId, adminDept } = {}) {
  let sql = `SELECT cs.id, cs.student_id, cs.question_id, cs.exam_id, cs.code, cs.language,
                    cs.score, cs.status, cs.passed_test_cases, cs.total_test_cases,
                    q.department AS question_department,
                    q.question, q.question_type, q.options, q.option_a, q.option_b, q.option_c, q.option_d,
                    q.correct_answer_index, q.correct_option, q.accepted_answers
             FROM code_submissions cs
             JOIN questions q ON q.id = cs.question_id
             WHERE (
               LOWER(COALESCE(cs.language, '')) IN ('aptitude', 'mcq', '')
               OR q.question_type = 'fill_blank'
             )`;
  const params = [];
  if (examId) {
    sql += ' AND cs.exam_id = ?';
    params.push(examId);
  }
  if (studentId !== undefined && studentId !== null && String(studentId).trim() !== '') {
    sql += ' AND cs.student_id = ?';
    params.push(studentId);
  }

  const scopedDept = adminDept && !isSuperDept(adminDept) ? adminDept : null;
  const [[rows], studentRows] = await Promise.all([
    db.query(sql, params),
    scopedDept ? db.query('SELECT id, roll_number, department FROM students') : Promise.resolve([[]]),
  ]);

  const studentLookup = scopedDept ? buildStudentLookup(studentRows) : null;
  let scannedCount = 0;
  let updatedCount = 0;

  for (const row of rows || []) {
    if (!isAptitudeSubmission({ ...row, question_json: row.question })) continue;
    if (scopedDept) {
      const stu = resolveSubmissionStudent(studentLookup, row.student_id);
      const authRow = {
        ...row,
        department: stu?.department || null,
        question_department: row.question_department || null,
      };
      if (!submissionBelongsToDepartment(authRow, scopedDept)) continue;
    }

    scannedCount += 1;
    const rawCode = String(row.code || '').trim();
    if (!rawCode || rawCode === '(Unanswered)') continue;

    const graded = gradeAptitudeResponse(row, rawCode);
    const effQ = graded.effectiveQuestion;
    const hasValidKey =
      effQ.question_type === 'fill_blank'
        ? getAcceptedAnswers(effQ).length > 0
        : resolveCorrectIndex(effQ, effQ.options) != null;
    if (!hasValidKey) continue;

    if (
      Number(row.score) !== graded.score ||
      String(row.status || '') !== graded.status ||
      Number(row.passed_test_cases) !== graded.passedTestCases ||
      Number(row.total_test_cases) !== graded.totalTestCases
    ) {
      await db.query(
        `UPDATE code_submissions
         SET score = ?, status = ?, passed_test_cases = ?, total_test_cases = ?
         WHERE id = ?`,
        [graded.score, graded.status, graded.passedTestCases, graded.totalTestCases, row.id]
      );
      updatedCount += 1;
    }
  }

  return { totalScanned: scannedCount, updatedCount };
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

function isCodingSubmissionPassed(sub, isApt = false) {
  if (!sub) return false;
  const totalTC = Number(sub.total_test_cases) || 0;
  const passedTC = Number(sub.passed_test_cases) || 0;
  if (!isApt && totalTC > 0) {
    return passedTC >= totalTC;
  }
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
    const curIsAptitude = isAptitudeSubmission(sub, aptitudeIdSet);
    const curPassed = isCodingSubmissionPassed(sub, curIsAptitude);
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

/**
 * Builds a normalized aptitude question review item (matching Quiz Results
 * analysis) for both submitted and unanswered aptitude questions in a coding exam.
 */
function buildAptitudeReviewItem(questionRow, submission = null) {
  const rawQuestion = questionRow?.question_raw ?? questionRow?.question ?? {};
  let parsed = {};
  if (typeof rawQuestion === 'string') {
    try {
      parsed = JSON.parse(rawQuestion);
    } catch {
      parsed = {};
    }
  } else if (rawQuestion && typeof rawQuestion === 'object') {
    parsed = rawQuestion;
  }

  const effQ = normalizeEffectiveAptitudeQuestion(questionRow, parsed);

  const options = getOptions(effQ);
  const isFillBlank = String(effQ.question_type || '').toLowerCase() === 'fill_blank';
  const correctIdx = !isFillBlank ? resolveCorrectIndex(effQ, options) : null;
  const accepted = isFillBlank ? getAcceptedAnswers(effQ) : [];
  const correctLetter = !isFillBlank && correctIdx != null ? String.fromCharCode(65 + correctIdx) : '';
  const correctAnswerText = isFillBlank
    ? accepted.join(', ')
    : (correctIdx != null
        ? `${correctLetter}. ${options[correctIdx] || ''}`
        : (questionRow?.correct_option || ''));

  const rawStudentCode = submission?.code != null ? String(submission.code).trim() : '';
  const hasAttempted = Boolean(rawStudentCode && rawStudentCode !== '(Unanswered)');
  let studentLetter = '';
  let studentAnswerDisplay = hasAttempted ? rawStudentCode : '';
  if (!isFillBlank && hasAttempted) {
    const idxSet = studentAnswerIndexes(rawStudentCode, options);
    const pickedIdx = idxSet.size > 0 ? Array.from(idxSet)[0] : null;
    if (pickedIdx != null) {
      studentLetter = String.fromCharCode(65 + pickedIdx);
      if (options[pickedIdx] !== undefined) {
        studentAnswerDisplay = `${studentLetter}. ${options[pickedIdx]}`;
      }
    }
  }

  const isCorrect = Boolean(
    submission &&
    (Number(submission.score) >= 100 || String(submission.status || '').trim() === 'Accepted')
  );

  return {
    id: submission?.id ?? `unanswered-${questionRow.id}`,
    question_id: Number(questionRow?.id ?? submission?.question_id),
    subject: questionRow?.subject || submission?.subject || 'Aptitude',
    is_aptitude: true,
    question_type: effQ.question_type || 'mcq',
    options,
    student_answer: studentAnswerDisplay,
    student_answer_letter: studentLetter,
    correct_option_letter: correctLetter,
    correct_answer: correctAnswerText,
    has_attempted: hasAttempted,
    is_correct: isCorrect,
    score: submission ? (Number(submission.score) || 0) : 0,
    status: submission?.status || (hasAttempted ? 'Wrong Answer' : 'Unanswered'),
    image_url: questionRow?.image_url || parsed.imageUrl || null,
    question: parsed,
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
  buildAptitudeReviewItem,
  normalizeEffectiveAptitudeQuestion,
  gradeAptitudeResponse,
  reconcileAptitudeSubmission,
  rescoreStoredAptitudeSubmissions,
};
