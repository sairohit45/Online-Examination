require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const studentRoutes = require('./routes/student');
const adminRoutes = require('./routes/admin');
const itAdminRoutes = require('./routes/itadmin');
const studentAuthRoutes = require('./routes/studentAuth');
const { router: codingRouter, runCodeHandler } = require('./routes/coding');
const datasetRoutes = require('./routes/datasets');
const mlExecutionRoutes = require('./routes/mlExecution');
const healthRoutes = require('./routes/health');
const learningRoutes = require('./routes/learning');
const { router: learningCurriculumRoutes } = require('./routes/learningCurriculum');
const learningAdminRoutes = require('./routes/learningAdmin');
const assistantRoutes = require('./routes/assistant');
const contactRoutes = require('./routes/contact');
const log = require('./services/logger');
require('./services/containerCleanup'); // auto-starts cleanup daemon on boot

// Idempotent DB migration: add question_type / options / accepted_answers columns
try { require('./mysql/migrate_question_types').migrate(); } catch (e) { console.error('[boot] question_types migration skipped:', e.message); }
try { require('./mysql/migrate_code_submissions').migrate(); } catch (e) { console.error('[boot] code_submissions migration skipped:', e.message); }
try { require('./mysql/migrate_responses_exam_date').migrate(); } catch (e) { console.error('[boot] responses_exam_date migration skipped:', e.message); }
try {
  const { migrate: migrateLearningHub } = require('./mysql/migrate_learning_hub');
  const { ensureInitialLearningSeed } = require('./services/learningImportService');
  migrateLearningHub().then((res) => {
    if (res && res.ok) ensureInitialLearningSeed();
  });
} catch (e) { console.error('[boot] learning_hub migration skipped:', e.message); }

const app = express();
app.disable('x-powered-by');
// Trust first reverse-proxy hop (Nginx / cloud proxy) so rate limiters key by client IP
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
const rateLimit = require('express-rate-limit');

const envInt = (name, fallback) => {
  const parsed = parseInt(process.env[name] || '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

// Rate limiting sized for 300-400 concurrent students on college LAN / shared IPs
const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: envInt('RATE_LIMIT_LOGIN_MAX', 500),
  message: { error: 'Too many login attempts, please try again in a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envInt('RATE_LIMIT_OTP_MAX', 60),
  message: { error: 'Too many verification requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const playgroundLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: envInt('RATE_LIMIT_PLAYGROUND_MAX', 200),
  message: { error: 'Code execution rate limit exceeded. Please wait before running again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const submissionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: envInt('RATE_LIMIT_SUBMISSION_MAX', 500),
  message: { error: 'Submission rate limit exceeded. Please wait a moment.' },
});

// ML execution rate limit (IP-level; per-student is handled inside executionQueue)
const mlExecLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: envInt('RATE_LIMIT_ML_EXEC_MAX', 200),
  message: { error: 'ML execution rate limit exceeded. Please wait before running again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const assistantLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: envInt('RATE_LIMIT_ASSISTANT_MAX', 200),
  message: { error: true, message: 'Too many AI Assistant messages. Please wait a minute before sending more.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envInt('RATE_LIMIT_CONTACT_MAX', 60),
  message: { error: true, message: 'Too many contact enquiries submitted. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

const ALLOWED_ORIGINS = new Set(
  [
    // Primary production frontend (custom domain + Vercel deployment)
    'https://gnitsquizexams.in',
    'https://www.gnitsquizexams.in',
    'https://gnitsquizexams.vercel.app',
    // Active deployment aliases retained explicitly (remove once decommissioned)
    'https://gnitsexam-sai-rohiths-projects-8e0f4003.vercel.app',
    'https://online-examination.sairohit4531.workers.dev',
    'https://csmcsdexam.vercel.app',
    ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : []),
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ]
    .map(normalizeOrigin)
    .filter(Boolean)
);

const isDevOrLanOrigin = (origin) => {
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol !== 'http:' && protocol !== 'https:') return false;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') {
      return true;
    }
    // RFC1918 private LAN IPv4 ranges for college intranet and local testing
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    return false;
  } catch {
    return false;
  }
};

const isOriginAllowed = (origin) => {
  // Allow requests with no origin (server-to-server, curl, health checks)
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  return ALLOWED_ORIGINS.has(normalized) || isDevOrLanOrigin(normalized);
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    const err = new Error(`CORS: origin not allowed — ${origin}`);
    err.statusCode = 403;
    return callback(err);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  optionsSuccessStatus: 200,
};

// Apply CORS to all routes
app.use(cors(corsOptions));

// Explicitly handle OPTIONS preflight requests for all endpoints
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});

