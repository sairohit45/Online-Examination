/**
 * backend/routes/learningAdmin.js
 * Role-governed Faculty / Admin / IT Admin APIs for Learning CMS, Review Workflow,
 * Student Issue Reports, Internal Audit Curriculum Coverage Dashboard,
 * Faculty Management, and Unified Catalogue Importer (/api/learning/manage/*).
 */
'use strict';

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { requireLearningActor, canActorAccessSubject } = require('../middleware/learningAuth');
const { importUnifiedCatalog, importReviewedContentPacks } = require('../services/learningImportService');

function safeJsonParse(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val !== 'string') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

// ==================== FACULTY AUTHENTICATION ====================

router.post('/faculty/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: true, message: 'Username and password are required' });
    }

    const [rows] = await db.query(
      'SELECT id, username, password_hash, full_name, department_scope, is_active FROM learning_faculty_users WHERE username = ? LIMIT 1',
      [String(username).trim()]
    );
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ error: true, message: 'Invalid faculty credentials' });
    }
    const faculty = rows[0];
    const ok = await bcrypt.compare(String(password), faculty.password_hash);
    if (!ok) {
      return res.status(401).json({ error: true, message: 'Invalid faculty credentials' });
    }

    const token = jwt.sign(
      {
        facultyId: faculty.id,
        username: faculty.username,
        fullName: faculty.full_name,
        departmentScope: faculty.department_scope || null,
        role: 'faculty',
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      faculty: {
        id: faculty.id,
        username: faculty.username,
        fullName: faculty.full_name,
        departmentScope: faculty.department_scope,
      },
    });
  } catch (err) {
    console.error('[learningAdmin/faculty/login]', err);
    return res.status(500).json({ error: true, message: 'Faculty login failed' });
  }
});

// ==================== CMS OVERVIEW & TOPIC AUTHORING (FACULTY / ADMIN / IT ADMIN) ====================

router.get('/cms/overview', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const actor = req.actor;
    let subjects;
    if (actor.role === 'faculty') {
      [subjects] = await db.query(
        `SELECT s.id, s.slug, s.title, s.browse_category, s.subject_kind, s.publish_status,
                (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id) AS topic_count,
                (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS enriched_count
         FROM learning_subjects s
         INNER JOIN learning_faculty_assignments a ON a.subject_id = s.id
         WHERE a.faculty_id = ?
         ORDER BY s.display_order ASC`,
        [actor.facultyId]
      );
    } else {
      [subjects] = await db.query(
        `SELECT s.id, s.slug, s.title, s.browse_category, s.subject_kind, s.publish_status,
                (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id) AS topic_count,
                (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS enriched_count
         FROM learning_subjects s
         ORDER BY s.display_order ASC`
      );
    }

    const [reviewQueue] = await db.query(
      `SELECT c.id AS content_id, c.topic_id, c.version, c.author_identifier, c.author_role, c.updated_at,
              t.slug AS topic_slug, t.title AS topic_title, s.title AS subject_title, s.slug AS subject_slug
       FROM learning_content c
       INNER JOIN learning_topics t ON t.id = c.topic_id
       INNER JOIN learning_subjects s ON s.id = t.subject_id
       WHERE c.content_status = 'submitted_for_review'
       ORDER BY c.updated_at DESC
       LIMIT 100`
    );

    return res.json({ actor, subjects, reviewQueue });
  } catch (err) {
    console.error('[learningAdmin/cms/overview]', err);
    return res.status(500).json({ error: true, message: 'Failed to load CMS overview' });
  }
});

router.get('/cms/subjects/:subjectId/topics', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    if (!(await canActorAccessSubject(req.actor, subjectId))) {
      return res.status(403).json({ error: true, message: 'Subject not assigned to this faculty account' });
    }

    const [topics] = await db.query(
      `SELECT t.id, t.slug, t.title, t.difficulty, t.syllabus_status, t.publish_status, t.has_full_content,
              u.unit_number, u.title AS unit_title,
              (SELECT c.content_status FROM learning_content c WHERE c.topic_id = t.id ORDER BY c.version DESC LIMIT 1) AS latest_content_status,
              (SELECT COUNT(*) FROM learning_practice_questions q WHERE q.topic_id = t.id) AS question_count
       FROM learning_topics t
       INNER JOIN learning_units u ON u.id = t.unit_id
       WHERE t.subject_id = ?
       ORDER BY u.display_order ASC, t.display_order ASC`,
      [subjectId]
    );
    return res.json({ topics });
  } catch (err) {
    console.error('[learningAdmin/cms/topics]', err);
    return res.status(500).json({ error: true, message: 'Failed to load subject topics' });
  }
});

