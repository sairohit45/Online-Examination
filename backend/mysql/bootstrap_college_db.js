/**
 * backend/mysql/bootstrap_college_db.js
 *
 * Idempotent MySQL 8.0 database bootstrapper for the college Ubuntu server.
 * Creates all core exam, IT-admin, coding, ML, and Learning Hub tables + seeds.
 *
 * Usage:
 *   cd backend && node mysql/bootstrap_college_db.js
 */
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

function splitSqlWithDelimiter(sqlText) {
  const statements = [];
  let delimiter = ';';
  let buffer = [];

  for (const rawLine of sqlText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (/^DELIMITER\s+(\S+)$/i.test(trimmed)) {
      const pending = buffer.join('\n').trim();
      if (pending) statements.push(pending);
      buffer = [];
      delimiter = trimmed.replace(/^DELIMITER\s+/i, '').trim();
      continue;
    }

    buffer.push(rawLine);
    const joined = buffer.join('\n');
    if (joined.trimEnd().endsWith(delimiter)) {
      const stmt = joined.trimEnd().slice(0, -delimiter.length).trim();
      if (stmt) statements.push(stmt);
      buffer = [];
    }
  }

  const tail = buffer.join('\n').trim();
  if (tail) statements.push(tail);
  return statements;
}

async function run() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = parseInt(process.env.DB_PORT || '3306', 10);
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME;

  if (!user || !database) {
    throw new Error('DB_USER and DB_NAME must be set in backend/.env before running bootstrap.');
  }

  console.log(`Connecting to MySQL ${user}@${host}:${port}/${database} (SSL=${process.env.DB_SSL === 'true'})...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    multipleStatements: true,
    ssl: process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: process.env.DB_SSL_STRICT === 'true' }
      : undefined,
  });

  try {
    const schemaPath = path.join(__dirname, 'college_server_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const statements = splitSqlWithDelimiter(schemaSql);

    for (const stmt of statements) {
      await conn.query(stmt);
    }
    console.log(`Executed ${statements.length} schema statements from college_server_schema.sql.`);
  } finally {
    await conn.end();
  }

  // Run JS-based idempotent migrations & Learning Hub seed using backend/config/db.js
  await require('./migrate_question_types').migrate();
  await require('./migrate_code_submissions').migrate();
  await require('./migrate_responses_exam_date').migrate();

  const { migrate: migrateLearningHub } = require('./migrate_learning_hub');
  const { ensureInitialLearningSeed } = require('../services/learningImportService');
  const lhResult = await migrateLearningHub();
  if (lhResult && lhResult.ok) {
    await ensureInitialLearningSeed();
  }

  const { ensureStudentFeedbackTable } = require('../utils/feedbackTable');
  const db = require('../config/db');
  await ensureStudentFeedbackTable(db);

  const [tables] = await db.query('SHOW TABLES');
  console.log(`Database bootstrap complete (${tables.length} tables/views present).`);
  await db.end();
}

run().catch((err) => {
  console.error('College DB bootstrap failed:', err.message);
  process.exit(1);
});