// Request logging
app.use((req, res, next) => {
  if (req.path.startsWith('/api/ml-exec')) {
    log.info(`${req.method} ${req.path}`, { ip: req.ip, studentId: req.body?.studentId });
  }
  next();
});

// 🔥 ROOT CHECK
app.get("/", (req, res) => {
  res.send("Online Examination Backend is running 🚀");
});

// 🔥 DEBUG ROUTE (IMPORTANT)
app.get('/api/test', (req, res) => {
  res.json({ message: "API is working ✅" });
});

// Routes
console.log("📦 Loading Routes...");

// Apply route rate limiters BEFORE attaching route handlers
app.use('/api/student-auth/login', loginLimiter);
app.use('/api/admin/login', loginLimiter);
app.use('/api/it-admin/login', loginLimiter);
app.use('/api/student-auth/forgot-password', otpLimiter);
app.use('/api/student-auth/reset-password', otpLimiter);
app.use('/api/submit-exam', submissionLimiter);
app.use('/api/coding/run-code', submissionLimiter);
app.use('/api/coding/execute', playgroundLimiter);
app.use('/api/learning/manage/faculty/login', loginLimiter);
app.use('/api/learning/coding/run-custom', playgroundLimiter);
app.use('/api/learning/coding/:problemId/evaluate', playgroundLimiter);
app.use('/api/ml-exec/run', mlExecLimiter);

// Primary endpoint for code execution (isolated Judge0 sandbox + rate limit)
app.post('/api/execute', playgroundLimiter, runCodeHandler);

// Disable old /api/coding/run-code to force use of /api/execute
app.post('/api/coding/run-code', (req, res) => {
  res.status(410).json({ error: 'Deprecated endpoint, use /api/execute' });
});