router.get('/cms/topics/:topicId', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [tRows] = await db.query(
      `SELECT t.*, s.title AS subject_title, u.unit_number, u.title AS unit_title
       FROM learning_topics t
       INNER JOIN learning_subjects s ON s.id = t.subject_id
       INNER JOIN learning_units u ON u.id = t.unit_id
       WHERE t.id = ? LIMIT 1`,
      [topicId]
    );
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });
    const topic = tRows[0];

    if (!(await canActorAccessSubject(req.actor, topic.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied to this subject' });
    }

    const [contentRows] = await db.query(
      'SELECT * FROM learning_content WHERE topic_id = ? ORDER BY version DESC LIMIT 1',
      [topicId]
    );
    const [questions] = await db.query(
      'SELECT * FROM learning_practice_questions WHERE topic_id = ? ORDER BY id ASC',
      [topicId]
    );
    const [examples] = await db.query(
      'SELECT * FROM learning_examples WHERE topic_id = ? ORDER BY display_order ASC',
      [topicId]
    );

    const raw = contentRows[0] || null;
    const content = raw
      ? {
          ...raw,
          learning_objectives: safeJsonParse(raw.learning_objectives, []),
          prerequisites: safeJsonParse(raw.prerequisites, []),
          important_definitions: safeJsonParse(raw.important_definitions, []),
          key_concepts: safeJsonParse(raw.key_concepts, []),
          diagram_specs: safeJsonParse(raw.diagram_specs, []),
          real_world_applications: safeJsonParse(raw.real_world_applications, []),
          common_mistakes: safeJsonParse(raw.common_mistakes, []),
          important_points: safeJsonParse(raw.important_points, []),
          advantages: safeJsonParse(raw.advantages, []),
          disadvantages: safeJsonParse(raw.disadvantages, []),
          important_exam_questions: safeJsonParse(raw.important_exam_questions, []),
          previous_exam_questions: safeJsonParse(raw.previous_exam_questions, []),
        }
      : null;

    const [subtopics] = await db.query(
      'SELECT id, slug, title, content_origin, display_order FROM learning_subtopics WHERE topic_id = ? ORDER BY display_order ASC',
      [topicId]
    );
    const [materials] = await db.query(
      'SELECT * FROM learning_materials WHERE topic_id = ? OR (subject_id = ? AND topic_id IS NULL) ORDER BY created_at DESC',
      [topicId, topic.subject_id]
    ).catch(() => [[]]);

    return res.json({ topic, content, subtopics, questions, examples, materials });
  } catch (err) {
    console.error('[learningAdmin/cms/topics/:topicId]', err);
    return res.status(500).json({ error: true, message: 'Failed to load topic editor data' });
  }
});

/**
 * PUT /api/learning/manage/cms/topics/:topicId/content
 * Creates/updates draft learning content. Faculty CANNOT self-publish official curriculum pages.
 */
