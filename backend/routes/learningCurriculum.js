/**
 * backend/routes/learningCurriculum.js
 * Curriculum (CSE/CSD/CSM, 4 Years, 8 Semesters), Study Materials, Assignments,
 * Subject Quizzes, Coding Submission History, Study Time Tracking, and Ollama AI Assistant.
 */
'use strict';

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const db = require('../config/db');
const { optionalStudentAuth, requireStudentAuth } = require('../middleware/learningAuth');
const { checkOllamaStatus, generateLearningAssistance } = require('../services/ollamaService');

const MATERIALS_UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads', 'learning_materials');
if (!fs.existsSync(MATERIALS_UPLOAD_DIR)) {
  fs.mkdirSync(MATERIALS_UPLOAD_DIR, { recursive: true });
}

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_AI_MAX || '150', 10),
  message: { error: true, message: 'Too many AI assistant requests. Please wait a moment.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== 1. DEPARTMENTS, YEARS, SEMESTERS & CURRICULUM SUBJECTS ====================

router.get('/curriculum/meta', async (_req, res) => {
  try {
    const [departments] = await db.query(
      `SELECT id, code, name, short_name AS shortName, description, display_order AS displayOrder
       FROM learning_departments
       WHERE is_active = 1
       ORDER BY display_order ASC, id ASC`
    );
    const [academicYears] = await db.query(
      `SELECT id, year_number AS yearNumber, roman_label AS romanLabel, title
       FROM learning_academic_years
       ORDER BY year_number ASC`
    );
    const [semesters] = await db.query(
      `SELECT s.id, s.academic_year_id AS academicYearId, y.year_number AS yearNumber, y.roman_label AS yearLabel,
              s.semester_number AS semesterNumber, s.sem_in_year AS semInYear,
              s.year_sem_code AS yearSemCode, s.label
       FROM learning_semesters s
       INNER JOIN learning_academic_years y ON y.id = s.academic_year_id
       ORDER BY s.semester_number ASC`
    );
    return res.json({ departments, academicYears, semesters });
  } catch (err) {
    console.error('[learningCurriculum/meta]', err);
    return res.status(500).json({ error: true, message: 'Failed to load curriculum metadata' });
  }
});

router.get('/curriculum/subjects', optionalStudentAuth, async (req, res) => {
  try {
    const deptCode = String(req.query.department || '').trim().toUpperCase();
    const yearNum = req.query.year ? parseInt(String(req.query.year), 10) : null;
    const semNum = req.query.semester ? parseInt(String(req.query.semester), 10) : null;
    const semCode = String(req.query.yearSem || '').trim().toUpperCase();
    const q = String(req.query.q || '').trim();
    const electiveFilter = String(req.query.elective || 'all').trim().toLowerCase();
    const kind = String(req.query.kind || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || '60'), 10) || 60));
    const offset = (page - 1) * limit;

    const where = [`o.is_active = 1`, `s.is_public = 1`, `s.publish_status = 'published'`];
    const params = [];

    if (deptCode && deptCode !== 'ALL') {
      where.push(`d.code = ?`);
      params.push(deptCode);
    }
    if (yearNum) {
      where.push(`y.year_number = ?`);
      params.push(yearNum);
    }
    if (semNum) {
      where.push(`sem.semester_number = ?`);
      params.push(semNum);
    }
    if (semCode) {
      where.push(`sem.year_sem_code = ?`);
      params.push(semCode);
    }
    if (electiveFilter === 'core') {
      where.push(`o.is_elective = 0`);
    } else if (electiveFilter === 'elective') {
      where.push(`o.is_elective = 1`);
    }
    if (kind) {
      where.push(`s.subject_kind = ?`);
      params.push(kind);
    }
    if (q) {
      const like = `%${q.toLowerCase()}%`;
      where.push(`(LOWER(s.title) LIKE ? OR LOWER(s.short_title) LIKE ? OR LOWER(o.subject_code) LIKE ? OR LOWER(COALESCE(s.introduction,'')) LIKE ?)`);
      params.push(like, like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[cntRow]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM learning_subject_offerings o
       INNER JOIN learning_departments d ON d.id = o.department_id
       INNER JOIN learning_semesters sem ON sem.id = o.semester_id
       INNER JOIN learning_academic_years y ON y.id = sem.academic_year_id
       INNER JOIN learning_subjects s ON s.id = o.subject_id
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await db.query(
      `SELECT o.id AS offeringId,
              o.subject_code AS courseCode,
              o.course_group AS courseGroup,
              o.is_elective AS isElective,
              o.elective_bucket AS electiveBucket,
              o.credits,
              d.code AS departmentCode,
              d.name AS departmentName,
              y.year_number AS yearNumber,
              y.roman_label AS yearLabel,
              sem.semester_number AS semesterNumber,
              sem.year_sem_code AS semesterCode,
              sem.label AS semesterLabel,
              s.id, s.slug, s.title, s.short_title, s.browse_category, s.subject_kind,
              s.introduction, s.is_popular,
              (SELECT COUNT(*) FROM learning_units u WHERE u.subject_id = s.id AND u.publish_status = 'published') AS unit_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.publish_status = 'published') AS topic_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS enriched_count,
              (SELECT COUNT(*) FROM learning_materials m WHERE m.subject_id = s.id AND m.is_published = 1) AS materials_count,
              (SELECT COUNT(*) FROM learning_practice_questions pq WHERE pq.subject_id = s.id AND pq.publish_status = 'published') AS question_count,
              (SELECT COUNT(*) FROM learning_coding_problems cp WHERE cp.subject_id = s.id AND cp.publish_status = 'published') AS coding_count
       FROM learning_subject_offerings o
       INNER JOIN learning_departments d ON d.id = o.department_id
       INNER JOIN learning_semesters sem ON sem.id = o.semester_id
       INNER JOIN learning_academic_years y ON y.id = sem.academic_year_id
       INNER JOIN learning_subjects s ON s.id = o.subject_id
       WHERE ${whereSql}
       ORDER BY sem.semester_number ASC, o.is_elective ASC, s.display_order ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    let progressBySubject = new Map();
    if (req.student?.rollNumber && rows.length > 0) {
      const [pRows] = await db.query(
        `SELECT subject_id,
                SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) AS read_count,
                SUM(CASE WHEN is_mastered = 1 THEN 1 ELSE 0 END) AS mastered_count
         FROM learning_student_progress
         WHERE student_roll = ?
         GROUP BY subject_id`,
        [req.student.rollNumber]
      );
      progressBySubject = new Map(pRows.map((p) => [p.subject_id, p]));
    }

    const items = rows.map((r) => {
      const p = progressBySubject.get(r.id);
      const readCount = Number(p?.read_count || 0);
      const topicCount = Math.max(0, Number(r.topic_count || 0));
      return {
        ...r,
        isElective: Boolean(r.isElective),
        studentReadCount: readCount,
        studentMasteredCount: Number(p?.mastered_count || 0),
        progressPct: topicCount > 0 ? Math.min(100, Math.round((readCount / topicCount) * 100)) : 0,
      };
    });

    return res.json({
      items,
      total: Number(cntRow?.total || 0),
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(Number(cntRow?.total || 0) / limit)),
    });
  } catch (err) {
    console.error('[learningCurriculum/subjects]', err);
    return res.status(500).json({ error: true, message: 'Failed to load curriculum subjects' });
  }
});

// ==================== 2. SUBJECT VIEW TRACKING & STUDY TIME SESSIONS ====================

router.post('/subjects/:slug/view', optionalStudentAuth, async (req, res) => {
  try {
    if (!req.student?.rollNumber) return res.json({ ok: true, tracked: false });
    const [sRows] = await db.query('SELECT id FROM learning_subjects WHERE slug = ? LIMIT 1', [req.params.slug]);
    if (!sRows.length) return res.status(404).json({ error: true, message: 'Subject not found' });

    await db.query(
      `INSERT INTO learning_subject_views (student_roll, subject_id, view_count)
       VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE view_count = view_count + 1, last_viewed_at = CURRENT_TIMESTAMP`,
      [req.student.rollNumber, sRows[0].id]
    );
    return res.json({ ok: true, tracked: true });
  } catch (err) {
    console.error('[learningCurriculum/subject-view]', err);
    return res.status(500).json({ error: true, message: 'Failed to record subject view' });
  }
});

router.post('/progress/session', requireStudentAuth, async (req, res) => {
  try {
    const roll = req.student.rollNumber;
    const subjectId = parseInt(req.body?.subjectId, 10);
    const topicId = req.body?.topicId ? parseInt(req.body.topicId, 10) : null;
    const seconds = Math.min(300, Math.max(5, parseInt(req.body?.seconds, 10) || 15));

    if (!subjectId) return res.status(400).json({ error: true, message: 'subjectId is required' });

    const today = new Date().toISOString().slice(0, 10);
    await db.query(
      `INSERT INTO learning_study_sessions (student_roll, subject_id, topic_id, study_date, seconds_spent, visits_count)
       VALUES (?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE seconds_spent = seconds_spent + ?, visits_count = visits_count + 1`,
      [roll, subjectId, topicId, today, seconds, seconds]
    );

    if (topicId) {
      await db.query(
        `INSERT INTO learning_student_progress (student_roll, student_id, subject_id, topic_id, time_spent_sec)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE time_spent_sec = time_spent_sec + ?`,
        [roll, req.student.id || null, subjectId, topicId, seconds, seconds]
      );
    }

    return res.json({ ok: true, addedSeconds: seconds });
  } catch (err) {
    console.error('[learningCurriculum/progress/session]', err);
    return res.status(500).json({ error: true, message: 'Failed to record study session' });
  }
});

// ==================== 3. STUDY MATERIALS (PDF, PPT, NOTES, VIDEOS, PREVIOUS PAPERS) ====================

router.get('/materials', async (req, res) => {
  try {
    const subjectSlug = String(req.query.subject || '').trim();
    const topicSlug = String(req.query.topic || '').trim();
    const matType = String(req.query.type || '').trim();
    const deptCode = String(req.query.department || '').trim().toUpperCase();
    const semNum = req.query.semester ? parseInt(String(req.query.semester), 10) : null;
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '40'), 10) || 40));

    const where = [`m.is_published = 1`];
    const params = [];

    if (subjectSlug) {
      where.push(`s.slug = ?`);
      params.push(subjectSlug);
    }
    if (topicSlug) {
      where.push(`t.slug = ?`);
      params.push(topicSlug);
    }
    if (matType && matType !== 'all') {
      where.push(`m.material_type = ?`);
      params.push(matType);
    }
    if (deptCode && deptCode !== 'ALL') {
      where.push(`(d.code = ? OR EXISTS (SELECT 1 FROM learning_subject_offerings o INNER JOIN learning_departments od ON od.id = o.department_id WHERE o.subject_id = m.subject_id AND od.code = ?))`);
      params.push(deptCode, deptCode);
    }
    if (semNum) {
      where.push(`(sem.semester_number = ? OR EXISTS (SELECT 1 FROM learning_subject_offerings o INNER JOIN learning_semesters osem ON osem.id = o.semester_id WHERE o.subject_id = m.subject_id AND osem.semester_number = ?))`);
      params.push(semNum, semNum);
    }

    const [materials] = await db.query(
      `SELECT m.id, m.material_type AS materialType, m.title, m.description, m.file_name AS fileName,
              m.external_url AS externalUrl, m.mime_type AS mimeType, m.file_size AS fileSize,
              m.exam_year AS examYear, m.download_count AS downloadCount, m.uploaded_by AS uploadedBy,
              m.created_at AS createdAt,
              s.slug AS subjectSlug, s.title AS subjectTitle,
              u.unit_number AS unitNumber, u.title AS unitTitle,
              t.slug AS topicSlug, t.title AS topicTitle,
              d.code AS departmentCode, sem.year_sem_code AS semesterCode
       FROM learning_materials m
       INNER JOIN learning_subjects s ON s.id = m.subject_id
       LEFT JOIN learning_units u ON u.id = m.unit_id
       LEFT JOIN learning_topics t ON t.id = m.topic_id
       LEFT JOIN learning_departments d ON d.id = m.department_id
       LEFT JOIN learning_semesters sem ON sem.id = m.semester_id
       WHERE ${where.join(' AND ')}
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT ?`,
      [...params, limit]
    );

    const formatted = materials.map((m) => ({
      ...m,
      downloadUrl: m.externalUrl || `/api/learning/materials/${m.id}/download`,
    }));

    return res.json({ materials: formatted });
  } catch (err) {
    console.error('[learningCurriculum/materials]', err);
    return res.status(500).json({ error: true, message: 'Failed to load study materials' });
  }
});

router.get('/materials/:id/download', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ error: true, message: 'Invalid material ID' });

    const [rows] = await db.query(
      'SELECT id, title, file_name, stored_path, external_url, mime_type, is_published FROM learning_materials WHERE id = ? LIMIT 1',
      [id]
    );
    if (!rows.length || !rows[0].is_published) {
      return res.status(404).json({ error: true, message: 'Study material not found' });
    }
    const mat = rows[0];
    await db.query('UPDATE learning_materials SET download_count = download_count + 1 WHERE id = ?', [id]).catch(() => {});

    if (mat.external_url) {
      return res.redirect(mat.external_url);
    }

    if (!mat.stored_path) {
      return res.status(404).json({ error: true, message: 'No file attached to this material' });
    }

    const safePath = path.resolve(MATERIALS_UPLOAD_DIR, path.basename(mat.stored_path));
    if (!safePath.startsWith(MATERIALS_UPLOAD_DIR) || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: true, message: 'Material file is not available on disk' });
    }

    if (mat.mime_type) res.setHeader('Content-Type', mat.mime_type);
    return res.download(safePath, mat.file_name || path.basename(safePath));
  } catch (err) {
    console.error('[learningCurriculum/materials/download]', err);
    return res.status(500).json({ error: true, message: 'Failed to download material' });
  }
});

// ==================== 4. ASSIGNMENTS ====================

router.get('/assignments', optionalStudentAuth, async (req, res) => {
  try {
    const subjectSlug = String(req.query.subject || '').trim();
    const topicSlug = String(req.query.topic || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();

    const where = [`a.publish_status = 'published'`];
    const params = [];
    if (subjectSlug) { where.push(`s.slug = ?`); params.push(subjectSlug); }
    if (topicSlug) { where.push(`t.slug = ?`); params.push(topicSlug); }
    if (difficulty) { where.push(`a.difficulty = ?`); params.push(difficulty); }

    const [rows] = await db.query(
      `SELECT a.id, a.title, a.description, a.difficulty, a.max_marks AS maxMarks,
              a.due_label AS dueLabel, a.starter_notes AS starterNotes, a.created_at AS createdAt,
              s.slug AS subjectSlug, s.title AS subjectTitle,
              t.slug AS topicSlug, t.title AS topicTitle
       FROM learning_assignments a
       INNER JOIN learning_subjects s ON s.id = a.subject_id
       LEFT JOIN learning_topics t ON t.id = a.topic_id
       WHERE ${where.join(' AND ')}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 100`,
      params
    );

    let subByAssign = new Map();
    if (req.student?.rollNumber && rows.length > 0) {
      const [subs] = await db.query(
        'SELECT assignment_id, status, score, feedback, submission_text, submission_url, submitted_at FROM learning_assignment_submissions WHERE student_roll = ?',
        [req.student.rollNumber]
      );
      subByAssign = new Map(subs.map((s) => [s.assignment_id, s]));
    }

    return res.json({
      assignments: rows.map((r) => ({
        ...r,
        mySubmission: subByAssign.get(r.id) || null,
      })),
    });
  } catch (err) {
    console.error('[learningCurriculum/assignments]', err);
    return res.status(500).json({ error: true, message: 'Failed to load assignments' });
  }
});

router.post('/assignments/:id/submit', requireStudentAuth, async (req, res) => {
  try {
    const assignmentId = parseInt(req.params.id, 10);
    const { submissionText, submissionUrl } = req.body || {};
    if (!assignmentId || (!String(submissionText || '').trim() && !String(submissionUrl || '').trim())) {
      return res.status(400).json({ error: true, message: 'Provide submission answer text or link' });
    }

    const [aRows] = await db.query('SELECT id FROM learning_assignments WHERE id = ? LIMIT 1', [assignmentId]);
    if (!aRows.length) return res.status(404).json({ error: true, message: 'Assignment not found' });

    await db.query(
      `INSERT INTO learning_assignment_submissions (assignment_id, student_roll, student_id, submission_text, submission_url, status)
       VALUES (?, ?, ?, ?, ?, 'submitted')
       ON DUPLICATE KEY UPDATE
         submission_text = VALUES(submission_text),
         submission_url = VALUES(submission_url),
         status = 'submitted',
         submitted_at = CURRENT_TIMESTAMP`,
      [
        assignmentId,
        req.student.rollNumber,
        req.student.id || null,
        submissionText ? String(submissionText).slice(0, 12000) : null,
        submissionUrl ? String(submissionUrl).slice(0, 500) : null,
      ]
    );

    return res.json({ success: true, status: 'submitted' });
  } catch (err) {
    console.error('[learningCurriculum/assignments/submit]', err);
    return res.status(500).json({ error: true, message: 'Failed to submit assignment' });
  }
});

// ==================== 5. SUBJECT-WISE QUIZZES & CODING SUBMISSION HISTORY ====================

router.get('/quizzes/subject/:subjectSlug', async (req, res) => {
  try {
    const limit = Math.min(30, Math.max(5, parseInt(String(req.query.limit || '15'), 10) || 15));
    const difficulty = String(req.query.difficulty || '').trim();

    const [sRows] = await db.query(
      `SELECT id, slug, title FROM learning_subjects WHERE slug = ? AND is_public = 1 LIMIT 1`,
      [req.params.subjectSlug]
    );
    if (!sRows.length) return res.status(404).json({ error: true, message: 'Subject not found' });
    const subject = sRows[0];

    const where = [`q.subject_id = ?`, `q.question_type = 'mcq'`, `q.publish_status = 'published'`];
    const params = [subject.id];
    if (difficulty) {
      where.push(`q.difficulty = ?`);
      params.push(difficulty);
    }

    const [questions] = await db.query(
      `SELECT q.id, q.topic_id AS topicId, q.difficulty, q.marks, q.question_text AS questionText,
              t.title AS topicTitle, t.slug AS topicSlug
       FROM learning_practice_questions q
       INNER JOIN learning_topics t ON t.id = q.topic_id
       WHERE ${where.join(' AND ')}
       ORDER BY RAND()
       LIMIT ?`,
      [...params, limit]
    );

    const qIds = questions.map((q) => q.id);
    const optsMap = new Map();
    if (qIds.length > 0) {
      const [opts] = await db.query(
        'SELECT question_id, option_index, option_text FROM learning_question_options WHERE question_id IN (?) ORDER BY option_index ASC',
        [qIds]
      );
      opts.forEach((o) => {
        if (!optsMap.has(o.question_id)) optsMap.set(o.question_id, []);
        optsMap.get(o.question_id).push({ optionIndex: o.option_index, optionText: o.option_text });
      });
    }

    return res.json({
      subject,
      questions: questions.map((q) => ({ ...q, options: optsMap.get(q.id) || [] })),
    });
  } catch (err) {
    console.error('[learningCurriculum/quizzes/subject]', err);
    return res.status(500).json({ error: true, message: 'Failed to generate subject quiz' });
  }
});

router.post('/quizzes/submit', optionalStudentAuth, async (req, res) => {
  try {
    const { subjectSlug, responses = [], timeTakenSec = 0 } = req.body || {};
    if (!subjectSlug || !Array.isArray(responses) || responses.length === 0) {
      return res.status(400).json({ error: true, message: 'subjectSlug and responses are required' });
    }

    const [sRows] = await db.query('SELECT id, title FROM learning_subjects WHERE slug = ? LIMIT 1', [subjectSlug]);
    if (!sRows.length) return res.status(404).json({ error: true, message: 'Subject not found' });
    const subject = sRows[0];

    const qIds = responses.map((r) => parseInt(r.questionId, 10)).filter(Boolean);
    if (!qIds.length) return res.status(400).json({ error: true, message: 'Valid questionIds required' });

    const [opts] = await db.query(
      `SELECT o.question_id, o.option_index, o.is_correct, pq.explanation, pq.topic_id
       FROM learning_question_options o
       INNER JOIN learning_practice_questions pq ON pq.id = o.question_id
       WHERE o.question_id IN (?)`,
      [qIds]
    );

    const ansMap = new Map();
    opts.forEach((o) => {
      if (!ansMap.has(o.question_id)) {
        ansMap.set(o.question_id, { correctIdx: -1, explanation: o.explanation || '', topicId: o.topic_id });
      }
      if (o.is_correct) ansMap.get(o.question_id).correctIdx = o.option_index;
    });

    let correct = 0;
    const breakdown = responses.map((resp) => {
      const info = ansMap.get(Number(resp.questionId)) || { correctIdx: -1, explanation: '', topicId: null };
      const isCorrect = Number(resp.selectedOptionIndex) === info.correctIdx;
      if (isCorrect) correct += 1;
      return {
        questionId: Number(resp.questionId),
        selectedOptionIndex: Number(resp.selectedOptionIndex),
        correctOptionIndex: info.correctIdx,
        isCorrect,
        explanation: info.explanation,
      };
    });

    const total = responses.length;
    const scorePct = Math.round((correct / total) * 100);

    if (req.student?.rollNumber) {
      await db.query(
        `INSERT INTO learning_quiz_attempts
          (student_roll, student_id, subject_id, quiz_mode, total_questions, correct_count, score_pct, time_taken_sec, answers_json)
         VALUES (?, ?, ?, 'subject', ?, ?, ?, ?, ?)`,
        [
          req.student.rollNumber,
          req.student.id || null,
          subject.id,
          total,
          correct,
          scorePct,
          Number(timeTakenSec) || 0,
          JSON.stringify(breakdown),
        ]
      );
    }

    return res.json({
      subjectTitle: subject.title,
      correct,
      total,
      scorePct,
      breakdown,
    });
  } catch (err) {
    console.error('[learningCurriculum/quizzes/submit]', err);
    return res.status(500).json({ error: true, message: 'Failed to grade quiz' });
  }
});

router.get('/coding/:problemId/history', requireStudentAuth, async (req, res) => {
  try {
    const roll = req.student.rollNumber;
    const problemParam = req.params.problemId;

    if (problemParam === 'all') {
      const [rows] = await db.query(
        `SELECT cs.id, cs.coding_problem_id AS codingProblemId, cs.language, cs.verdict,
                cs.passed_cases AS passedCases, cs.total_cases AS totalCases, cs.score_pct AS scorePct,
                cs.is_submit AS isSubmit, cs.created_at AS createdAt,
                cp.slug AS problemSlug, cp.title AS problemTitle
         FROM learning_coding_submissions cs
         INNER JOIN learning_coding_problems cp ON cp.id = cs.coding_problem_id
         WHERE cs.student_roll = ?
         ORDER BY cs.created_at DESC
         LIMIT 50`,
        [roll]
      );
      return res.json({ submissions: rows });
    }

    const problemId = parseInt(problemParam, 10);
    if (!problemId) return res.status(400).json({ error: true, message: 'Invalid problem ID' });

    const [rows] = await db.query(
      `SELECT id, language, source_code AS sourceCode, verdict, passed_cases AS passedCases,
              total_cases AS totalCases, score_pct AS scorePct, is_submit AS isSubmit, created_at AS createdAt
       FROM learning_coding_submissions
       WHERE student_roll = ? AND coding_problem_id = ?
       ORDER BY created_at DESC
       LIMIT 25`,
      [roll, problemId]
    );
    return res.json({ submissions: rows });
  } catch (err) {
    console.error('[learningCurriculum/coding/history]', err);
    return res.status(500).json({ error: true, message: 'Failed to load submission history' });
  }
});

// ==================== 6. OLLAMA AI LEARNING ASSISTANT ====================

router.get('/ai/status', async (_req, res) => {
  const status = await checkOllamaStatus();
  return res.json(status);
});

router.post('/ai/assist', aiLimiter, optionalStudentAuth, async (req, res) => {
  try {
    const {
      action = 'simple_english',
      department = 'CSE',
      subjectSlug,
      topicSlug,
      unitTitle,
      codeSnippet,
      compareWith,
      customPrompt,
    } = req.body || {};

    let subjectName = req.body?.subjectTitle || 'Computer Science';
    let topicTitle = req.body?.topicTitle || '';
    let resolvedUnit = unitTitle || '';
    let syllabusContext = '';

    if (topicSlug) {
      const [tRows] = await db.query(
        `SELECT t.id, t.title, s.title AS subject_title, u.unit_number, u.title AS unit_title, u.summary AS unit_summary
         FROM learning_topics t
         INNER JOIN learning_subjects s ON s.id = t.subject_id
         INNER JOIN learning_units u ON u.id = t.unit_id
         WHERE t.slug = ? LIMIT 1`,
        [topicSlug]
      );
      if (tRows.length) {
        const t = tRows[0];
        subjectName = t.subject_title;
        topicTitle = t.title;
        resolvedUnit = `Unit ${t.unit_number}: ${t.unit_title}`;
        const [cRows] = await db.query(
          'SELECT introduction, detailed_explanation, summary FROM learning_content WHERE topic_id = ? ORDER BY version DESC LIMIT 1',
          [t.id]
        );
        const [subs] = await db.query('SELECT title FROM learning_subtopics WHERE topic_id = ? ORDER BY display_order ASC', [t.id]);
        const subList = subs.map((s) => s.title).join(', ');
        syllabusContext = [
          t.unit_summary ? `Unit Summary: ${t.unit_summary}` : '',
          subList ? `Subtopics: ${subList}` : '',
          cRows[0]?.introduction ? `Introduction: ${cRows[0].introduction}` : '',
          cRows[0]?.detailed_explanation ? `Key Notes: ${String(cRows[0].detailed_explanation).slice(0, 1200)}` : '',
        ]
          .filter(Boolean)
          .join('\n');
      }
    } else if (subjectSlug) {
      const [sRows] = await db.query('SELECT title, introduction FROM learning_subjects WHERE slug = ? LIMIT 1', [subjectSlug]);
      if (sRows.length) {
        subjectName = sRows[0].title;
        syllabusContext = sRows[0].introduction || '';
      }
    }

    const result = await generateLearningAssistance({
      action,
      department,
      subject: subjectName,
      unit: resolvedUnit,
      topic: topicTitle,
      syllabusContext,
      codeSnippet,
      compareWith,
      customPrompt,
    });

    if (result.error) {
      return res.status(result.statusCode || 503).json({
        available: false,
        error: true,
        message: result.message,
      });
    }

    return res.json(result);
  } catch (err) {
    console.error('[learningCurriculum/ai/assist]', err);
    return res.status(503).json({
      available: false,
      error: true,
      message: 'AI Learning Assistant is temporarily unavailable.',
    });
  }
});

module.exports = {
  router,
  MATERIALS_UPLOAD_DIR,
};
