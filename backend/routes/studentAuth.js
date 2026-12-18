const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { sendOTP } = require('../utils/email');
const {
  MASTER_ROLL_NUMBER,
  MASTER_PASSWORD,
  MASTER_PROFILE,
  isMasterConfigured,
  isMasterRoll,
} = require('../utils/masterStudent');
const {
  matchesStudentContext,
  normalizeDepartment,
  isSuperDept,
  sqlNormalizedDepartment,
  normalizeYear,
  normalizeSemester,
  normalizeSection,
  isGlobalSection,
  normalizeExamDateOnly,
  normalizeSubject,
  isCodingPayloadRow,
  matchesQuizContext,
} = require('../utils/studentContextFilters');
const {
  normDate: normalizeCodingExamDate,
  buildExamQuestionsFromRows,
  loadExamQuestions,
  getAssignedQuestionsForExam,
  computeCodingExamScore,
  buildAptitudeReviewItem,
  reconcileAptitudeSubmission,
} = require('../utils/codingExamScoring');
const { reconcileSubmissionCounts } = require('../utils/codingTestCases');
const { getOptions, resolveCorrectIndex, getAcceptedAnswers } = require('../utils/quizScoring');
const { getOrLoad } = require('../utils/examReadCache');
const { verifyPassword } = require('../utils/passwordVerify');

const otpStore = {}; // Temporary memory store for OTPs