router.put('/cms/topics/:topicId/content', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [tRows] = await db.query('SELECT id, subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });

    if (!(await canActorAccessSubject(req.actor, tRows[0].subject_id))) {
      return res.status(403).json({ error: true, message: 'Subject not assigned to your account' });
    }

    const body = req.body || {};
    if (req.actor.role === 'faculty' && body.publishImmediately) {
      return res.status(403).json({ error: true, message: 'Faculty must submit drafts for Admin/IT Admin review before publishing.' });
    }

    const nextStatus =
      body.publishImmediately && (req.actor.role === 'admin' || req.actor.role === 'itadmin')
        ? 'published'
        : 'draft';

    const [existingVer] = await db.query(
      'SELECT version FROM learning_content WHERE topic_id = ? ORDER BY version DESC LIMIT 1',
      [topicId]
    );
    const version = existingVer[0]?.version || 1;

    await db.query(
      `INSERT INTO learning_content
        (topic_id, version, content_status, author_role, author_identifier,
         introduction, learning_objectives, prerequisites, detailed_explanation,
         important_definitions, key_concepts, step_by_step_explanation, diagram_specs,
         real_world_applications, common_mistakes, important_points,
         advantages, disadvantages, important_exam_questions, previous_exam_questions,
         revision_notes, summary, is_official_approved, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, IF(? = 'published', CURRENT_TIMESTAMP, NULL))
       ON DUPLICATE KEY UPDATE
         content_status = VALUES(content_status),
         author_role = VALUES(author_role),
         author_identifier = VALUES(author_identifier),
         introduction = VALUES(introduction),
         learning_objectives = VALUES(learning_objectives),
         prerequisites = VALUES(prerequisites),
         detailed_explanation = VALUES(detailed_explanation),
         important_definitions = VALUES(important_definitions),
         key_concepts = VALUES(key_concepts),
         step_by_step_explanation = VALUES(step_by_step_explanation),
         diagram_specs = VALUES(diagram_specs),
         real_world_applications = VALUES(real_world_applications),
         common_mistakes = VALUES(common_mistakes),
         important_points = VALUES(important_points),
         advantages = VALUES(advantages),
         disadvantages = VALUES(disadvantages),
         important_exam_questions = VALUES(important_exam_questions),
         previous_exam_questions = VALUES(previous_exam_questions),
         revision_notes = VALUES(revision_notes),
         summary = VALUES(summary),
         is_official_approved = VALUES(is_official_approved),
         published_at = IF(VALUES(content_status) = 'published', CURRENT_TIMESTAMP, published_at)`,
      [
        topicId,
        version,
        nextStatus,
        req.actor.role,
        req.actor.username,
        body.introduction || null,
        JSON.stringify(body.learningObjectives || []),
        JSON.stringify(body.prerequisites || []),
        body.detailedExplanation || null,
        JSON.stringify(body.importantDefinitions || []),
        JSON.stringify(body.keyConcepts || []),
        body.stepByStepExplanation || null,
        JSON.stringify(body.diagramSpecs || []),
        JSON.stringify(body.realWorldApplications || []),
        JSON.stringify(body.commonMistakes || []),
        JSON.stringify(body.importantPoints || []),
        JSON.stringify(body.advantages || []),
        JSON.stringify(body.disadvantages || []),
        JSON.stringify(body.importantExamQuestions || []),
        JSON.stringify(body.previousExamQuestions || []),
        body.revisionNotes || null,
        body.summary || null,
        nextStatus === 'published' ? 1 : 0,
        nextStatus,
      ]
    );

    if (nextStatus === 'published') {
      await db.query(
        `UPDATE learning_topics SET has_full_content = 1, syllabus_status = 'verified', publish_status = 'published' WHERE id = ?`,
        [topicId]
      );
    }

    return res.json({ success: true, status: nextStatus, version });
  } catch (err) {
    console.error('[learningAdmin/cms/save-content]', err);
    return res.status(500).json({ error: true, message: 'Failed to save topic content' });
  }
});

