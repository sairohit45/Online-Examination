const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Base route for health check
router.get('/', (req, res) => {
  res.json({ status: 'Student API is running', timestamp: new Date().toISOString() });
});

// Check duplicate attempt - STRICT: only one attempt per subject per day
router.get('/check-attempt', async (req, res) => {
  try {
    const { rollNumber, department, section, year, semester, subject } = req.query;

    if (!rollNumber || !department || !section) {
      return res.json({ isDuplicate: false, attemptCount: 0 });
    }

    const normDept = (department || '').toString().replace(/\s+/g, '').replace('(', '').replace(')', '');
    const normSection = (section || '').toString().replace('Section ', '');

    const [rows] = await db.query(
      `SELECT id FROM responses 
       WHERE roll_number = ? 
       AND REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
       AND section = ? 
       AND year = ?
       AND semester = ?
       AND subject = ?
       AND DATE(submitted_at) = CURDATE()`,
      [rollNumber, normDept, normSection, year || '1', semester || '1', subject || '']
    );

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

    let query = `SELECT * FROM exam_configs
       WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
       AND section = ?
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

    if (rows.length > 0) {
      res.json(rows[0]);
    } else {
      // Return default config if not found (exam not configured = not active)
      res.json({ is_active: false, time_limit: 15 });
    }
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
    // Check if shuffle is enabled for this exam config
    let configQuery = `SELECT shuffle_questions FROM exam_configs
       WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
       AND section = ?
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
    const shouldShuffle = configRows.length > 0 && configRows[0].shuffle_questions === 1;

    let questionsQuery = `SELECT id, department, section, year, semester, subject, question, option_a, option_b, option_c, option_d, image_url FROM questions
       WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
       AND section = ?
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

    const [rows] = await db.query(questionsQuery, questionParams);

    // Shuffle questions if enabled (Fisher-Yates algorithm)
    if (shouldShuffle && rows.length > 1) {
      for (let i = rows.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rows[i], rows[j]] = [rows[j], rows[i]];
      }
    }

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
});

// Get practice/exam questions directly by extracting their JSON usageType
// STRICT section-aware filtering at SQL level
router.get('/coding-questions', async (req, res) => {
  try {
    const { type, department, section, year, semester, subject, examDate } = req.query;

    const norm = (v) => String(v || '').replace(/\s+/g, '').replace(/\(/g, '').replace(/\)/g, '').toLowerCase();

    const params = [];
    let sql = `SELECT * FROM questions WHERE section IS NOT NULL AND section <> ''`;

    if (department) {
      sql += ` AND LOWER(REPLACE(REPLACE(REPLACE(department,' ',''),'(',''),')','')) = ?`;
      params.push(norm(department));
    }
    if (section)  { sql += ` AND LOWER(REPLACE(section,' ','')) = ?`;  params.push(norm(section)); }
    if (year)     { sql += ` AND LOWER(REPLACE(year,' ',''))    = ?`;  params.push(norm(year)); }
    if (semester) { sql += ` AND LOWER(REPLACE(semester,' ','')) = ?`; params.push(norm(semester)); }
    if (subject)  { sql += ` AND subject = ?`;                          params.push(subject); }
    if (examDate) { sql += ` AND DATE(exam_date) = ?`;                  params.push(examDate); }

    console.log('[coding-questions] filter:', { type, department, section, year, semester, subject, examDate });

    const [rows] = await db.query(sql, params);

    const filteredQs = rows.filter(q => {
      try {
        const parsed = JSON.parse(q.question);
        return !type || parsed.usageType === type;
      } catch (err) {
        return false;
      }
    });

    console.log(`[coding-questions] returned=${filteredQs.length} (raw=${rows.length}) section=${section || 'ANY'}`);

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
      c: 50 // gcc 9.2.0
    };

    const langId = languageMap[language.toLowerCase()] || 71;

    let passed = 0;
    let total = testCases.length;
    let detailedResults = [];
    let isExecutionHalted = false;

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const response = await fetch(
        "https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true",
        {
          method: 'POST',
          headers: {
            "Content-Type": "application/json",
            "X-RapidAPI-Key": process.env.JUDGE0_API_KEY || "87ac070c9dmsha6adab0e3719b04p1aa794jsn03cbeba309b6",
            "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com"
          },
          body: JSON.stringify({
            source_code: code,
            language_id: langId,
            stdin: tc.input || "",
            expected_output: tc.output || "",
            cpu_time_limit: 2,
            wall_time_limit: 5
          })
        }
      );

      const data = await response.json();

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

    // Block duplicate same-day attempts
    const dupDept = (department || '').toString().replace(/\s+/g, '').replace('(', '').replace(')', '');
    const dupSection = (section || '').toString().replace('Section ', '');
    const [dupRows] = await db.query(
      `SELECT id FROM responses 
       WHERE roll_number = ? 
       AND REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
       AND section = ? AND year = ? AND semester = ? AND subject = ?
       AND DATE(submitted_at) = CURDATE()`,
      [rollNumber, dupDept, dupSection, year || '1', semester || '1', subject || '']
    );
    if (dupRows.length > 0) {
      return res.status(409).json({ message: 'You have already submitted this exam today. Only one attempt per subject per day is allowed.' });
    }

    // Get correct answers (date-aware + normalized department match)
    const normalizedDept = (department || '')
      .toString()
      .replace(/\s+/g, '')
      .replace('(', '')
      .replace(')', '');

    let qQuery = `SELECT id, correct_option FROM questions 
      WHERE REPLACE(REPLACE(REPLACE(department, ' ', ''), '(', ''), ')', '') = ?
      AND section = ? AND year = ? AND semester = ? AND subject = ?`;
    const qParams = [normalizedDept, section, year || '1', semester || '1', subject || ''];

    if (examDate) {
      qQuery += ` AND DATE(exam_date) = ?`;
      qParams.push(examDate);
    }

    const [questions] = await db.query(qQuery, qParams);

    // Calculate score
    let score = 0;
    const totalMarks = questions.length;

    questions.forEach(q => {
      if (answers[q.id] && answers[q.id].toUpperCase() === q.correct_option.toUpperCase()) {
        score++;
      }
    });

    // Insert response (allow all attempts) - store answers as JSON
    await db.query(
      `INSERT INTO responses (roll_number, name, department, section, year, semester, subject, score, total_marks, tab_switched, answers) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [rollNumber, name, department, section, year || '1', semester || '1', subject || '', score, totalMarks, tabSwitched ? 1 : 0, JSON.stringify(answers || {})]
    );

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
