// Updated: 2026-07-30 - Exam Scoring & Isolated Student Responses
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isMasterRoll } = require('../utils/masterStudent');
const { scoreQuestionSet } = require('../utils/quizScoring');
const { submitJudge0 } = require('../utils/judge0Client');
const {
  normalizeDepartment,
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
const { getOrLoad } = require('../utils/examReadCache');

const normDate = (d) => normalizeExamDateOnly(d) || null;

// Base route for health check
router.get('/', (req, res) => {
  res.json({ status: 'Student API is running', timestamp: new Date().toISOString() });
});

// Check duplicate attempt - STRICT: only one attempt per EXACT exam (subject + exam date)
router.get('/check-attempt', async (req, res) => {
  try {
    const { rollNumber, department, section, year, semester, subject, examDate } = req.query;

    // Master student can attempt every exam any number of times.
    if (isMasterRoll(rollNumber)) {
      return res.json({ isDuplicate: false, attemptCount: 0 });
    }

    if (!rollNumber || !department || !section) {
      return res.json({ isDuplicate: false, attemptCount: 0 });
    }

    const examDay = normalizeExamDateOnly(examDate) || normalizeExamDateOnly(new Date());
    const [rows] = await db.query(
      `SELECT id, department, section, year, semester, subject, exam_date, submitted_at
       FROM responses
       WHERE roll_number = ?`,
      [rollNumber]
    );

    const ctx = { department, section, year: year || '1', semester: semester || '1', subject: subject || '' };
    const matching = (rows || []).filter((r) => {
      if (!matchesQuizContext(r, ctx, { matchSubject: true, matchDate: false, allowGlobal: true })) {
        return false;
      }
      const rExamDay = normalizeExamDateOnly(r.exam_date);
      const rSubDay = normalizeExamDateOnly(r.submitted_at);
      return (rExamDay && rExamDay === examDay) || (!rExamDay && rSubDay === examDay) || rSubDay === examDay;
    });

    res.json({ isDuplicate: matching.length > 0, attemptCount: matching.length });
  } catch (error) {
    console.error('Check attempt error:', error);
    res.json({ isDuplicate: false, attemptCount: 0 });
  }
});

// Get exam config for students (to check if exam is active and get time limit)
router.get('/exam-config', async (req, res) => {
  try {
    const { department, section, year, semester, subject, examDate } = req.query;
    const normDept = normalizeDepartment(department);
    const normSec = normalizeSection(section);
    const normYr = normalizeYear(year || '1');
    const normSem = normalizeSemester(semester || '1');
    const normSub = normalizeSubject(subject);
    const normDt = normalizeExamDateOnly(examDate);

    const cacheKey = `exam-config:${normDept}|${normSec}|${normYr}|${normSem}|${normSub}|${normDt}`;
    const configPayload = await getOrLoad(cacheKey, async () => {
      const params = [];
      let query = 'SELECT * FROM exam_configs WHERE 1=1';
      if (normDept) {
        query += ` AND ${sqlNormalizedDepartment('department')} = ?`;
        params.push(normDept);
      }

      const [rows] = await db.query(query, params);
      const ctx = {
        department: department || '',
        section: section || '',
        year: year || '1',
        semester: semester || '1',
        subject: subject || '',
        exam_date: normDt,
      };

      const baseMatches = (rows || []).filter((cfg) =>
        matchesQuizContext(cfg, ctx, { matchSubject: Boolean(normSub), matchDate: false, allowGlobal: true })
      );

      let matched = normDt
        ? baseMatches.filter((cfg) => normalizeExamDateOnly(cfg.exam_date) === normDt)
        : baseMatches;
      if (matched.length === 0 && normDt) {
        matched = baseMatches.filter((cfg) => !normalizeExamDateOnly(cfg.exam_date));
      }

      if (matched.length === 0) {
        return { is_active: false, time_limit: 15 };
      }

      const best =
        matched.find((c) => c.is_active === 1 || c.is_active === true) || matched[0];
      return {
        ...best,
        exam_date: normalizeExamDateOnly(best.exam_date) || best.exam_date,
      };
    });

    res.json(configPayload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch exam config' });
  }
});

// Get questions for student (including image_url) - with shuffle support
router.get('/questions', async (req, res) => {
  const { department, section, year, semester, subject, examDate } = req.query;
  const normDept = normalizeDepartment(department);
  const normSec = normalizeSection(section);
  const normYr = normalizeYear(year || '1');
  const normSem = normalizeSemester(semester || '1');
  const normSub = normalizeSubject(subject);
  const normDt = normalizeExamDateOnly(examDate);

  try {
    const cacheKey = `questions:${normDept}|${normSec}|${normYr}|${normSem}|${normSub}|${normDt}`;
    const { shouldShuffle, rows } = await getOrLoad(cacheKey, async () => {
      const ctx = {
        department: department || '',
        section: section || '',
        year: year || '1',
        semester: semester || '1',
        subject: subject || '',
        exam_date: normDt,
      };

      let cfgSql = 'SELECT shuffle_questions, department, section, year, semester, subject, exam_date FROM exam_configs WHERE 1=1';
      const cfgParams = [];
      if (normDept) {
        cfgSql += ` AND ${sqlNormalizedDepartment('department')} = ?`;
        cfgParams.push(normDept);
      }

      let qSql = `SELECT id, department, section, year, semester, subject, exam_date, question,
         option_a, option_b, option_c, option_d, correct_option, image_url,
         question_type, options, correct_answer_index, accepted_answers
         FROM questions WHERE 1=1`;
      const qParams = [];
      if (normDept) {
        qSql += ` AND ${sqlNormalizedDepartment('department')} = ?`;
        qParams.push(normDept);
      }

      const [[configRows], [rawRows]] = await Promise.all([
        db.query(cfgSql, cfgParams),
        db.query(qSql, qParams),
      ]);

      const matchingCfgs = (configRows || []).filter((cfg) =>
        matchesQuizContext(cfg, ctx, { matchSubject: Boolean(normSub), matchDate: Boolean(normDt), allowGlobal: true })
      );
      const shuffleEnabled = matchingCfgs.some((c) => c.shuffle_questions === 1 || c.shuffle_questions === true);

      const candidateQuizRows = (rawRows || []).filter(
        (q) =>
          !isCodingPayloadRow(q) &&
          matchesQuizContext(q, ctx, { matchSubject: Boolean(normSub), matchDate: false, allowGlobal: true })
      );

      let hydrated = normDt
        ? candidateQuizRows.filter((q) => normalizeExamDateOnly(q.exam_date) === normDt)
        : candidateQuizRows;
      if (hydrated.length === 0 && normDt) {
        hydrated = candidateQuizRows.filter((q) => !normalizeExamDateOnly(q.exam_date));
      }

      // Hydrate: parse JSON, fill options[] from legacy option_a..d, drop correct_option for security
      const sanitized = hydrated.map((q) => {
        const clone = { ...q, exam_date: normalizeExamDateOnly(q.exam_date) || q.exam_date };
        if (typeof clone.options === 'string') {
          try { clone.options = JSON.parse(clone.options); } catch { clone.options = null; }
        }
        const cleanOpts = Array.isArray(clone.options)
          ? clone.options.map((v) => (v == null ? '' : String(v))).filter((v) => v.trim() !== '')
          : [];
        if (cleanOpts.length > 0) {
          clone.options = cleanOpts;
        } else if (clone.option_a || clone.option_b || clone.option_c || clone.option_d) {
          clone.options = [clone.option_a, clone.option_b, clone.option_c, clone.option_d]
            .map((v) => (v == null ? '' : String(v)))
            .filter((v) => v.trim() !== '');
        }
        if (!clone.question_type) clone.question_type = 'mcq';
        delete clone.correct_option;
        delete clone.correct_answer_index;
        delete clone.accepted_answers;
        return clone;
      });

      return { shouldShuffle: shuffleEnabled, rows: sanitized };
    });

    // Clone shallow array before shuffling so each student receives an independent order
    const responseRows = [...rows];
    if (shouldShuffle && responseRows.length > 1) {
      for (let i = responseRows.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [responseRows[i], responseRows[j]] = [responseRows[j], responseRows[i]];
      }
    }

    res.json(responseRows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
});

// Get practice/exam questions directly by extracting their JSON usageType
// STRICT section-aware filtering (including Global 'ALL' section questions)
router.get('/coding-questions', async (req, res) => {
  try {
    const { type, department, section, year, semester, subject, examDate } = req.query;

    const cacheKey = `coding-questions:${type || ''}|${department || ''}|${section || ''}|${year || ''}|${semester || ''}|${subject || ''}|${examDate || ''}`;
    const filteredQs = await getOrLoad(cacheKey, async () => {
      const params = [];
      let sql = `SELECT * FROM questions WHERE section IS NOT NULL AND section <> ''`;

      if (subject)  { sql += ` AND subject = ?`;         params.push(subject); }
      if (examDate) { sql += ` AND DATE(exam_date) = ?`; params.push(examDate); }

      console.log('[coding-questions] filter:', { type, department, section, year, semester, subject, examDate });

      const [rows] = await db.query(sql, params);

      const isAll = (v) => !v || String(v).trim().toUpperCase() === 'ALL';

      const result = rows
        .filter(q => {
          try {
            const parsed = JSON.parse(q.question);
            if (type && parsed.usageType !== type) return false;
          } catch {
            return false;
          }

          if (!isAll(department) && normalizeDepartment(q.department) !== normalizeDepartment(department)) {
            return false;
          }
          if (!isAll(year) && normalizeYear(q.year) !== normalizeYear(year)) {
            return false;
          }
          if (!isAll(semester) && normalizeSemester(q.semester) !== normalizeSemester(semester)) {
            return false;
          }
          if (!isAll(section)) {
            if (!isGlobalSection(q.section) && normalizeSection(q.section) !== normalizeSection(section)) {
              return false;
            }
          }
          return true;
        })
        .map(q => {
          const sanitized = {
            ...q,
            exam_date: q.exam_date ? (normDate(q.exam_date) || q.exam_date) : q.exam_date,
          };
          if (typeof sanitized.options === 'string') {
            try { sanitized.options = JSON.parse(sanitized.options); } catch { sanitized.options = null; }
          }
          try {
            const parsed = JSON.parse(sanitized.question);
            if ((!sanitized.options || !sanitized.options.length) && Array.isArray(parsed.options) && parsed.options.length) {
              sanitized.options = parsed.options;
            }
            if ((!sanitized.options || !sanitized.options.length) && (sanitized.question_type === 'mcq' || parsed.kind === 'aptitude') && (sanitized.option_a || sanitized.option_b || sanitized.option_c || sanitized.option_d)) {
              sanitized.options = [sanitized.option_a, sanitized.option_b, sanitized.option_c, sanitized.option_d]
                .map(v => v == null ? '' : String(v))
                .filter(Boolean);
            }
            if (parsed && (parsed.correctIndex !== undefined || parsed.correctOption !== undefined || parsed.acceptedAnswers !== undefined)) {
              delete parsed.correctIndex;
              delete parsed.correctOption;
              delete parsed.acceptedAnswers;
              sanitized.question = JSON.stringify(parsed);
            }
          } catch {}
          delete sanitized.correct_option;
          delete sanitized.correct_answer_index;
          delete sanitized.accepted_answers;
          return sanitized;
        });

      console.log(`[coding-questions] returned=${result.length} (raw=${rows.length}) section=${section || 'ANY'}`);
      return result;
    });

    res.json(filteredQs);
  } catch (err) {
    console.error('coding practice questions query error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Run Code and Auto Evaluate Test Cases via Judge0 API
router.post('/run-code', async (req, res) => {
  try {
    const { code, language, questionId, isSubmit } = req.body;

    if (!questionId || !code || !language) {
      return res.status(400).json({ error: "Missing required parameters: code, language, questionId" });
    }

    // 1. Get test cases from DB
    const [rows] = await db.query(
      "SELECT question FROM questions WHERE id = ?",
      [questionId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Question context not found in database." });
    }

    let questionData = {};
    try {
      questionData = JSON.parse(rows[0].question);
    } catch (e) {
      console.warn("Could not structure question json payload.");
    }

    // Parse visible testCases
    let testCases = [];
    if (Array.isArray(questionData.testCases)) testCases = questionData.testCases;
    else if (Array.isArray(questionData.cases)) testCases = questionData.cases;
    else if (typeof questionData.testCases === 'string' && questionData.testCases.startsWith('[')) {
      try { testCases = JSON.parse(questionData.testCases); } catch (e) { }
    } else if (typeof questionData.cases === 'string' && questionData.cases.startsWith('[')) {
      try { testCases = JSON.parse(questionData.cases); } catch (e) { }
    }

    // Parse hidden testCases
    let hiddenCases = [];
    if (Array.isArray(questionData.hiddenCases)) hiddenCases = questionData.hiddenCases;
    else if (typeof questionData.hiddenCases === 'string' && questionData.hiddenCases.startsWith('[')) {
      try { hiddenCases = JSON.parse(questionData.hiddenCases); } catch (e) { }
    }

    // If it's a real submission, evaluate BOTH visible and hidden tests
    if (isSubmit === true && hiddenCases.length > 0) {
      testCases = testCases.concat(hiddenCases.map(hc => ({ ...hc, isHidden: true })));
    } else if (isSubmit === false && testCases.length > 3) {
      // If it's just a run, and there are many visible test cases, they might want to only run the first 2-3.
      // But let's just run all explicitly defined visible ones for 'Run Code'. The user can define hidden.
    }

    // Default to at least one run if missing
    if (testCases.length === 0) {
      testCases = [{ input: "", output: "" }];
    }

    const languageMap = {
      python: 71, // python 3.8.1
      java: 62, // java 13.0.1
      cpp: 54, // cpp 17
      c: 50, // gcc 9.2.0
      data_structures_c: 50, // gcc 9.2.0
      js: 63 // Node.js 12
    };

    const langId = languageMap[language.toLowerCase()] || 71;

    let passed = 0;
    let total = testCases.length;
    let detailedResults = [];
    let isExecutionHalted = false;

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const data = await submitJudge0({
        source_code: code,
        language_id: langId,
        stdin: tc.input || '',
        expected_output: tc.output || '',
        cpu_time_limit: 2,
        wall_time_limit: 5,
      });

      if (data.error || data.message) {
        detailedResults.push({
          testCase: i + 1,
          status: "API Error",
          error: data.message || data.error,
          input: tc.input || "",
          expectedOutput: tc.output || "",
          passed: false
        });
        isExecutionHalted = true;
        break; // Stop early if API configuration error
      }

      // Check status from Judge0
      const statusId = data.status ? data.status.id : null;
      const statusDescription = data.status ? data.status.description : "Unknown Error";

      let outString = data.stdout || "";
      let compilerError = data.compile_output || "";
      let runtimeError = data.stderr || "";

      // Check for Timeout
      if (statusId === 5) {
        runtimeError = "Time Limit Exceeded";
      }

      let currentPass = false;
      let displayStatus = "Running";
      let errorDetail = "";

      if (compilerError) {
        displayStatus = "Compilation Error";
        currentPass = false;
        isExecutionHalted = true;
        errorDetail = compilerError;
      } else if (runtimeError) {
        displayStatus = "Runtime Error";
        currentPass = false;
        isExecutionHalted = true;
        errorDetail = runtimeError;
      } else {
        // Normal execution -> MULTILINE NORMALIZATION
        function normalizeLines(text) {
          if (!text) return [];
          return text.trim().split("\n").map(line => line.trim());
        }

        const actualLines = normalizeLines(outString);
        const expectedLines = normalizeLines(tc.output || "");

        const isEqual =
          actualLines.length === expectedLines.length &&
          actualLines.every((line, idx) => line === expectedLines[idx]);

        if (isEqual || (!tc.output || tc.output.trim() === '')) {
          // Accept if output exactly matches expected, OR if no explicit expected output was given.
          currentPass = true;
          displayStatus = "Accepted";
          passed++;
        } else {
          currentPass = false;
          displayStatus = "Wrong Answer";
        }
      }

      detailedResults.push({
        testCase: i + 1,
        status: displayStatus,
        passed: currentPass,
        input: tc.input || "",
        expectedOutput: tc.output || "",
        actualOutput: outString,
        compileError: compilerError,
        runtimeError: runtimeError,
        time: data.time || "0",
        memory: data.memory || "0"
      });

      // Stop on compilation error
      if (isExecutionHalted) {
        break;
      }
    }

    let finalResult = "Accepted";
    if (isExecutionHalted) {
      finalResult = detailedResults[detailedResults.length - 1].status;
    } else if (passed !== total) {
      finalResult = "Wrong Answer";
    }

    res.json({
      success: true,
      passed,
      total,
      result: finalResult,
      detailedResults
    });

  } catch (err) {
    console.error('Judge0 compilation error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Submit exam - STRICT: 1 attempt per subject per day
router.post('/submit-exam', async (req, res) => {
  try {
    const { rollNumber, name, department, section, year, semester, subject, examDate, answers, tabSwitched } = req.body;

    if (!rollNumber || !name || !department || !section) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const submitCtx = {
      department,
      section,
      year: year || '1',
      semester: semester || '1',
      subject: subject || '',
    };
    const examDay = normDate(examDate) || normDate(new Date());

    // Block duplicate attempts for THIS EXACT exam only (master student is exempt)
    if (!isMasterRoll(rollNumber)) {
      const [dupRows] = await db.query(
        `SELECT id, department, section, year, semester, subject, exam_date, submitted_at
         FROM responses
         WHERE roll_number = ?`,
        [rollNumber]
      );
      const hasDup = (dupRows || []).some((r) => {
        if (!matchesQuizContext(r, submitCtx, { matchSubject: true, matchDate: false, allowGlobal: true })) {
          return false;
        }
        const rExamDay = normalizeExamDateOnly(r.exam_date);
        const rSubDay = normalizeExamDateOnly(r.submitted_at);
        return (rExamDay && rExamDay === examDay) || (!rExamDay && rSubDay === examDay) || rSubDay === examDay;
      });
      if (hasDup) {
        return res.status(409).json({ message: 'You have already submitted this exam. Only one attempt per exam is allowed.' });
      }
    }

    // Get correct answers (date-aware + normalized department/section/year/semester match)
    const normalizedDeptKey = normalizeDepartment(department);
    const normalizedSection = String(section || '').replace(/^section\s+/i, '').trim() || section;

    const [rawDeptQuestions] = await db.query(
      `SELECT id, department, section, year, semester, subject, exam_date, question,
              correct_option, question_type, correct_answer_index, accepted_answers,
              options, option_a, option_b, option_c, option_d
       FROM questions
       WHERE ${sqlNormalizedDepartment('department')} = ?`,
      [normalizedDeptKey]
    );

    const matchingSubjectQuiz = (rawDeptQuestions || []).filter(
      (q) =>
        !isCodingPayloadRow(q) &&
        matchesQuizContext(q, submitCtx, { matchSubject: true, matchDate: false, allowGlobal: true })
    );
    let questions = examDay
      ? matchingSubjectQuiz.filter((q) => normalizeExamDateOnly(q.exam_date) === examDay)
      : matchingSubjectQuiz;
    if (questions.length === 0 && examDay) {
      questions = matchingSubjectQuiz.filter((q) => !normalizeExamDateOnly(q.exam_date));
    }

    // Safety fallback: if the client did not pass the exact exam date, score only
    // the question ids that were actually shown/answered instead of mixing exams.
    if (questions.length === 0 && answers && Object.keys(answers).length > 0) {
      const answeredIds = Object.keys(answers).map(Number).filter(Number.isFinite);
      if (answeredIds.length > 0) {
        const placeholders = answeredIds.map(() => '?').join(',');
        const [answeredQuestions] = await db.query(
          `SELECT id, question, correct_option, question_type, correct_answer_index, accepted_answers,
            options, option_a, option_b, option_c, option_d
           FROM questions WHERE id IN (${placeholders})`,
          answeredIds
        );
        questions = answeredQuestions.filter((q) => !isCodingPayloadRow(q));
      }
    }

    // Calculate score with robust MCQ/fill-blank matching.
    const parsedAnswers = typeof answers === 'string' ? JSON.parse(answers || '{}') : (answers || {});
    let score = scoreQuestionSet(questions, parsedAnswers);
    let totalMarks = questions.length;

    // Ensure totalMarks matches the full exam question count for THIS SPECIFIC EXAM
    try {
      const [maxRows] = await db.query(
        `SELECT department, section, year, semester, subject, exam_date, submitted_at, total_marks
         FROM responses
         WHERE ${sqlNormalizedDepartment('department')} = ?`,
        [normalizedDeptKey]
      );
      for (const mr of maxRows || []) {
        if (!matchesQuizContext(mr, submitCtx, { matchSubject: true, matchDate: false, allowGlobal: true })) continue;
        const mrDate = normalizeExamDateOnly(mr.exam_date) || normalizeExamDateOnly(mr.submitted_at);
        if (examDay && mrDate !== examDay) continue;
        if (Number(mr.total_marks) > totalMarks) totalMarks = Number(mr.total_marks);
      }
    } catch (e) {}


    // Insert response (allow all attempts) - store answers as JSON
    try {
      await db.query(
        `INSERT INTO responses (roll_number, name, department, section, year, semester, subject, score, total_marks, tab_switched, answers, exam_date) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [rollNumber, name, department, normalizedSection, year || '1', semester || '1', subject || '', score, totalMarks, tabSwitched ? 1 : 0, JSON.stringify(parsedAnswers), examDay || null]
      );
    } catch (insertErr) {
      // Legacy databases without responses.exam_date
      await db.query(
        `INSERT INTO responses (roll_number, name, department, section, year, semester, subject, score, total_marks, tab_switched, answers) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [rollNumber, name, department, normalizedSection, year || '1', semester || '1', subject || '', score, totalMarks, tabSwitched ? 1 : 0, JSON.stringify(parsedAnswers)]
      );
    }

    res.json({
      success: true,
      score,
      totalMarks,
      message: 'Exam submitted successfully'
    });
  } catch (error) {
    console.error('Submit exam error:', error);
    res.status(500).json({ message: 'Failed to submit exam', error: error.message });
  }
});

module.exports = router;