router.post('/cms/topics/:topicId/submit-review', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [tRows] = await db.query('SELECT id, subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });
    if (!(await canActorAccessSubject(req.actor, tRows[0].subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }

    const [cRows] = await db.query('SELECT id FROM learning_content WHERE topic_id = ? ORDER BY version DESC LIMIT 1', [topicId]);
    if (!cRows.length) {
      return res.status(400).json({ error: true, message: 'Save content draft before submitting for review' });
    }
    await db.query(`UPDATE learning_content SET content_status = 'submitted_for_review' WHERE id = ?`, [cRows[0].id]);
    await db.query(
      `INSERT INTO learning_content_reviews (entity_type, entity_id, topic_id, submitted_by, submitted_role, action, comments)
       VALUES ('content', ?, ?, ?, ?, 'submitted', ?)`,
      [cRows[0].id, topicId, req.actor.username, req.actor.role, req.body?.comments || null]
    );

    return res.json({ success: true, status: 'submitted_for_review' });
  } catch (err) {
    console.error('[learningAdmin/cms/submit-review]', err);
    return res.status(500).json({ error: true, message: 'Submit for review failed' });
  }
});

router.post('/cms/topics/:topicId/publish', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const action = req.body?.action === 'reject' ? 'changes_requested' : 'published';

    const [cRows] = await db.query('SELECT id, author_identifier, author_role FROM learning_content WHERE topic_id = ? ORDER BY version DESC LIMIT 1', [topicId]);
    if (!cRows.length) return res.status(404).json({ error: true, message: 'No content draft found for topic' });

    const newStatus = action === 'published' ? 'published' : 'rejected';
    await db.query(
      `UPDATE learning_content
       SET content_status = ?, reviewer_identifier = ?, is_official_approved = ?, published_at = IF(? = 'published', CURRENT_TIMESTAMP, published_at)
       WHERE id = ?`,
      [newStatus, req.actor.username, action === 'published' ? 1 : 0, newStatus, cRows[0].id]
    );

    if (action === 'published') {
      await db.query(
        `UPDATE learning_topics SET has_full_content = 1, syllabus_status = 'verified', publish_status = 'published' WHERE id = ?`,
        [topicId]
      );
      await db.query(`UPDATE learning_practice_questions SET publish_status = 'published' WHERE topic_id = ?`, [topicId]);
    }

    await db.query(
      `INSERT INTO learning_content_reviews (entity_type, entity_id, topic_id, submitted_by, submitted_role, reviewer_id, reviewer_role, action, comments)
       VALUES ('content', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cRows[0].id,
        topicId,
        cRows[0].author_identifier || 'faculty',
        cRows[0].author_role === 'system_import' ? 'itadmin' : cRows[0].author_role || 'faculty',
        req.actor.username,
        req.actor.role,
        action,
        req.body?.comments || null,
      ]
    );

    return res.json({ success: true, contentStatus: newStatus });
  } catch (err) {
    console.error('[learningAdmin/cms/publish]', err);
    return res.status(500).json({ error: true, message: 'Failed to review/publish topic content' });
  }
});

router.post('/cms/topics/:topicId/questions', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [tRows] = await db.query('SELECT id, subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });
    if (!(await canActorAccessSubject(req.actor, tRows[0].subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }

    const { questionType = 'mcq', difficulty = 'Medium', marks = 1, questionText, modelAnswer, stepByStepSolution, explanation, options } =
      req.body || {};
    if (!questionText) return res.status(400).json({ error: true, message: 'questionText is required' });

    const pubStatus = req.actor.role === 'faculty' ? 'draft' : 'published';
    const [qRes] = await db.query(
      `INSERT INTO learning_practice_questions
        (subject_id, topic_id, question_type, difficulty, marks, question_text, model_answer, step_by_step_solution, explanation, publish_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [tRows[0].subject_id, topicId, questionType, difficulty, marks, questionText, modelAnswer || null, stepByStepSolution || null, explanation || null, pubStatus]
    );

    if (questionType === 'mcq' && Array.isArray(options)) {
      for (let i = 0; i < options.length; i += 1) {
        await db.query(
          'INSERT INTO learning_question_options (question_id, option_index, option_text, is_correct) VALUES (?, ?, ?, ?)',
          [qRes.insertId, i, options[i].text || '', options[i].isCorrect ? 1 : 0]
        );
      }
    }

    if (pubStatus === 'published') {
      await db.query(
        'UPDATE learning_topics SET has_practice = 1, has_mcq = GREATEST(has_mcq, ?) WHERE id = ?',
        [questionType === 'mcq' ? 1 : 0, topicId]
      );
    }

    return res.json({ success: true, questionId: qRes.insertId, publishStatus: pubStatus });
  } catch (err) {
    console.error('[learningAdmin/cms/questions]', err);
    return res.status(500).json({ error: true, message: 'Failed to save question' });
  }
});

// ==================== ADMIN / IT ADMIN REPORTS & AUDIT CURRICULUM COVERAGE ====================

router.get('/admin/reports', requireLearningActor(['admin', 'itadmin']), async (_req, res) => {
  try {
    const [reports] = await db.query(
      `SELECT r.*, s.title AS subject_title, t.title AS topic_title, t.slug AS topic_slug
       FROM learning_content_reports r
       INNER JOIN learning_subjects s ON s.id = r.subject_id
       INNER JOIN learning_topics t ON t.id = r.topic_id
       ORDER BY FIELD(r.status, 'open', 'in_review', 'resolved', 'dismissed'), r.created_at DESC`
    );
    return res.json({ reports });
  } catch (err) {
    console.error('[learningAdmin/reports]', err);
    return res.status(500).json({ error: true, message: 'Failed to load content reports' });
  }
});

