// Updated: 2026-07-30 - Exam Scoring & Isolated Student Responses
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isMasterRoll } = require('../utils/masterStudent');
const { scoreQuestionSet } = require('../utils/quizScoring');
const { submitJudge0 } = require('../utils/judge0Client');
const {
  normalizeDepartment,
  normalizeYear,
  normalizeSemester,
  normalizeSection,
  isGlobalSection,
} = require('../utils/studentContextFilters');
const { getOrLoad } = require('../utils/examReadCache');

// Normalize any incoming exam date ("2026-08-13", ISO datetime, Date) to YYYY-MM-DD
const normDate = (d) => {
  if (!d) return null;
  if (d instanceof Date) {
    if (isNaN(d.getTime())) return null;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  const s = d.toString().trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? null : dt.toISOString().slice(0, 10);
};


function isCodingPayloadRow(q) {
  if (!q || typeof q.question !== 'string') return false;
  const trimmed = q.question.trim();
  if (!trimmed.startsWith('{')) return false;
  try {
    const parsed = JSON.parse(trimmed);
    return Boolean(parsed && (parsed.usageType === 'exam' || parsed.usageType === 'practice'));
  } catch {
    return false;
  }
}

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

    const normDept = (department || '').toString().replace(/\s+/g, '').replace('(', '').replace(')', '');
    const normSection = (section || '').toString().replace('Section ', '');

    let sql = `SELECT id FROM responses 
       WHERE roll_number = ? 
       AND REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
       AND (section = ? OR section = 'ALL')
       AND year = ?
       AND semester = ?
       AND subject = ?`;
    const params = [rollNumber, normDept, normSection, year || '1', semester || '1', subject || ''];

    const examDay = normDate(examDate) || normDate(new Date());
    sql += ` AND (
      (exam_date IS NOT NULL AND DATE(exam_date) = ?)
      OR (DATE(submitted_at) = ?)
    )`;
    params.push(examDay, examDay);


    const [rows] = await db.query(sql, params);

    res.json({ isDuplicate: rows.length > 0, attemptCount: rows.length });
  } catch (error) {
    console.error('Check attempt error:', error);
    res.json({ isDuplicate: false, attemptCount: 0 });
  }
});