// Middleware: verify either IT Admin or Department Admin token
const requireAdminOrITAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    if (decoded.role !== 'itadmin' && decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    req.actor = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// ==================== STUDENT AUTH ====================

// Middleware: verify student token
const studentAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    if (decoded.role !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }
    req.student = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Register
router.post('/register', async (req, res) => {
  try {
    const { rollNumber, email, password, fullName, department, section, year, semester } = req.body;

    if (!rollNumber || !email || !password || !fullName || !department || !section || !year || !semester) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if student already exists
    const [existing] = await db.query('SELECT id FROM students WHERE roll_number = ?', [rollNumber]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Roll number already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      'INSERT INTO students (roll_number, email, password, plain_password, full_name, department, section, year, semester) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [rollNumber, email, hashedPassword, password, fullName, department, section, year, semester]
    );

    res.json({ message: 'Registration successful' });
  } catch (error) {
    console.error('Student registration error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { rollNumber, password } = req.body;

    if (!rollNumber || !password) {
      return res.status(400).json({ message: 'Roll number and password are required' });
    }

    // ---- MASTER STUDENT (all-access, not stored in DB) ----
    if (isMasterRoll(rollNumber)) {
      if (password !== MASTER_PASSWORD) {
        return res.status(401).json({ message: 'Invalid roll number or password' });
      }
      const token = jwt.sign(
        { id: 0, rollNumber: MASTER_ROLL_NUMBER, role: 'student', isMaster: true },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      return res.json({
        token,
        student: MASTER_PROFILE,
        message: 'Login successful',
      });
    }

    const [rows] = await db.query('SELECT * FROM students WHERE roll_number = ?', [rollNumber]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid roll number or password' });
    }

    const student = rows[0];
    const isMatch = await verifyPassword(password, student.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid roll number or password' });
    }

    const token = jwt.sign(
      { id: student.id, rollNumber: student.roll_number, role: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      student: {
        id: student.id,
        rollNumber: student.roll_number,
        email: student.email,
        fullName: student.full_name,
        department: student.department,
        section: student.section,
        year: student.year,
        semester: student.semester,
      },
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Student login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// Forgot Password -> Send OTP
router.post('/forgot-password', async (req, res) => {
  try {
    let { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });
    email = email.trim().toLowerCase();

    const testBypassEnabled =
      email === 'test@test.com' &&
      process.env.NODE_ENV !== 'production' &&
      process.env.ALLOW_TEST_OTP_BYPASS === 'true';

    if (!testBypassEnabled) {
      const [rows] = await db.query('SELECT id FROM students WHERE email = ?', [email]);
      if (rows.length === 0) return res.status(404).json({ message: 'User not found with this email' });
    }

    const otp = testBypassEnabled ? '123456' : crypto.randomInt(100000, 1000000).toString();
    otpStore[email] = { otp, expires: Date.now() + 10 * 60 * 1000, attempts: 0 };

    // Wait for the email to be sent, and return clear details if it fails.
    const result = await sendOTP(email, otp);
    if (!result.success) {
      return res.status(400).json({ 
        message: 'Failed to deliver OTP email.', 
        details: result.error || 'Server configuration error or email was rejected.' 
      });
    }

    res.json({ message: 'OTP sent successfully. Please check your email inbox or spam folder.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Failed to process request' });
  }
});

// Verify OTP & Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    let { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ message: 'All fields are required' });
    email = email.trim().toLowerCase();

    const record = otpStore[email];
    if (!record || record.expires < Date.now()) {
      delete otpStore[email];
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    if (record.otp !== String(otp).trim()) {
      record.attempts = (record.attempts || 0) + 1;
      if (record.attempts >= 5) {
        delete otpStore[email];
        return res.status(429).json({ message: 'Too many invalid OTP attempts. Please request a new OTP.' });
      }
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    
    delete otpStore[email];

    if (
      email === 'test@test.com' &&
      process.env.NODE_ENV !== 'production' &&
      process.env.ALLOW_TEST_OTP_BYPASS === 'true'
    ) {
      return res.json({ message: 'Password reset successfully (TEST MODE)' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE students SET password = ?, plain_password = ? WHERE email = ?', [hashedPassword, newPassword, email]);
    
    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

// Get student profile
router.get('/profile', studentAuth, async (req, res) => {
  try {
    if (req.student.isMaster) return res.json(MASTER_PROFILE);
    const [rows] = await db.query(
      'SELECT id, roll_number, email, full_name, department, section, year, semester FROM students WHERE roll_number = ?',
      [req.student.rollNumber]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Student not found' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
});

// Get Quiz Exams (active exam configs matching student's dept/year/sem/section)
router.get('/available-exams', studentAuth, async (req, res) => {
  try {
    let studentCtx = null;
    if (!req.student.isMaster) {
      const [student] = await db.query(
        'SELECT department, section, year, semester FROM students WHERE roll_number = ?',
        [req.student.rollNumber]
      );
      if (student.length === 0) return res.status(404).json({ message: 'Student not found' });
      studentCtx = student[0];
    }

    const normDept = studentCtx && studentCtx.department
      ? normalizeDepartment(studentCtx.department)
      : '';
    const cacheKey = `student-auth:available-exams:${normDept || 'ALL'}`;
    const { rawConfigs, quizQuestions } = await getOrLoad(cacheKey, async () => {
      let cfgSql = 'SELECT * FROM exam_configs WHERE is_active = 1';
      const cfgParams = [];
      if (normDept) {
        cfgSql += ` AND ${sqlNormalizedDepartment('department')} = ?`;
        cfgParams.push(normDept);
      }
      cfgSql += ' ORDER BY exam_date DESC, id DESC';

      let qSql = `SELECT id, department, section, year, semester, subject, exam_date, question
                  FROM questions`;
      const qParams = [];
      if (normDept) {
        qSql += ` WHERE ${sqlNormalizedDepartment('department')} = ?`;
        qParams.push(normDept);
      }

      const [[configs], [questions]] = await Promise.all([
        db.query(cfgSql, cfgParams),
        db.query(qSql, qParams),
      ]);

      return {
        rawConfigs: configs || [],
        quizQuestions: (questions || []).filter((q) => !isCodingPayloadRow(q)),
      };
    });

    const matchedConfigs = req.student.isMaster
      ? rawConfigs || []
      : (rawConfigs || []).filter((ec) =>
          matchesQuizContext(ec, studentCtx, {
            allowGlobal: true,
            matchSubject: false,
            matchDate: false,
          })
        );

    const exams = matchedConfigs.map((ec) => {
      const ecDate = normalizeExamDateOnly(ec.exam_date);
      const effectiveSection = req.student.isMaster
        ? ec.section
        : studentCtx.section;
      const questionCtx = {
        department: ec.department,
        year: ec.year,
        semester: ec.semester,
        section: effectiveSection,
        subject: ec.subject,
        exam_date: ecDate,
      };
      let matchingQs = quizQuestions.filter((q) =>
        matchesQuizContext(q, questionCtx, {
          allowGlobal: true,
          matchSubject: true,
          matchDate: Boolean(ecDate),
        })
      );
      if (matchingQs.length === 0 && ecDate) {
        matchingQs = quizQuestions.filter(
          (q) =>
            !normalizeExamDateOnly(q.exam_date) &&
            matchesQuizContext(q, questionCtx, {
              allowGlobal: true,
              matchSubject: true,
              matchDate: false,
            })
        );
      }
      return {
        ...ec,
        exam_date: ecDate || null,
        question_count: matchingQs.length,
      };
    });

    res.json(exams);
  } catch (error) {
    console.error('Quiz Exams error:', error);
    res.status(500).json({ message: 'Failed to fetch Quiz Exams' });
  }
});

// Pre-parsed coding exam catalog shared across concurrent students via examReadCache
async function loadCodingExamCatalog() {
  return getOrLoad('student-auth:coding-exam-catalog', async () => {
    const [questions] = await db.query(
      'SELECT id, department, section, year, semester, subject, exam_date, question FROM questions'
    );
    const items = [];
    for (const q of questions || []) {
      const rawQ = typeof q.question === 'string' ? q.question.trimStart() : '';
      if (!rawQ.startsWith('{')) continue;
      let payload;
      try {
        payload = JSON.parse(rawQ);
      } catch {
        continue;
      }
      if (!payload || (payload.usageType && payload.usageType !== 'exam')) continue;
      if (payload.isActive !== true && payload.isLive !== true) continue;

      const dateOnly = normalizeCodingExamDate(q.exam_date) || 'no-date';
      const qIsGlobal = isGlobalSection(q.section);
      if (qIsGlobal && dateOnly === 'no-date') continue;

      const assignedArr = Array.isArray(payload.assignedStudents)
        ? payload.assignedStudents.map((r) => String(r || '').trim().toUpperCase()).filter(Boolean)
        : [];
      const normDept = normalizeDepartment(q.department);
      const normYear = normalizeYear(q.year);
      const normSem = normalizeSemester(q.semester);
      const normSec = normalizeSection(q.section);

      items.push({
        department: q.department,
        section: q.section,
        year: q.year,
        semester: q.semester,
        exam_date: q.exam_date,
        dateOnly,
        qIsGlobal,
        normDept,
        normYear,
        normSem,
        normSec,
        dateContextKey: `${dateOnly}__${normDept}__${normYear}__${normSem}`,
        isAptitude: payload.kind === 'aptitude' || payload.questionCategory === 'aptitude',
        timer: payload.timer || 60,
        assignedSet: assignedArr.length > 0 ? new Set(assignedArr) : null,
      });
    }
    return items;
  });
}

// Get Coding Exams (grouping active questions by exam_date and context, merging Global 'ALL' section questions)
router.get('/available-coding-exams', studentAuth, async (req, res) => {
  try {
    let s;
    if (req.student.isMaster) {
      // Master student — no DB row, treat as "matches everything".
      s = { department: 'ALL', section: 'ALL', year: 'ALL', semester: 'ALL' };
    } else {
      const [student] = await db.query(
        'SELECT department, section, year, semester FROM students WHERE roll_number = ? LIMIT 1',
        [req.student.rollNumber]
      );
      if (student.length === 0) return res.status(404).json({ message: 'Student not found' });
      s = student[0];
    }
    const normalizedStudentDept = normalizeDepartment(s.department);
    const normalizedStudentYear = normalizeYear(s.year);
    const normalizedStudentSem = normalizeSemester(s.semester);
    const normalizedStudentSec = normalizeSection(s.section);
    const studentRoll = String(req.student.rollNumber || '').trim().toUpperCase();

    const catalog = await loadCodingExamCatalog();

    const examsMap = new Map();
    const globalCountByDateContext = new Map();

    for (const item of catalog) {
      const hasAssignedList = item.assignedSet !== null;
      const isExplicitlyAssigned = hasAssignedList && item.assignedSet.has(studentRoll);

      if (hasAssignedList && !isExplicitlyAssigned && !req.student.isMaster) {
        continue;
      }

      if (!isExplicitlyAssigned && !req.student.isMaster) {
        const isDeptMatch = item.normDept === normalizedStudentDept;
        const isSecMatch = item.qIsGlobal || item.normSec === normalizedStudentSec;
        const isYearMatch = item.normYear === normalizedStudentYear;
        const isSemMatch = item.normSem === normalizedStudentSem;
        if (!isDeptMatch || !isYearMatch || !isSemMatch || !isSecMatch) {
          continue;
        }
      }

      const { dateOnly, qIsGlobal, dateContextKey } = item;
      if (qIsGlobal) {
        const prev = globalCountByDateContext.get(dateContextKey) || { total: 0, coding: 0, aptitude: 0 };
        prev.total += 1;
        if (item.isAptitude) prev.aptitude += 1;
        else prev.coding += 1;
        globalCountByDateContext.set(dateContextKey, prev);
      }

      const effectiveSec = req.student.isMaster
        ? item.section
        : (qIsGlobal ? (s.section || 'ALL') : item.section);
      const groupKey = req.student.isMaster
        ? `${dateContextKey}__${item.normSec}`
        : dateContextKey;
      const examId = `${dateOnly}_${item.department}_${effectiveSec}_${item.year}_${item.semester}`;
      const normalizedExamDate = dateOnly !== 'no-date' ? dateOnly : item.exam_date;

      if (!examsMap.has(groupKey)) {
        examsMap.set(groupKey, {
          id: examId,
          department: item.department,
          section: effectiveSec,
          year: item.year,
          semester: item.semester,
          subject: 'Coding Assessment',
          exam_date: normalizedExamDate,
          time_limit: item.timer,
          is_active: true,
          question_count: 0,
          coding_count: 0,
          aptitude_count: 0,
          _dateContextKey: dateContextKey,
        });
      } else if (!req.student.isMaster && !qIsGlobal && isGlobalSection(examsMap.get(groupKey).section)) {
        // Prefer section-specific identifier & timer when both section and Global questions exist on the same date.
        const existing = examsMap.get(groupKey);
        existing.id = examId;
        existing.section = item.section;
        if (item.timer) existing.time_limit = item.timer;
      }

      const exam = examsMap.get(groupKey);
      exam.question_count += 1;
      if (item.isAptitude) exam.aptitude_count += 1;
      else exam.coding_count += 1;
    }

    const exams = Array.from(examsMap.values())
      .map((exam) => {
        const { _dateContextKey, ...rest } = exam;
        if (req.student.isMaster && !isGlobalSection(rest.section)) {
          const gCounts = globalCountByDateContext.get(_dateContextKey);
          if (gCounts) {
            rest.question_count += gCounts.total;
            rest.coding_count += gCounts.coding;
            rest.aptitude_count += gCounts.aptitude;
          }
        }
        return rest;
      })
      .sort((a, b) => new Date(b.exam_date || 0) - new Date(a.exam_date || 0));

    res.json(exams);
  } catch (error) {
    console.error('Coding Exams error:', error);
    res.status(500).json({ message: 'Failed to fetch Coding Exams' });
  }
});

// Get previous exam scores (only if show_previous_scores is enabled for that exam)
router.get('/previous-scores', studentAuth, async (req, res) => {
  try {
    const isMaster = isMasterRoll(req.student.rollNumber);
    const [stuRows] = isMaster
      ? [[]]
      : await db.query(
          'SELECT id, roll_number, department, section, year, semester FROM students WHERE roll_number = ? LIMIT 1',
          [req.student.rollNumber]
        );
    const stu = stuRows[0] || null;
    const studentIdKeys = isMaster
      ? ['0', req.student.rollNumber]
      : Array.from(new Set([stu?.id != null ? String(stu.id) : null, String(req.student.rollNumber)].filter(Boolean)));

    const [[mcqRows], [rawCodingSubs]] = await Promise.all([
      db.query(
        `SELECT r.id, r.subject, r.score, r.total_marks, r.tab_switched, r.submitted_at, r.exam_date,
                r.department, r.section, r.year, r.semester, 'mcq' as type, NULL as question_ids
         FROM responses r
         WHERE r.roll_number = ?
         ORDER BY r.submitted_at DESC`,
        [req.student.rollNumber]
      ),
      studentIdKeys.length > 0
        ? db.query(
            `SELECT id, student_id, question_id, exam_id, code, language,
                    passed_test_cases, total_test_cases, score, status,
                    tab_switched, created_at
             FROM code_submissions
             WHERE student_id IN (?) AND exam_id IS NOT NULL
             ORDER BY created_at DESC`,
            [studentIdKeys]
          )
        : Promise.resolve([[]]),
    ]);

    const { questionsById, examQuestions } = rawCodingSubs.length > 0
      ? await getOrLoad('student-auth:previous-scores-questions', async () => {
          const [qRows] = await db.query(
            `SELECT id, department, section, year, semester, subject, exam_date, question_type, question,
                    options, option_a, option_b, option_c, option_d,
                    correct_option, correct_answer_index, accepted_answers
             FROM questions`
          );
          const byId = new Map();
          for (const q of qRows || []) byId.set(Number(q.id), q);
          return {
            questionsById: byId,
            examQuestions: buildExamQuestionsFromRows(qRows),
          };
        })
      : { questionsById: new Map(), examQuestions: [] };

    const codingSubs = rawCodingSubs.map((cs) => {
      const q = questionsById.get(Number(cs.question_id));
      let normalizedCs = q?.question ? reconcileSubmissionCounts(cs, q.question) : cs;
      if (q) {
        normalizedCs = reconcileAptitudeSubmission(normalizedCs, q);
      }
      return {
        ...normalizedCs,
        question_type: q?.question_type || null,
        question_json: q?.question || null,
        subject: q?.subject || 'Coding Assessment',
        department: stu?.department || 'ALL',
        section: stu?.section || 'ALL',
        year: stu?.year || 'ALL',
        semester: stu?.semester || 'ALL',
      };
    });

    const codingGroups = new Map();
    for (const sub of codingSubs) {
      const bucket = 'attempt';
      const groupKey = `${sub.exam_id}::${sub.student_id}::${bucket}`;
      if (!codingGroups.has(groupKey)) {
        codingGroups.set(groupKey, {
          minId: sub.id,
          examId: sub.exam_id,
          subject: sub.subject || 'Coding Assessment',
          department: sub.department || 'ALL',
          section: sub.section || 'ALL',
          year: sub.year || 'ALL',
          semester: sub.semester || 'ALL',
          tabSwitched: sub.tab_switched ? 1 : 0,
          maxCreatedAt: sub.created_at,
          questionIds: new Set([sub.question_id]),
          submissions: [sub],
        });
      } else {
        const g = codingGroups.get(groupKey);
        g.minId = Math.min(g.minId, sub.id);
        if (sub.tab_switched) g.tabSwitched = 1;
        if (new Date(sub.created_at) > new Date(g.maxCreatedAt)) g.maxCreatedAt = sub.created_at;
        if (sub.subject && g.subject === 'Coding Assessment') g.subject = sub.subject;
        g.questionIds.add(sub.question_id);
        g.submissions.push(sub);
      }
    }

    const codingRows = Array.from(codingGroups.values()).map((g) => {
      const questionIdsList = Array.from(g.questionIds);
      const assignedInfo = getAssignedQuestionsForExam(examQuestions, {
        rollNumber: req.student.rollNumber,
        department: g.department,
        section: g.section,
        year: g.year,
        semester: g.semester,
        examId: g.examId,
        submittedQuestionIds: questionIdsList,
      });
      const {
        passedQuestions,
        totalQuestions,
        codingPassed,
        codingTotal,
        aptitudeScore,
        aptitudeTotal,
      } = computeCodingExamScore(g.submissions, assignedInfo);

      return {
        id: g.minId,
        subject: g.subject,
        score: passedQuestions,
        total_marks: totalQuestions,
        coding_score: codingPassed,
        coding_total: codingTotal,
        aptitude_score: aptitudeScore,
        aptitude_total: aptitudeTotal,
        tab_switched: g.tabSwitched,
        submitted_at: g.maxCreatedAt,
        exam_date: g.maxCreatedAt,
        department: g.department,
        section: g.section,
        year: g.year,
        semester: g.semester,
        type: 'coding',
        question_ids: questionIdsList.join(','),
      };
    });

    const rows = [...mcqRows, ...codingRows].sort(
      (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
    );

    // ---- Respect the admin "Show Previous Score" toggle ----
    const configs = await getOrLoad('student-auth:previous-scores-configs', async () => {
      const [cfgRows] = await db.query(
        `SELECT department, section, year, semester, subject, show_previous_scores, exam_date FROM exam_configs`
      );
      return cfgRows || [];
    });

    // Coding exams store the flag inside each question's JSON settings (reuse cached questionsById).
    const codingShowPrev = new Map();
    for (const r of rows) {
      if (r.type !== 'coding' || !r.question_ids) continue;
      for (const rawId of r.question_ids.split(',')) {
        const qId = parseInt(rawId, 10);
        if (isNaN(qId) || codingShowPrev.has(qId)) continue;
        const q = questionsById.get(qId);
        let showPrev = true;
        if (q && q.question) {
          try {
            const parsed = typeof q.question === 'string' ? JSON.parse(q.question) : q.question;
            if (parsed && parsed.showPrev === false) showPrev = false;
          } catch (e) {}
        }
        codingShowPrev.set(qId, showPrev);
      }
    }

    const mapped = rows.map((row) => {
      let isVisible = true;
      if (row.type === 'coding') {
        if (row.question_ids) {
          const ids = row.question_ids.split(',').map(x => parseInt(x, 10)).filter(n => !isNaN(n));
          // Lock only when EVERY question of that coding exam has showPrev = false
          isVisible = ids.some(id => codingShowPrev.get(id) !== false);
        }
      } else {
        isVisible = isQuizScoreVisible(configs, row);
      }

      const out = { ...row, is_locked: !isVisible };
      delete out.question_ids;
      if (!isVisible) {
        out.score = null;
        out.total_marks = null;
        if (out.type === 'coding') {
          out.coding_score = null;
          out.coding_total = null;
          out.aptitude_score = null;
          out.aptitude_total = null;
        }
      }
      return out;
    });

    res.json(mapped);
  } catch (error) {
    console.error('Previous scores error:', error);
    res.status(500).json({ message: 'Failed to fetch previous scores' });
  }
});

// Debug submissions helper endpoint (Admin / IT Admin only)
router.get('/debug-submissions', requireAdminOrITAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, student_id, question_id, exam_id, score, status, created_at FROM code_submissions ORDER BY created_at DESC LIMIT 50');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function isQuizScoreVisible(configs, row) {
  const candidates = (configs || []).filter((c) =>
    matchesQuizContext(c, row, {
      allowGlobal: true,
      matchSubject: true,
      matchDate: false,
    })
  );
  if (candidates.length === 0) return true; // no config for this exam -> legacy, keep showing
  const rowDate = normalizeExamDateOnly(row.exam_date);
  const dateMatched = rowDate
    ? candidates.filter((c) => normalizeExamDateOnly(c.exam_date) === rowDate)
    : [];
  const pool = dateMatched.length > 0 ? dateMatched : candidates;
  // Lock the score only when the matching config(s) turned the toggle OFF
  return pool.some((c) => Number(c.show_previous_scores) === 1);
}

// Get detailed score with questions and answers for a specific response
router.get('/score-details/:responseId', studentAuth, async (req, res) => {
  try {
    // Get the response
    const [responses] = await db.query(
      `SELECT * FROM responses WHERE id = ? AND roll_number = ?`,
      [req.params.responseId, req.student.rollNumber]
    );
    if (responses.length === 0) return res.status(404).json({ message: 'Response not found' });

    const response = responses[0];

    const configs = await getOrLoad('student-auth:previous-scores-configs', async () => {
      const [cfgRows] = await db.query(
        `SELECT department, section, year, semester, subject, show_previous_scores, exam_date FROM exam_configs`
      );
      return cfgRows || [];
    });
    if (!isQuizScoreVisible(configs, response)) {
      return res.status(403).json({
        locked: true,
        message: 'Previous score and analysis are locked by the administrator.',
      });
    }

    // Parse stored answers FIRST - the keys are the exact question IDs this student attempted
    let studentAnswers = {};
    try {
      studentAnswers = response.answers ? (typeof response.answers === 'string' ? JSON.parse(response.answers) : response.answers) : {};
    } catch (e) { }

    const answeredIds = Object.keys(studentAnswers).map(k => parseInt(k, 10)).filter(n => !isNaN(n));

    const [deptQuizRows] = await db.query(
      `SELECT id, department, section, year, semester, subject, exam_date, question,
              option_a, option_b, option_c, option_d, correct_option,
              question_type, options, correct_answer_index, accepted_answers, image_url
       FROM questions
       WHERE ${sqlNormalizedDepartment('department')} = ?
       ORDER BY id ASC`,
      [normalizeDepartment(response.department)]
    );
    const contextQuizPool = (deptQuizRows || []).filter(
      (q) =>
        !isCodingPayloadRow(q) &&
        matchesQuizContext(q, response, { allowGlobal: true, matchSubject: true, matchDate: false })
    );

    let finalQuestions = [];

    // 0) PRIMARY: use answered IDs only to identify the exact quiz's exam_date,
    // then fetch the full quiz set so unanswered questions are also shown.
    if (answeredIds.length > 0) {
      const [attemptedQuestions] = await db.query(
        `SELECT id, exam_date FROM questions WHERE id IN (?)`,
        [answeredIds]
      );

      const examDates = [...new Set(
        attemptedQuestions
          .map(q => normalizeExamDateOnly(q.exam_date))
          .filter(Boolean)
      )];

      if (examDates.length === 1) {
        finalQuestions = contextQuizPool.filter((q) => normalizeExamDateOnly(q.exam_date) === examDates[0]);
      } else if (attemptedQuestions.length > 0) {
        const legacyQuiz = contextQuizPool.filter((q) => !normalizeExamDateOnly(q.exam_date));
        finalQuestions = legacyQuiz.length >= response.total_marks ? legacyQuiz : [];
      }
    }

    // 1) Fallback: response exam_date or submitted_at date match
    const targetDate = normalizeExamDateOnly(response.exam_date || response.submitted_at);
    if (finalQuestions.length === 0 && targetDate) {
      finalQuestions = contextQuizPool.filter((q) => normalizeExamDateOnly(q.exam_date) === targetDate);
    }

    // 2) Fallback: closest exam_date on or before submission
    if (finalQuestions.length === 0 && targetDate) {
      const priorDates = contextQuizPool
        .map((q) => normalizeExamDateOnly(q.exam_date))
        .filter((d) => d && d <= targetDate)
        .sort()
        .reverse();
      if (priorDates.length > 0) {
        finalQuestions = contextQuizPool.filter((q) => normalizeExamDateOnly(q.exam_date) === priorDates[0]);
      }
    }

    // 3) Last resort: legacy questions with no exam_date or answered IDs
    if (finalQuestions.length === 0 && answeredIds.length > 0) {
      const placeholders = answeredIds.map(() => '?').join(',');
      const [byIds] = await db.query(
        `SELECT id, question, option_a, option_b, option_c, option_d, correct_option, correct_answer_index, accepted_answers, question_type, image_url
         FROM questions WHERE id IN (${placeholders}) ORDER BY FIELD(id, ${placeholders})`,
        [...answeredIds, ...answeredIds]
      );
      finalQuestions = byIds;
    }

    if (finalQuestions.length === 0) {
      finalQuestions = contextQuizPool.filter((q) => !normalizeExamDateOnly(q.exam_date));
    }

    const { scoreQuestion, resolveCorrectIndex, getOptions } = require('../utils/quizScoring');

    const enrichedQuestions = finalQuestions.map((q) => {
      const studentAns = studentAnswers[q.id] ?? studentAnswers[String(q.id)];
      const isCorrect = scoreQuestion(q, studentAns);

      const options = getOptions(q);
      const correctIdx = resolveCorrectIndex(q, options);
      const correctLetter = correctIdx != null ? ['A', 'B', 'C', 'D'][correctIdx] : (q.correct_option || '');

      let studentLetter = '';
      if (studentAns != null && String(studentAns).trim() !== '') {
        const raw = String(studentAns).trim();
        if (/^\d+$/.test(raw)) {
          const num = Number(raw);
          studentLetter = ['A', 'B', 'C', 'D'][num] || raw;
        } else {
          studentLetter = raw.toUpperCase();
        }
      }

      return {
        ...q,
        is_correct: isCorrect,
        student_answer_letter: studentLetter,
        correct_option_letter: correctLetter
      };
    });

    res.json({ response, questions: enrichedQuestions, studentAnswers });
  } catch (error) {
    console.error('Score details error:', error);
    res.status(500).json({ message: 'Failed to fetch score details' });
  }
});

// Get coding score details (returns all questions in the same assessment session)
router.get('/coding-score-details/:id', studentAuth, async (req, res) => {
  try {
    const isMaster = isMasterRoll(req.student.rollNumber);
    const [[targetRows], [stuRows]] = await Promise.all([
      db.query('SELECT exam_id, student_id, created_at FROM code_submissions WHERE id = ? LIMIT 1', [req.params.id]),
      isMaster
        ? Promise.resolve([[]])
        : db.query('SELECT id, roll_number, department, section, year, semester FROM students WHERE roll_number = ? LIMIT 1', [req.student.rollNumber]),
    ]);

    if (targetRows.length === 0) return res.status(404).json({ message: 'Coding submission not found' });
    const stu = stuRows[0] || null;
    const { exam_id, student_id, created_at } = targetRows[0];
    const allowedIds = new Set(
      isMaster
        ? ['0', String(req.student.rollNumber).trim()]
        : [stu?.id != null ? String(stu.id).trim() : null, String(req.student.rollNumber).trim()].filter(Boolean)
    );
    if (!allowedIds.has(String(student_id).trim())) {
      return res.status(404).json({ message: 'Coding submission not found' });
    }
    const department = stu?.department || null;
    const section = stu?.section || null;
    const year = stu?.year || null;
    const semester = stu?.semester || null;

    const timeBucketClause = '';
    const queryParams = [exam_id, Array.from(allowedIds)];

    const [rows] = await db.query(
      `SELECT cs.*, q.subject, q.question as question_raw,
              q.question_type, q.options, q.option_a, q.option_b, q.option_c, q.option_d,
              q.correct_option, q.correct_answer_index, q.accepted_answers, q.image_url
       FROM code_submissions cs
       JOIN questions q ON q.id = cs.question_id
       WHERE cs.exam_id = ? AND cs.student_id IN (?)${timeBucketClause}`,
      queryParams
    );

    if (rows.length > 0) {
      const anyVisible = rows.some((r) => {
        try {
          const parsed = typeof r.question_raw === 'string' ? JSON.parse(r.question_raw) : r.question_raw;
          return !(parsed && parsed.showPrev === false);
        } catch {
          return true;
        }
      });
      if (!anyVisible) {
        return res.status(403).json({
          locked: true,
          message: 'Previous score and analysis are locked by the administrator.',
        });
      }
    }

    const submissions = rows.map(r => {
      const reconciled = reconcileSubmissionCounts(r, r.question_raw);
      let parsed = {};
      try { parsed = JSON.parse(r.question_raw); } catch {}
      const isAptitude = Boolean(reconciled.is_aptitude || String(r.language || '').toLowerCase() === 'aptitude' || parsed.kind === 'aptitude');
      if (isAptitude) {
        const healed = reconcileAptitudeSubmission(reconciled, { ...r, question: r.question_raw });
        const aptItem = buildAptitudeReviewItem({ ...r, id: r.question_id }, healed);
        const { question_raw, option_a, option_b, option_c, option_d, correct_option, correct_answer_index, accepted_answers, ...rest } = healed;
        return {
          ...rest,
          ...aptItem,
          id: healed.id,
        };
      }
      const { question_raw, option_a, option_b, option_c, option_d, correct_option, correct_answer_index, accepted_answers, ...rest } = reconciled;
      return {
        ...rest,
        is_aptitude: false,
        image_url: r.image_url || parsed.imageUrl || null,
        question: parsed,
      };
    });

    const examQuestions = await loadExamQuestions(db);
    const assignedInfo = getAssignedQuestionsForExam(examQuestions, {
      rollNumber: req.student.rollNumber,
      department,
      section,
      year,
      semester,
      examId: exam_id,
      submittedQuestionIds: rows.map(r => r.question_id),
    });

    const submittedAptByQId = new Map();
    for (const sub of submissions) {
      if (sub.is_aptitude) {
        submittedAptByQId.set(Number(sub.question_id), sub);
      }
    }

    const missingAptIds = (assignedInfo.aptitudeQuestionIds || []).filter(
      (qId) => !submittedAptByQId.has(Number(qId))
    );
    if (missingAptIds.length > 0) {
      const placeholders = missingAptIds.map(() => '?').join(',');
      const [missingRows] = await db.query(
        `SELECT id, subject, question as question_raw, question_type, options,
                option_a, option_b, option_c, option_d,
                correct_option, correct_answer_index, accepted_answers, image_url
         FROM questions
         WHERE id IN (${placeholders})`,
        missingAptIds
      );
      for (const qRow of missingRows) {
        submittedAptByQId.set(Number(qRow.id), buildAptitudeReviewItem(qRow, null));
      }
    }

    const aptitudeQuestions = Array.from(submittedAptByQId.values()).sort(
      (a, b) => Number(a.question_id) - Number(b.question_id)
    );

    const {
      passedQuestions,
      totalQuestions,
      codingPassed,
      codingTotal,
      aptitudeScore,
      aptitudeTotal,
      percentage,
    } = computeCodingExamScore(submissions, assignedInfo);

    res.json({
      submissions,
      aptitudeQuestions,
      summary: {
        subject: rows[0]?.subject || 'Coding Assessment',
        passedQuestions,
        totalQuestions,
        codingScore: codingPassed,
        codingTotal,
        aptitudeScore,
        aptitudeTotal,
        percentage,
      },
    });
  } catch (error) {
    console.error('Coding score details error:', error);
    res.status(500).json({ message: 'Failed to fetch coding details' });
  }
});

// Update student email
router.post('/update-email', studentAuth, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const [existing] = await db.query('SELECT id FROM students WHERE email = ? AND roll_number != ?', [email, req.student.rollNumber]);
    if (existing.length > 0) return res.status(409).json({ message: 'This email is already registered to another account' });

    await db.query('UPDATE students SET email = ? WHERE roll_number = ?', [email, req.student.rollNumber]);
    res.json({ message: 'Email updated successfully', email });
  } catch (error) {
    console.error('Update email error:', error);
    res.status(500).json({ message: 'Failed to update email' });
  }
});

// ==================== IT ADMIN & ADMIN: MANAGE STUDENTS ====================

// Get all students (Requires IT Admin or Admin token; only IT Admin receives plain_password)
router.get('/all', requireAdminOrITAdmin, async (req, res) => {
  try {
    let { department, year, semester, section } = req.query;
    const isITAdmin = req.actor.role === 'itadmin';

    // Department-scoped admins can only inspect students in their own department
    if (!isITAdmin && req.actor.department && !isSuperDept(req.actor.department)) {
      department = req.actor.department;
    }

    const columns = isITAdmin
      ? 'id, roll_number, plain_password, full_name, department, section, year, semester, created_at'
      : 'id, roll_number, full_name, department, section, year, semester, created_at';

    let query = `SELECT ${columns} FROM students WHERE 1=1`;
    const params = [];
    if (department) {
      query += ` AND ${sqlNormalizedDepartment('department')} = ?`;
      params.push(normalizeDepartment(department));
    }
    query += ' ORDER BY roll_number';
    const [rows] = await db.query(query, params);
    res.json(rows.filter((student) => matchesStudentContext(student, { department, year, semester, section })));
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch students' });
  }
});

// Delete student (Requires IT Admin or authorized Admin token)
router.delete('/:id', requireAdminOrITAdmin, async (req, res) => {
  try {
    const isITAdmin = req.actor.role === 'itadmin';
    if (!isITAdmin && req.actor.department && !isSuperDept(req.actor.department)) {
      const [rows] = await db.query('SELECT department FROM students WHERE id = ?', [req.params.id]);
      if (rows.length === 0) return res.status(404).json({ message: 'Student not found' });
      if (normalizeDepartment(req.actor.department) !== normalizeDepartment(rows[0].department)) {
        return res.status(403).json({ message: 'Forbidden: Cannot delete students outside your department' });
      }
    }

    await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    res.json({ message: 'Student deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete student' });
  }
});

// Promote students (Requires IT Admin or authorized Admin token)
router.post('/promote', requireAdminOrITAdmin, async (req, res) => {
  try {
    let { department, fromYear, fromSem, toYear, toSem } = req.body;
    if (!fromYear || !fromSem || !toYear || !toSem) {
      return res.status(400).json({ message: 'From and To Year/Semester are required' });
    }

    if (req.actor.role !== 'itadmin' && req.actor.department && !isSuperDept(req.actor.department)) {
      department = req.actor.department;
    }

    let query = 'UPDATE students SET year = ?, semester = ? WHERE year = ? AND semester = ?';
    const params = [toYear, toSem, fromYear, fromSem];

    if (department && department !== 'ALL') {
      query += ' AND department = ?';
      params.push(department);
    }

    const [result] = await db.query(query, params);
    res.json({ message: `Successfully promoted ${result.affectedRows} students` });
  } catch (error) {
    console.error('Promotion error:', error);
    res.status(500).json({ message: 'Failed to promote students' });
  }
});

module.exports = router;