router.patch('/admin/reports/:id', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const { status = 'resolved', resolutionNote = '' } = req.body || {};
    await db.query(
      'UPDATE learning_content_reports SET status = ?, resolution_note = ?, resolved_by = ? WHERE id = ?',
      [status, resolutionNote, req.actor.username, req.params.id]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdmin/reports/update]', err);
    return res.status(500).json({ error: true, message: 'Failed to update report status' });
  }
});

/**
 * GET /api/learning/manage/admin/coverage
 * INTERNAL ADMIN AUDIT ONLY: Exposes source PDFs, page ranges, branches, semesters, subject codes,
 * collision alerts (126EQ), missing-syllabus PW milestones, and real content completeness counts.
 */
router.get('/admin/coverage', requireLearningActor(['admin', 'itadmin']), async (_req, res) => {
  try {
    const [[summary]] = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM learning_subjects) AS totalSubjects,
        (SELECT COUNT(*) FROM learning_units) AS totalUnits,
        (SELECT COUNT(*) FROM learning_topics) AS totalTopics,
        (SELECT COUNT(*) FROM learning_topics WHERE has_full_content = 1) AS fullContentTopics,
        (SELECT COUNT(*) FROM learning_topics WHERE has_full_content = 0 AND syllabus_status != 'missing_in_pdf') AS awaitingContentTopics,
        (SELECT COUNT(*) FROM learning_topics WHERE syllabus_status = 'missing_in_pdf') AS missingSyllabusMilestones,
        (SELECT COUNT(*) FROM learning_subjects WHERE subject_kind = 'lab') AS totalLabs,
        (SELECT COUNT(*) FROM learning_lab_experiments WHERE is_official_syllabus = 1) AS officialLabExperiments,
        (SELECT COUNT(*) FROM learning_practice_questions) AS totalPracticeQuestions,
        (SELECT COUNT(*) FROM learning_coding_problems) AS totalCodingProblems,
        (SELECT COUNT(*) FROM learning_source_mappings) AS totalSourceMappings`
    );

    const [subjects] = await db.query(
      `SELECT s.id, s.slug, s.title, s.browse_category, s.subject_kind,
              (SELECT COUNT(*) FROM learning_units u WHERE u.subject_id = s.id) AS unit_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id) AS topic_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS full_content_count,
              (SELECT COUNT(*) FROM learning_practice_questions q WHERE q.subject_id = s.id) AS question_count,
              (SELECT COUNT(*) FROM learning_coding_problems cp WHERE cp.subject_id = s.id) AS coding_count,
              GROUP_CONCAT(DISTINCT CONCAT(m.source_pdf, ' [pp.', m.pdf_pages, '] ', m.subject_code, ' (', m.program_branch, ' ', m.year_sem, ')') ORDER BY m.source_pdf SEPARATOR ' ; ') AS audit_sources,
              MAX(CASE WHEN m.extraction_status != 'verified' THEN m.extraction_status ELSE NULL END) AS flagged_status,
              MAX(m.verification_notes) AS verification_notes
       FROM learning_subjects s
       LEFT JOIN learning_source_mappings m ON m.canonical_subject_id = s.id
       GROUP BY s.id, s.slug, s.title, s.browse_category, s.subject_kind
       ORDER BY s.display_order ASC`
    );

    const [anomalies] = await db.query(
      `SELECT m.*, s.title AS canonical_title, s.slug AS canonical_slug
       FROM learning_source_mappings m
       INNER JOIN learning_subjects s ON s.id = m.canonical_subject_id
       WHERE m.extraction_status != 'verified' OR m.verification_notes IS NOT NULL
       ORDER BY m.subject_code ASC, m.source_pdf ASC`
    );

    return res.json({ summary, subjects, anomalies });
  } catch (err) {
    console.error('[learningAdmin/coverage]', err);
    return res.status(500).json({ error: true, message: 'Failed to load audit coverage metrics' });
  }
});

// ==================== IT ADMIN: FACULTY ACCOUNTS & CATALOGUE IMPORTER ====================

router.get('/it-admin/faculty', requireLearningActor(['itadmin']), async (_req, res) => {
  try {
    const [faculty] = await db.query(
      `SELECT f.id, f.username, f.full_name, f.email, f.department_scope, f.is_active, f.created_at,
              GROUP_CONCAT(s.title ORDER BY s.title SEPARATOR ', ') AS assigned_subjects,
              GROUP_CONCAT(s.id ORDER BY s.id SEPARATOR ',') AS assigned_subject_ids
       FROM learning_faculty_users f
       LEFT JOIN learning_faculty_assignments a ON a.faculty_id = f.id
       LEFT JOIN learning_subjects s ON s.id = a.subject_id
       GROUP BY f.id, f.username, f.full_name, f.email, f.department_scope, f.is_active, f.created_at
       ORDER BY f.id DESC`
    );
    return res.json({ faculty });
  } catch (err) {
    console.error('[learningAdmin/it-admin/faculty]', err);
    return res.status(500).json({ error: true, message: 'Failed to load faculty accounts' });
  }
});

router.post('/it-admin/faculty', requireLearningActor(['itadmin']), async (req, res) => {
  try {
    const { username, password, fullName, email, departmentScope, subjectIds = [] } = req.body || {};
    if (!username || !password || !fullName) {
      return res.status(400).json({ error: true, message: 'username, password, and fullName are required' });
    }
    const hash = await bcrypt.hash(String(password), 10);
    const [ins] = await db.query(
      `INSERT INTO learning_faculty_users (username, password_hash, full_name, email, department_scope, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [String(username).trim(), hash, String(fullName).trim(), email || null, departmentScope || null, req.actor.username]
    );
    const facultyId = ins.insertId;
    for (const sid of subjectIds) {
      await db.query(
        'INSERT IGNORE INTO learning_faculty_assignments (faculty_id, subject_id, assigned_by) VALUES (?, ?, ?)',
        [facultyId, sid, req.actor.username]
      );
    }
    return res.json({ success: true, facultyId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: true, message: 'Faculty username already exists' });
    }
    console.error('[learningAdmin/it-admin/create-faculty]', err);
    return res.status(500).json({ error: true, message: 'Failed to create faculty account' });
  }
});