const path = require('path');
app.use('/api', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/it-admin', itAdminRoutes);
app.use('/api/student-auth', studentAuthRoutes);
app.use('/api/coding', codingRouter);
app.use('/api/datasets', datasetRoutes);
app.use('/api/ml-exec', mlExecutionRoutes);
app.use('/api/learning/manage', learningAdminRoutes);
app.use('/api/learning', learningCurriculumRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/assistant', assistantLimiter, assistantRoutes);
app.use('/api/contact', contactLimiter, contactRoutes);
app.use('/api/health', healthRoutes);

// Static artifact serving for AI graphs and generated metrics
app.use('/executions', express.static(path.join(__dirname, 'executions')));

// Simple liveness probe (doesn't conflict with /api/health/* router)
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Global error handler — set CORS headers only for allowed origins
app.use((err, req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  const status = err.statusCode || 500;
  log.error('Unhandled error', { path: req.path, status, error: err.message });
  const isProd = process.env.NODE_ENV === 'production';
  const publicMessage = status < 500 || !isProd ? (err.message || 'Internal Server Error') : 'Internal Server Error';
  res.status(status).json({ error: true, message: publicMessage });
});

// Graceful shutdown: cleanup any lingering containers
process.on('SIGTERM', () => {
  log.info('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});
process.on('SIGINT', () => {
  log.info('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);

  // Database self-healing patch on startup
  try {
    const db = require('./config/db');
    console.log('🔄 Running database schema self-healing checks...');

    // 1. Ensure all 7 ML execution tables exist
    console.log('📦 Verifying / creating ML tables...');

    await db.query(`
      CREATE TABLE IF NOT EXISTS execution_results (
        id                 INT           NOT NULL AUTO_INCREMENT,
        student_id         INT           NOT NULL,
        question_id        INT           NULL,
        exam_id            VARCHAR(100)  NULL,
        language           VARCHAR(50)   NOT NULL DEFAULT 'python',
        domain             VARCHAR(100)  NULL,
        code               MEDIUMTEXT    NULL,
        stdout             MEDIUMTEXT    NULL,
        stderr             MEDIUMTEXT    NULL,
        compile_error      MEDIUMTEXT    NULL,
        status             VARCHAR(50)   NOT NULL DEFAULT 'Pending',
        has_graphs         TINYINT(1)    NOT NULL DEFAULT 0,
        has_images         TINYINT(1)    NOT NULL DEFAULT 0,
        has_metrics        TINYINT(1)    NOT NULL DEFAULT 0,
        ai_suspected       TINYINT(1)    NOT NULL DEFAULT 0,
        auto_grade_score   FLOAT         NULL,
        auto_grade_passed  TINYINT(1)    NULL,
        auto_grade_detail  TEXT          NULL,
        score              FLOAT         NOT NULL DEFAULT 0,
        execution_time_ms  INT           NULL,
        created_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_er_student   (student_id),
        INDEX idx_er_question  (question_id),
        INDEX idx_er_exam      (exam_id),
        INDEX idx_er_created   (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS graph_outputs (
        id           INT           NOT NULL AUTO_INCREMENT,
        execution_id INT           NOT NULL,
        student_id   INT           NOT NULL,
        question_id  INT           NULL,
        exam_id      VARCHAR(100)  NULL,
        graph_title  VARCHAR(255)  NULL,
        graph_type   VARCHAR(50)   NULL DEFAULT 'matplotlib',
        file_path    VARCHAR(500)  NULL,
        base64_data  LONGTEXT      NULL,
        created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_go_exec (execution_id),
        INDEX idx_go_student (student_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS image_outputs (
        id           INT           NOT NULL AUTO_INCREMENT,
        execution_id INT           NOT NULL,
        student_id   INT           NOT NULL,
        question_id  INT           NULL,
        exam_id      VARCHAR(100)  NULL,
        image_label  VARCHAR(255)  NULL,
        file_path    VARCHAR(500)  NULL,
        base64_data  LONGTEXT      NULL,
        mime_type    VARCHAR(50)   NULL DEFAULT 'image/png',
        created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_io_exec (execution_id),
        INDEX idx_io_student (student_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS student_metrics (
        id            INT           NOT NULL AUTO_INCREMENT,
        execution_id  INT           NOT NULL,
        student_id    INT           NOT NULL,
        question_id   INT           NULL,
        exam_id       VARCHAR(100)  NULL,
        metric_name   VARCHAR(100)  NOT NULL,
        metric_value  DOUBLE        NOT NULL DEFAULT 0,
        metric_unit   VARCHAR(50)   NULL,
        domain        VARCHAR(100)  NULL,
        created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_sm_exec    (execution_id),
        INDEX idx_sm_student (student_id),
        INDEX idx_sm_domain  (domain)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS runtime_logs (
        id           INT           NOT NULL AUTO_INCREMENT,
        execution_id INT           NOT NULL,
        log_level    VARCHAR(20)   NOT NULL DEFAULT 'INFO',
        message      TEXT          NULL,
        created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_rl_exec (execution_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS plagiarism_results (
        id             INT          NOT NULL AUTO_INCREMENT,
        exam_id        VARCHAR(100) NULL,
        question_id    INT          NULL,
        student_id_a   INT          NOT NULL,
        student_id_b   INT          NOT NULL,
        similarity_pct DOUBLE       NOT NULL DEFAULT 0,
        flagged        TINYINT(1)   NOT NULL DEFAULT 0,
        created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_pair (exam_id, question_id, student_id_a, student_id_b),
        INDEX idx_pr_exam (exam_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS question_datasets (
        id            INT           NOT NULL AUTO_INCREMENT,
        question_id   INT           NOT NULL,
        dataset_type  VARCHAR(50)   NOT NULL DEFAULT 'csv',
        dataset_name  VARCHAR(255)  NOT NULL,
        dataset_path  VARCHAR(500)  NOT NULL,
        dataset_size  BIGINT        NULL,
        uploaded_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_qd_question (question_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        setting_key   VARCHAR(255) NOT NULL,
        setting_value LONGTEXT NULL,
        PRIMARY KEY (setting_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Base tables verified / created successfully!');

    // 2. Check if 'score' column and other v2 columns exist in 'execution_results'
    const [cols] = await db.query('DESCRIBE execution_results').catch(() => [[]]);
    if (cols.length > 0) {
      const colNames = cols.map(c => c.Field);

      const missingPatches = [
        { name: 'score', query: 'ALTER TABLE execution_results ADD COLUMN score FLOAT NOT NULL DEFAULT 0' },
        { name: 'ai_suspected', query: 'ALTER TABLE execution_results ADD COLUMN ai_suspected TINYINT(1) NOT NULL DEFAULT 0' },
        { name: 'auto_grade_score', query: 'ALTER TABLE execution_results ADD COLUMN auto_grade_score FLOAT NULL' },
        { name: 'auto_grade_passed', query: 'ALTER TABLE execution_results ADD COLUMN auto_grade_passed TINYINT(1) NULL' },
        { name: 'auto_grade_detail', query: 'ALTER TABLE execution_results ADD COLUMN auto_grade_detail TEXT NULL' },
      ];

      for (const patch of missingPatches) {
        if (!colNames.includes(patch.name)) {
          console.log(`➕ Adding missing "${patch.name}" column to execution_results table...`);
          await db.query(patch.query);
          console.log(`✅ "${patch.name}" column added successfully!`);
        }
      }

      // 3. Ensure 'admin_username' and 'admin_password' exist in 'departments'
      const [deptCols] = await db.query('DESCRIBE departments').catch(() => [[]]);
      if (deptCols.length > 0) {
        const deptColNames = deptCols.map(c => c.Field);
        if (!deptColNames.includes('admin_username')) {
          console.log('➕ Adding missing "admin_username" column to departments table...');
          await db.query('ALTER TABLE departments ADD COLUMN admin_username VARCHAR(128) NULL');
        }
        if (!deptColNames.includes('admin_password')) {
          console.log('➕ Adding missing "admin_password" column to departments table...');
          await db.query('ALTER TABLE departments ADD COLUMN admin_password VARCHAR(255) NULL');
        }

        // Optional seed logins when explicitly provided via environment variables
        if (process.env.SEED_CSE_ADMIN_USER && process.env.SEED_CSE_ADMIN_PASS) {
          await db.query(
            `UPDATE departments
             SET admin_username = ?, admin_password = ?
             WHERE value = 'CSE(AI&ML)' AND (admin_username IS NULL OR admin_username = '')`,
            [process.env.SEED_CSE_ADMIN_USER, process.env.SEED_CSE_ADMIN_PASS]
          );
        }
        if (process.env.SEED_DS_ADMIN_USER && process.env.SEED_DS_ADMIN_PASS) {
          await db.query(
            `UPDATE departments
             SET admin_username = ?, admin_password = ?
             WHERE value = 'CSE(DataScience)' AND (admin_username IS NULL OR admin_username = '')`,
            [process.env.SEED_DS_ADMIN_USER, process.env.SEED_DS_ADMIN_PASS]
          );
        }
      }

      // 4. Ensure students, responses, questions, and exam_configs table columns year and semester are VARCHAR(50)
      const tablesToModify = ['students', 'responses', 'questions', 'exam_configs'];
      for (const tableName of tablesToModify) {
        const [cols] = await db.query(`DESCRIBE ${tableName}`).catch(() => [[]]);
        if (cols.length > 0) {
          const yearCol = cols.find(c => c.Field === 'year');
          const semCol = cols.find(c => c.Field === 'semester');

          if (yearCol && (!yearCol.Type.toLowerCase().startsWith('varchar') || parseInt(yearCol.Type.replace(/\D/g, ''), 10) < 50)) {
            console.log(`➕ Altering column "year" in ${tableName} table to VARCHAR(50)...`);
            await db.query(`ALTER TABLE ${tableName} MODIFY COLUMN year VARCHAR(50) NOT NULL`);
          }
          if (semCol && (!semCol.Type.toLowerCase().startsWith('varchar') || parseInt(semCol.Type.replace(/\D/g, ''), 10) < 50)) {
            console.log(`➕ Altering column "semester" in ${tableName} table to VARCHAR(50)...`);
            await db.query(`ALTER TABLE ${tableName} MODIFY COLUMN semester VARCHAR(50) NOT NULL`);
          }
        }
      }

      console.log('✅ Database schema self-healing checks complete.');
    } else {
      console.log('⚠️ Could not fetch execution_results columns.');
    }
  } catch (err) {
    console.error('❌ Database self-healing patch failed:', err.message);
  }
});