// Get exam config for students (to check if exam is active and get time limit)
router.get('/exam-config', async (req, res) => {
  try {
    let { department, section, year, semester, subject, examDate } = req.query;

    department = department?.replace(/\s+/g, '').replace('(', '').replace(')', '');
    section = section?.replace('Section ', '');

    const cacheKey = `exam-config:${department || ''}|${section || ''}|${year || '1'}|${semester || '1'}|${subject || ''}|${examDate || ''}`;
    const configPayload = await getOrLoad(cacheKey, async () => {
      let query = `SELECT * FROM exam_configs
         WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
         AND (section = ? OR section = 'ALL')
         AND year = ?
         AND semester = ?
         AND subject = ?`;
      const params = [department, section, year || '1', semester || '1', subject || ''];

      // Add date filter if provided
      if (examDate) {
        query += ` AND DATE(exam_date) = ?`;
        params.push(examDate);
      }

      const [rows] = await db.query(query, params);
      return rows.length > 0 ? rows[0] : { is_active: false, time_limit: 15 };
    });

    res.json(configPayload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch exam config' });
  }
});

// Get questions for student (including image_url) - with shuffle support
router.get('/questions', async (req, res) => {
  let { department, section, year, semester, subject, examDate } = req.query;

  department = department?.replace(/\s+/g, '').replace('(', '').replace(')', '');
  section = section?.replace('Section ', '');

  try {
    const cacheKey = `questions:${department || ''}|${section || ''}|${year || '1'}|${semester || '1'}|${subject || ''}|${examDate || ''}`;
    const { shouldShuffle, rows } = await getOrLoad(cacheKey, async () => {
      // Check if shuffle is enabled for this exam config
      let configQuery = `SELECT shuffle_questions FROM exam_configs
         WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
         AND (section = ? OR section = 'ALL')
         AND year = ?
         AND semester = ?`;
      const configParams = [department, section, year || '1', semester || '1'];

      if (subject) {
        configQuery += ` AND subject = ?`;
        configParams.push(subject);
      }

      if (examDate) {
        configQuery += ` AND DATE(exam_date) = ?`;
        configParams.push(examDate);
      }

      const [configRows] = await db.query(configQuery, configParams);
      const shuffleEnabled = configRows.length > 0 && configRows[0].shuffle_questions === 1;

      let questionsQuery = `SELECT id, department, section, year, semester, subject, question,
         option_a, option_b, option_c, option_d, correct_option, image_url,
         question_type, options, correct_answer_index, accepted_answers
         FROM questions
         WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
         AND (section = ? OR section = 'ALL')
         AND year = ?
         AND semester = ?`;
      const questionParams = [department, section, year || '1', semester || '1'];

      if (subject) {
        questionsQuery += ` AND subject = ?`;
        questionParams.push(subject);
      }

      // Filter by exam date if provided
      if (examDate) {
        questionsQuery += ` AND DATE(exam_date) = ?`;
        questionParams.push(examDate);
      }

      const [rawRows] = await db.query(questionsQuery, questionParams);
      const hydrated = rawRows.filter((q) => !isCodingPayloadRow(q));

      // Hydrate: parse JSON, fill options[] from legacy option_a..d, drop correct_option for security
      for (const q of hydrated) {
        if (typeof q.options === 'string') { try { q.options = JSON.parse(q.options); } catch { q.options = null; } }
        if (typeof q.accepted_answers === 'string') { try { q.accepted_answers = JSON.parse(q.accepted_answers); } catch { q.accepted_answers = null; } }
        if ((!q.options || !q.options.length) && (q.option_a || q.option_b || q.option_c || q.option_d)) {
          q.options = [q.option_a, q.option_b, q.option_c, q.option_d].map(v => v == null ? '' : String(v));
        }
        if (!q.question_type) q.question_type = 'mcq';
        // Never leak the correct answer to students
        delete q.correct_option;
        delete q.correct_answer_index;
        delete q.accepted_answers;
      }

      return { shouldShuffle: shuffleEnabled, rows: hydrated };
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

    // Block duplicate attempts for THIS EXACT exam only (master student is exempt)
    if (!isMasterRoll(rollNumber)) {
      const dupDept = (department || '').toString().replace(/\s+/g, '').replace('(', '').replace(')', '');
      const dupSection = (section || '').toString().replace('Section ', '');
      let dupSql = `SELECT id FROM responses 
         WHERE roll_number = ? 
         AND REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
         AND (section = ? OR section = 'ALL') AND year = ? AND semester = ? AND subject = ?`;
      const dupParams = [rollNumber, dupDept, dupSection, year || '1', semester || '1', subject || ''];
      const dupDay = normDate(examDate) || normDate(new Date());
      dupSql += ` AND (
        (exam_date IS NOT NULL AND DATE(exam_date) = ?)
        OR (DATE(submitted_at) = ?)
      )`;
      dupParams.push(dupDay, dupDay);

      const [dupRows] = await db.query(dupSql, dupParams);
      if (dupRows.length > 0) {
        return res.status(409).json({ message: 'You have already submitted this exam. Only one attempt per exam is allowed.' });
      }
    }

    // Get correct answers (date-aware + normalized department/section match)
    const normalizedDept = (department || '')
      .toString()
      .replace(/\s+/g, '')
      .replace('(', '')
      .replace(')', '');
    const normalizedSection = (section || '').toString().replace('Section ', '');

    let qQuery = `SELECT id, correct_option, question_type, correct_answer_index, accepted_answers,
      options, option_a, option_b, option_c, option_d
      FROM questions
      WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
      AND (section = ? OR section = 'ALL') AND year = ? AND semester = ? AND subject = ?`;
    const qParams = [normalizedDept, normalizedSection, year || '1', semester || '1', subject || ''];

    const examDay = normDate(examDate) || normDate(new Date());
    if (examDay) {
      qQuery += ` AND exam_date IS NOT NULL AND DATE(exam_date) = ?`;
      qParams.push(examDay);
    }


    let [rawQuizQuestions] = await db.query(qQuery, qParams);
    let questions = rawQuizQuestions.filter((q) => !isCodingPayloadRow(q));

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
      let maxSql = `SELECT MAX(total_marks) as max_m FROM responses 
         WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
           AND (section = ? OR section = 'ALL')
           AND year = ? AND semester = ? AND subject = ?`;
      const maxParams = [normalizedDept, normalizedSection, year || '1', semester || '1', subject || ''];
      if (examDay) {
        maxSql += ` AND exam_date IS NOT NULL AND DATE(exam_date) = ?`;
        maxParams.push(examDay);
      } else {
        maxSql += ` AND DATE(submitted_at) = CURDATE()`;
      }

      const [maxRow] = await db.query(maxSql, maxParams);
      if (maxRow && maxRow[0] && maxRow[0].max_m > totalMarks) {
        totalMarks = maxRow[0].max_m;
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