router.post('/it-admin/faculty/:id/assign', requireLearningActor(['itadmin']), async (req, res) => {
  try {
    const facultyId = parseInt(req.params.id, 10);
    const subjectIds = Array.isArray(req.body?.subjectIds) ? req.body.subjectIds : [];
    await db.query('DELETE FROM learning_faculty_assignments WHERE faculty_id = ?', [facultyId]);
    for (const sid of subjectIds) {
      await db.query(
        'INSERT INTO learning_faculty_assignments (faculty_id, subject_id, assigned_by) VALUES (?, ?, ?)',
        [facultyId, sid, req.actor.username]
      );
    }
    return res.json({ success: true, assignedCount: subjectIds.length });
  } catch (err) {
    console.error('[learningAdmin/it-admin/assign]', err);
    return res.status(500).json({ error: true, message: 'Failed to update faculty assignments' });
  }
});

router.patch('/it-admin/faculty/:id', requireLearningActor(['itadmin']), async (req, res) => {
  try {
    const { isActive } = req.body || {};
    await db.query('UPDATE learning_faculty_users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, req.params.id]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdmin/it-admin/toggle-faculty]', err);
    return res.status(500).json({ error: true, message: 'Failed to update faculty status' });
  }
});

router.post('/it-admin/import/catalog', requireLearningActor(['itadmin']), async (req, res) => {
  try {
    const dryRun = Boolean(req.body?.dryRun);
    const result = await importUnifiedCatalog({ importedBy: req.actor.username, dryRun });
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('[learningAdmin/it-admin/import/catalog]', err);
    return res.status(500).json({ error: true, message: 'Catalogue import failed: ' + err.message });
  }
});

router.post('/it-admin/import/content', requireLearningActor(['itadmin']), async (req, res) => {
  try {
    const result = await importReviewedContentPacks({ importedBy: req.actor.username });
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('[learningAdmin/it-admin/import/content]', err);
    return res.status(500).json({ error: true, message: 'Content pack import failed: ' + err.message });
  }
});

router.get('/it-admin/import/logs', requireLearningActor(['itadmin']), async (_req, res) => {
  try {
    const [logs] = await db.query('SELECT * FROM learning_import_logs ORDER BY created_at DESC LIMIT 30');
    return res.json({ logs });
  } catch (err) {
    console.error('[learningAdmin/it-admin/import/logs]', err);
    return res.status(500).json({ error: true, message: 'Failed to load import logs' });
  }
});

router.use(require('./learningAdminExtended'));

module.exports = router;
