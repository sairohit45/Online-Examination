require('dotenv').config();
const express = require('express');
const cors = require('cors');
const studentRoutes     = require('./routes/student');
const adminRoutes       = require('./routes/admin');
const itAdminRoutes     = require('./routes/itadmin');
const studentAuthRoutes = require('./routes/studentAuth');
const { router: codingRouter, runCodeHandler } = require('./routes/coding');
const datasetRoutes     = require('./routes/datasets');
const mlExecutionRoutes = require('./routes/mlExecution');
const healthRoutes      = require('./routes/health');
const log               = require('./services/logger');
require('./services/containerCleanup'); // auto-starts cleanup daemon on boot

const app = express();
const PORT = process.env.PORT || 5000;
const rateLimit = require('express-rate-limit');

// Rate limiting for high-traffic student endpoints
const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 100,
  message: { error: 'Too many login attempts, please try again in a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const submissionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  message: { error: 'Submission rate limit exceeded. Please wait a moment.' },
});

// ML execution rate limit (IP-level; per-student is handled inside executionQueue)
const mlExecLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,  // 30 runs/min per IP
  message: { error: 'ML execution rate limit exceeded. Please wait before running again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
// Use a function-based origin so crashes/500s still get the header
const ALLOWED_ORIGINS = [
  'https://csmcsdexam.vercel.app',
  process.env.FRONTEND_URL,
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (server-to-server, curl, Postman)
    if (!origin) return callback(null, true);
    // Allow any localhost / LAN / vercel.app / onrender.com origin
    if (
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.includes('192.168.') ||
      origin.includes('172.') ||
      origin.endsWith('.vercel.app') ||
      origin.endsWith('.onrender.com') ||
      ALLOWED_ORIGINS.includes(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS: origin not allowed — ${origin}`));
  },
  credentials: true,
  optionsSuccessStatus: 200,
}));

// Force CORS headers on ALL responses (preflight + errors)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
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

// Primary endpoint for code execution
app.post('/api/execute', runCodeHandler);

// Disable old /api/coding/run-code to force use of /api/execute
app.post('/api/coding/run-code', (req, res) => {
  res.status(410).json({ error: 'Deprecated endpoint, use /api/execute' });
});

app.use('/api/student-auth/login', loginLimiter);
app.use('/api/submit-exam', submissionLimiter);
app.use('/api/coding/run-code', submissionLimiter);
app.use('/api/execute', submissionLimiter);
app.use('/api/ml-exec/run', mlExecLimiter);

const path = require('path');
app.use('/api', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/it-admin', itAdminRoutes);
app.use('/api/student-auth', studentAuthRoutes);
app.use('/api/coding', codingRouter);
app.use('/api/datasets', datasetRoutes);
app.use('/api/ml-exec', mlExecutionRoutes);
app.use('/api/health', healthRoutes);

// Static artifact serving for AI graphs and generated metrics
app.use('/executions', express.static(path.join(__dirname, 'executions')));

// Simple liveness probe (doesn't conflict with /api/health/* router)
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Global error handler — always set CORS headers even on crashes
app.use((err, req, res, next) => {
  const origin = req.headers.origin;
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  log.error('Unhandled error', { path: req.path, error: err.message });
  res.status(500).json({ error: true, message: err.message || 'Internal Server Error' });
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

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});