/**
 * backend/routes/learningAdminExtended.js
 * Extended Learning CMS routes: Department/Year/Sem Offerings, Subject/Unit/Topic/Subtopic CRUD,
 * Drag-and-Drop Topic Reordering, Multer Material Uploads (PDF/PPT/Image/Notes/PYQ/Video),
 * Code Examples & Assignments CRUD, Student Progress View & Analytics CSV Export.
 */
'use strict';

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../config/db');
const { requireLearningActor, canActorAccessSubject } = require('../middleware/learningAuth');
const { MATERIALS_UPLOAD_DIR } = require('./learningCurriculum');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || `item-${Date.now()}`;
}

const ALLOWED_EXTS = new Set([
  '.pdf', '.ppt', '.pptx', '.doc', '.docx',
  '.png', '.jpg', '.jpeg', '.webp', '.svg',
  '.txt', '.md', '.csv', '.zip',
]);

let uploadMaterialMiddleware = null;
try {
  const multer = require('multer');
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, MATERIALS_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const uid = crypto.randomBytes(8).toString('hex');
      cb(null, `${Date.now()}_${uid}${ext}`);
    },
  });
  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_EXTS.has(ext)) return cb(null, true);
    return cb(new Error(`Unsupported file extension "${ext}". Allowed: PDF, PPT/PPTX, DOC/DOCX, PNG/JPG/WEBP, TXT/MD, ZIP`));
  };
  uploadMaterialMiddleware = multer({
    storage,
    fileFilter,
    limits: { fileSize: 30 * 1024 * 1024 },
  }).single('file');
} catch (err) {
  console.warn('[learningAdminExtended] multer unavailable:', err.message);
}

// ==================== 1. OFFERINGS & SUBJECTS CRUD ====================

router.get('/cms/offerings', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const deptCode = String(req.query.department || '').trim().toUpperCase();
    const yearNum = req.query.year ? parseInt(String(req.query.year), 10) : null;
    const semNum = req.query.semester ? parseInt(String(req.query.semester), 10) : null;

    const where = ['1=1'];
    const params = [];

    if (deptCode && deptCode !== 'ALL') {
      where.push('d.code = ?');
      params.push(deptCode);
    }
    if (yearNum) {
      where.push('y.year_number = ?');
      params.push(yearNum);
    }
    if (semNum) {
      where.push('sem.semester_number = ?');
      params.push(semNum);
    }
    if (req.actor.role === 'faculty') {
      where.push('EXISTS (SELECT 1 FROM learning_faculty_assignments a WHERE a.faculty_id = ? AND a.subject_id = s.id AND a.can_edit = 1)');
      params.push(req.actor.facultyId);
    }

    const [rows] = await db.query(
      `SELECT o.id AS offeringId, o.department_id AS departmentId, o.semester_id AS semesterId,
              o.subject_id AS subjectId, o.subject_code AS subjectCode, o.course_group AS courseGroup,
              o.is_elective AS isElective, o.elective_bucket AS electiveBucket, o.credits,
              o.is_active AS isActive, o.verified_against_pdf AS verifiedAgainstPdf, o.notes,
              d.code AS departmentCode, d.name AS departmentName,
              y.year_number AS yearNumber, y.roman_label AS yearLabel,
              sem.semester_number AS semesterNumber, sem.year_sem_code AS semesterCode, sem.label AS semesterLabel,
              s.slug, s.title, s.short_title AS shortTitle, s.browse_category AS browseCategory,
              s.subject_kind AS subjectKind, s.publish_status AS publishStatus,
              (SELECT COUNT(*) FROM learning_units u WHERE u.subject_id = s.id) AS unitCount,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id) AS topicCount,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS enrichedCount
       FROM learning_subject_offerings o
       INNER JOIN learning_departments d ON d.id = o.department_id
       INNER JOIN learning_semesters sem ON sem.id = o.semester_id
       INNER JOIN learning_academic_years y ON y.id = sem.academic_year_id
       INNER JOIN learning_subjects s ON s.id = o.subject_id
       WHERE ${where.join(' AND ')}
       ORDER BY d.display_order ASC, sem.semester_number ASC, o.is_elective ASC, s.display_order ASC`,
      params
    );

    return res.json({
      offerings: rows.map((r) => ({ ...r, isElective: Boolean(r.isElective), isActive: Boolean(r.isActive) })),
    });
  } catch (err) {
    console.error('[learningAdminExtended/offerings]', err);
    return res.status(500).json({ error: true, message: 'Failed to load curriculum offerings' });
  }
});

router.post('/cms/subjects', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const {
      title,
      shortTitle,
      browseCategory = 'Computer Science',
      subjectKind = 'theory',
      introduction = '',
      overview = '',
      prerequisites = [],
      whatYouWillLearn = [],
      publishStatus = 'published',
      isPopular = false,
      departmentCode,
      semesterNumber,
      subjectCode,
      courseGroup = 'PC',
      isElective = false,
      credits = 3,
    } = req.body || {};

    if (!String(title || '').trim()) {
      return res.status(400).json({ error: true, message: 'Subject title is required' });
    }

    const cleanTitle = String(title).trim();
    const baseSlug = slugify(cleanTitle);
    const [dup] = await db.query('SELECT id FROM learning_subjects WHERE slug = ? LIMIT 1', [baseSlug]);
    const finalSlug = dup.length ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const [ins] = await db.query(
      `INSERT INTO learning_subjects
        (slug, title, short_title, browse_category, subject_kind, introduction, overview,
         what_you_will_learn, prerequisites, is_popular, is_public, publish_status, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 999)`,
      [
        finalSlug,
        cleanTitle,
        String(shortTitle || cleanTitle).trim().slice(0, 120),
        browseCategory,
        subjectKind,
        introduction || null,
        overview || introduction || null,
        JSON.stringify(Array.isArray(whatYouWillLearn) ? whatYouWillLearn : []),
        JSON.stringify(Array.isArray(prerequisites) ? prerequisites : []),
        isPopular ? 1 : 0,
        publishStatus,
      ]
    );
    const subjectId = ins.insertId;

    if (departmentCode && semesterNumber) {
      const [[dept]] = await db.query('SELECT id FROM learning_departments WHERE code = ? LIMIT 1', [
        String(departmentCode).toUpperCase(),
      ]);
      const [[sem]] = await db.query('SELECT id FROM learning_semesters WHERE semester_number = ? LIMIT 1', [
        parseInt(semesterNumber, 10),
      ]);
      if (dept && sem) {
        await db.query(
          `INSERT INTO learning_subject_offerings
            (department_id, semester_id, subject_id, subject_code, course_group, is_elective, elective_bucket, credits, verified_against_pdf)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            dept.id,
            sem.id,
            subjectId,
            String(subjectCode || 'CUSTOM').trim(),
            courseGroup,
            isElective ? 1 : 0,
            isElective ? courseGroup : null,
            Number(credits || 3),
          ]
        );
      }
    }

    return res.json({ success: true, subjectId, slug: finalSlug });
  } catch (err) {
    console.error('[learningAdminExtended/create-subject]', err);
    return res.status(500).json({ error: true, message: 'Failed to create subject' });
  }
});

router.put('/cms/subjects/:subjectId', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    const b = req.body || {};
    await db.query(
      `UPDATE learning_subjects
       SET title = COALESCE(?, title),
           short_title = COALESCE(?, short_title),
           browse_category = COALESCE(?, browse_category),
           subject_kind = COALESCE(?, subject_kind),
           introduction = COALESCE(?, introduction),
           overview = COALESCE(?, overview),
           prerequisites = COALESCE(?, prerequisites),
           what_you_will_learn = COALESCE(?, what_you_will_learn),
           publish_status = COALESCE(?, publish_status),
           is_popular = COALESCE(?, is_popular)
       WHERE id = ?`,
      [
        b.title || null,
        b.shortTitle || null,
        b.browseCategory || null,
        b.subjectKind || null,
        b.introduction !== undefined ? b.introduction : null,
        b.overview !== undefined ? b.overview : null,
        b.prerequisites ? JSON.stringify(b.prerequisites) : null,
        b.whatYouWillLearn ? JSON.stringify(b.whatYouWillLearn) : null,
        b.publishStatus || null,
        b.isPopular !== undefined ? (b.isPopular ? 1 : 0) : null,
        subjectId,
      ]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/update-subject]', err);
    return res.status(500).json({ error: true, message: 'Failed to update subject' });
  }
});

router.delete('/cms/subjects/:subjectId', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    await db.query('DELETE FROM learning_subjects WHERE id = ?', [subjectId]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-subject]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete subject' });
  }
});

router.post('/cms/offerings', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const {
      departmentCode,
      semesterNumber,
      subjectId,
      subjectCode,
      courseGroup = 'PC',
      isElective = false,
      credits = 3,
      notes = null,
    } = req.body || {};

    const [[dept]] = await db.query('SELECT id FROM learning_departments WHERE code = ? LIMIT 1', [
      String(departmentCode || '').toUpperCase(),
    ]);
    const [[sem]] = await db.query('SELECT id FROM learning_semesters WHERE semester_number = ? LIMIT 1', [
      parseInt(semesterNumber, 10),
    ]);
    if (!dept || !sem || !subjectId || !subjectCode) {
      return res.status(400).json({ error: true, message: 'departmentCode, semesterNumber, subjectId, and subjectCode are required' });
    }

    await db.query(
      `INSERT INTO learning_subject_offerings
        (department_id, semester_id, subject_id, subject_code, course_group, is_elective, elective_bucket, credits, verified_against_pdf, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
       ON DUPLICATE KEY UPDATE
         course_group = VALUES(course_group),
         is_elective = VALUES(is_elective),
         elective_bucket = VALUES(elective_bucket),
         credits = VALUES(credits),
         notes = VALUES(notes),
         is_active = 1`,
      [
        dept.id,
        sem.id,
        parseInt(subjectId, 10),
        String(subjectCode).trim(),
        courseGroup,
        isElective ? 1 : 0,
        isElective ? courseGroup : null,
        Number(credits || 3),
        notes,
      ]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/save-offering]', err);
    return res.status(500).json({ error: true, message: 'Failed to save subject offering' });
  }
});

router.delete('/cms/offerings/:id', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    await db.query('DELETE FROM learning_subject_offerings WHERE id = ?', [req.params.id]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-offering]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete offering' });
  }
});

// ==================== 2. UNITS, TOPICS, SUBTOPICS & DRAG-DROP REORDER ====================

router.get('/cms/subjects/:subjectId/units', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    if (!(await canActorAccessSubject(req.actor, subjectId))) {
      return res.status(403).json({ error: true, message: 'Access denied to this subject' });
    }

    const [units] = await db.query(
      'SELECT * FROM learning_units WHERE subject_id = ? ORDER BY display_order ASC, unit_number ASC',
      [subjectId]
    );
    const [topics] = await db.query(
      `SELECT t.*,
              (SELECT COUNT(*) FROM learning_practice_questions q WHERE q.topic_id = t.id) AS question_count
       FROM learning_topics t
       WHERE t.subject_id = ?
       ORDER BY t.display_order ASC, t.id ASC`,
      [subjectId]
    );
    const [subtopics] = await db.query(
      `SELECT st.* FROM learning_subtopics st
       INNER JOIN learning_topics t ON t.id = st.topic_id
       WHERE t.subject_id = ?
       ORDER BY st.display_order ASC`,
      [subjectId]
    );

    const subMap = new Map();
    subtopics.forEach((s) => {
      if (!subMap.has(s.topic_id)) subMap.set(s.topic_id, []);
      subMap.get(s.topic_id).push(s);
    });

    const topicMap = new Map();
    topics.forEach((t) => {
      if (!topicMap.has(t.unit_id)) topicMap.set(t.unit_id, []);
      topicMap.get(t.unit_id).push({ ...t, subtopics: subMap.get(t.id) || [] });
    });

    return res.json({
      units: units.map((u) => ({ ...u, topics: topicMap.get(u.id) || [] })),
    });
  } catch (err) {
    console.error('[learningAdminExtended/units]', err);
    return res.status(500).json({ error: true, message: 'Failed to load units & topics' });
  }
});

router.post('/cms/subjects/:subjectId/units', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    if (!(await canActorAccessSubject(req.actor, subjectId))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    const { unitNumber, title, summary = '', approxHours = '~9 hrs', isLabUnit = false } = req.body || {};
    if (!title || !unitNumber) {
      return res.status(400).json({ error: true, message: 'unitNumber and title are required' });
    }
    const slug = `${slugify(title)}-u${unitNumber}-${Date.now().toString().slice(-3)}`;
    const [ins] = await db.query(
      `INSERT INTO learning_units (subject_id, unit_number, slug, title, summary, approx_hours, is_lab_unit, publish_status, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
      [subjectId, Number(unitNumber), slug, String(title).trim(), summary || null, approxHours || null, isLabUnit ? 1 : 0, Number(unitNumber)]
    );
    return res.json({ success: true, unitId: ins.insertId });
  } catch (err) {
    console.error('[learningAdminExtended/add-unit]', err);
    return res.status(500).json({ error: true, message: 'Failed to create unit (check duplicate unit number)' });
  }
});

router.put('/cms/units/:unitId', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId, 10);
    const [[u]] = await db.query('SELECT subject_id FROM learning_units WHERE id = ? LIMIT 1', [unitId]);
    if (!u) return res.status(404).json({ error: true, message: 'Unit not found' });
    if (!(await canActorAccessSubject(req.actor, u.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    const { title, summary, approxHours, publishStatus } = req.body || {};
    await db.query(
      `UPDATE learning_units
       SET title = COALESCE(?, title),
           summary = COALESCE(?, summary),
           approx_hours = COALESCE(?, approx_hours),
           publish_status = COALESCE(?, publish_status)
       WHERE id = ?`,
      [title || null, summary !== undefined ? summary : null, approxHours || null, publishStatus || null, unitId]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/update-unit]', err);
    return res.status(500).json({ error: true, message: 'Failed to update unit' });
  }
});

router.delete('/cms/units/:unitId', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId, 10);
    const [[u]] = await db.query('SELECT subject_id FROM learning_units WHERE id = ? LIMIT 1', [unitId]);
    if (!u) return res.status(404).json({ error: true, message: 'Unit not found' });
    if (!(await canActorAccessSubject(req.actor, u.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    await db.query('DELETE FROM learning_units WHERE id = ?', [unitId]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-unit]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete unit' });
  }
});

async function relinkSubjectPrevNext(subjectId) {
  const [ordered] = await db.query(
    `SELECT t.id
     FROM learning_topics t
     INNER JOIN learning_units u ON u.id = t.unit_id
     WHERE t.subject_id = ?
     ORDER BY u.display_order ASC, u.unit_number ASC, t.display_order ASC, t.id ASC`,
    [subjectId]
  );
  for (let i = 0; i < ordered.length; i += 1) {
    const prevId = i > 0 ? ordered[i - 1].id : null;
    const nextId = i < ordered.length - 1 ? ordered[i + 1].id : null;
    await db.query('UPDATE learning_topics SET prev_topic_id = ?, next_topic_id = ? WHERE id = ?', [
      prevId,
      nextId,
      ordered[i].id,
    ]);
  }
}

router.post('/cms/units/:unitId/topics', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId, 10);
    const [[u]] = await db.query('SELECT id, subject_id, unit_number FROM learning_units WHERE id = ? LIMIT 1', [unitId]);
    if (!u) return res.status(404).json({ error: true, message: 'Unit not found' });
    if (!(await canActorAccessSubject(req.actor, u.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }

    const { title, difficulty = 'Intermediate', estimatedReadMins = 12, publishStatus = 'published' } = req.body || {};
    if (!String(title || '').trim()) {
      return res.status(400).json({ error: true, message: 'Topic title is required' });
    }

    const [[maxOrd]] = await db.query('SELECT COALESCE(MAX(display_order), 0) AS m FROM learning_topics WHERE unit_id = ?', [unitId]);
    const nextOrd = Number(maxOrd?.m || 0) + 1;
    const slug = `${slugify(title)}-u${u.unit_number}-${Date.now().toString().slice(-4)}`.slice(0, 190);
    const finalPub = req.actor.role === 'faculty' ? 'draft' : publishStatus;

    const [ins] = await db.query(
      `INSERT INTO learning_topics
        (subject_id, unit_id, slug, title, difficulty, estimated_read_mins, publish_status, syllabus_status, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'verified', ?)`,
      [u.subject_id, unitId, slug, String(title).trim(), difficulty, Number(estimatedReadMins || 12), finalPub, nextOrd]
    );

    await relinkSubjectPrevNext(u.subject_id);
    return res.json({ success: true, topicId: ins.insertId, slug });
  } catch (err) {
    console.error('[learningAdminExtended/add-topic]', err);
    return res.status(500).json({ error: true, message: 'Failed to create topic' });
  }
});

router.put('/cms/topics/:topicId/meta', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [[t]] = await db.query('SELECT subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!t) return res.status(404).json({ error: true, message: 'Topic not found' });
    if (!(await canActorAccessSubject(req.actor, t.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }

    const { title, difficulty, estimatedReadMins, publishStatus } = req.body || {};
    const safePub =
      req.actor.role === 'faculty' && publishStatus === 'published' ? undefined : publishStatus || null;

    await db.query(
      `UPDATE learning_topics
       SET title = COALESCE(?, title),
           difficulty = COALESCE(?, difficulty),
           estimated_read_mins = COALESCE(?, estimated_read_mins),
           publish_status = COALESCE(?, publish_status)
       WHERE id = ?`,
      [title || null, difficulty || null, estimatedReadMins ? Number(estimatedReadMins) : null, safePub || null, topicId]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/update-topic-meta]', err);
    return res.status(500).json({ error: true, message: 'Failed to update topic' });
  }
});

router.delete('/cms/topics/:topicId', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [[t]] = await db.query('SELECT subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!t) return res.status(404).json({ error: true, message: 'Topic not found' });
    if (!(await canActorAccessSubject(req.actor, t.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    await db.query('DELETE FROM learning_topics WHERE id = ?', [topicId]);
    await relinkSubjectPrevNext(t.subject_id);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-topic]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete topic' });
  }
});

router.put('/cms/units/:unitId/reorder-topics', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId, 10);
    const [[u]] = await db.query('SELECT subject_id FROM learning_units WHERE id = ? LIMIT 1', [unitId]);
    if (!u) return res.status(404).json({ error: true, message: 'Unit not found' });
    if (!(await canActorAccessSubject(req.actor, u.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }

    const orderedTopicIds = Array.isArray(req.body?.orderedTopicIds) ? req.body.orderedTopicIds.map(Number).filter(Boolean) : [];
    for (let i = 0; i < orderedTopicIds.length; i += 1) {
      await db.query('UPDATE learning_topics SET display_order = ? WHERE id = ? AND unit_id = ?', [
        i + 1,
        orderedTopicIds[i],
        unitId,
      ]);
    }
    await relinkSubjectPrevNext(u.subject_id);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/reorder-topics]', err);
    return res.status(500).json({ error: true, message: 'Failed to reorder topics' });
  }
});

router.post('/cms/topics/:topicId/subtopics', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [[t]] = await db.query('SELECT subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!t) return res.status(404).json({ error: true, message: 'Topic not found' });
    if (!(await canActorAccessSubject(req.actor, t.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    const { title } = req.body || {};
    if (!String(title || '').trim()) return res.status(400).json({ error: true, message: 'Subtopic title is required' });

    const [[m]] = await db.query('SELECT COALESCE(MAX(display_order), 0) AS ord FROM learning_subtopics WHERE topic_id = ?', [topicId]);
    const ord = Number(m?.ord || 0) + 1;
    const slug = `${slugify(title)}-${ord}-${Date.now().toString().slice(-3)}`;

    const [ins] = await db.query(
      `INSERT INTO learning_subtopics (topic_id, slug, title, content_origin, display_order)
       VALUES (?, ?, ?, 'official_syllabus', ?)`,
      [topicId, slug, String(title).trim(), ord]
    );
    return res.json({ success: true, subtopicId: ins.insertId });
  } catch (err) {
    console.error('[learningAdminExtended/add-subtopic]', err);
    return res.status(500).json({ error: true, message: 'Failed to add subtopic' });
  }
});

router.delete('/cms/subtopics/:subtopicId', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const subId = parseInt(req.params.subtopicId, 10);
    const [[row]] = await db.query(
      `SELECT t.subject_id FROM learning_subtopics st
       INNER JOIN learning_topics t ON t.id = st.topic_id WHERE st.id = ? LIMIT 1`,
      [subId]
    );
    if (!row) return res.status(404).json({ error: true, message: 'Subtopic not found' });
    if (!(await canActorAccessSubject(req.actor, row.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    await db.query('DELETE FROM learning_subtopics WHERE id = ?', [subId]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-subtopic]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete subtopic' });
  }
});

// ==================== 3. CODE EXAMPLES & LEARNING MATERIALS UPLOAD ====================

router.post('/cms/topics/:topicId/examples', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const topicId = parseInt(req.params.topicId, 10);
    const [[t]] = await db.query('SELECT subject_id FROM learning_topics WHERE id = ? LIMIT 1', [topicId]);
    if (!t) return res.status(404).json({ error: true, message: 'Topic not found' });
    if (!(await canActorAccessSubject(req.actor, t.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }

    const { exampleType = 'code', title, problemStatement, solutionSteps, codeLanguage, codeSnippet, expectedOutput, codeExplanation } =
      req.body || {};
    if (!title || !problemStatement) {
      return res.status(400).json({ error: true, message: 'title and problemStatement are required' });
    }

    const [ins] = await db.query(
      `INSERT INTO learning_examples
        (topic_id, example_type, title, problem_statement, solution_steps, code_language, code_snippet, expected_output, code_explanation, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 10)`,
      [topicId, exampleType, title, problemStatement, solutionSteps || null, codeLanguage || null, codeSnippet || null, expectedOutput || null, codeExplanation || null]
    );
    if (codeSnippet) {
      await db.query('UPDATE learning_topics SET has_code_examples = 1 WHERE id = ?', [topicId]);
    }
    return res.json({ success: true, exampleId: ins.insertId });
  } catch (err) {
    console.error('[learningAdminExtended/add-example]', err);
    return res.status(500).json({ error: true, message: 'Failed to add code/worked example' });
  }
});

router.delete('/cms/examples/:exampleId', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const exId = parseInt(req.params.exampleId, 10);
    const [[row]] = await db.query(
      'SELECT t.subject_id FROM learning_examples e INNER JOIN learning_topics t ON t.id = e.topic_id WHERE e.id = ? LIMIT 1',
      [exId]
    );
    if (!row) return res.status(404).json({ error: true, message: 'Example not found' });
    if (!(await canActorAccessSubject(req.actor, row.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    await db.query('DELETE FROM learning_examples WHERE id = ?', [exId]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-example]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete example' });
  }
});

router.get('/cms/materials', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const subjectId = req.query.subjectId ? parseInt(String(req.query.subjectId), 10) : null;
    if (subjectId && !(await canActorAccessSubject(req.actor, subjectId))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    const where = subjectId ? 'WHERE m.subject_id = ?' : '';
    const params = subjectId ? [subjectId] : [];
    const [rows] = await db.query(
      `SELECT m.*, s.title AS subject_title, t.title AS topic_title
       FROM learning_materials m
       INNER JOIN learning_subjects s ON s.id = m.subject_id
       LEFT JOIN learning_topics t ON t.id = m.topic_id
       ${where}
       ORDER BY m.created_at DESC LIMIT 120`,
      params
    );
    return res.json({ materials: rows });
  } catch (err) {
    console.error('[learningAdminExtended/list-materials]', err);
    return res.status(500).json({ error: true, message: 'Failed to list materials' });
  }
});

router.post('/cms/materials', requireLearningActor(['faculty', 'admin', 'itadmin']), (req, res) => {
  const handleBody = async () => {
    try {
      const b = req.body || {};
      const subjectId = parseInt(b.subjectId, 10);
      if (!subjectId || !String(b.title || '').trim()) {
        return res.status(400).json({ error: true, message: 'subjectId and title are required' });
      }
      if (!(await canActorAccessSubject(req.actor, subjectId))) {
        return res.status(403).json({ error: true, message: 'Access denied to this subject' });
      }

      const file = req.file || null;
      const externalUrl = b.externalUrl ? String(b.externalUrl).trim() : null;
      if (!file && !externalUrl) {
        return res.status(400).json({ error: true, message: 'Attach a file (PDF/PPT/Image) or provide a video/external URL' });
      }

      const [ins] = await db.query(
        `INSERT INTO learning_materials
          (subject_id, unit_id, topic_id, material_type, title, description,
           file_name, stored_path, external_url, mime_type, file_size, exam_year,
           is_published, uploaded_by, uploaded_role)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          subjectId,
          b.unitId ? parseInt(b.unitId, 10) : null,
          b.topicId ? parseInt(b.topicId, 10) : null,
          b.materialType || 'notes',
          String(b.title).trim(),
          b.description || null,
          file ? file.originalname : null,
          file ? file.filename : null,
          externalUrl,
          file ? file.mimetype : null,
          file ? file.size : 0,
          b.examYear || null,
          req.actor.role === 'faculty' ? 0 : 1,
          req.actor.username,
          req.actor.role,
        ]
      );

      return res.json({ success: true, materialId: ins.insertId, isPublished: req.actor.role !== 'faculty' });
    } catch (err) {
      console.error('[learningAdminExtended/upload-material]', err);
      return res.status(500).json({ error: true, message: 'Failed to save study material' });
    }
  };

  if (req.headers['content-type']?.includes('multipart/form-data')) {
    if (!uploadMaterialMiddleware) {
      return res.status(503).json({ error: true, message: 'File upload service unavailable (multer missing)' });
    }
    return uploadMaterialMiddleware(req, res, (err) => {
      if (err) return res.status(400).json({ error: true, message: err.message });
      return handleBody();
    });
  }
  return handleBody();
});

router.patch('/cms/materials/:id/publish', requireLearningActor(['admin', 'itadmin']), async (req, res) => {
  try {
    const isPub = req.body?.isPublished ? 1 : 0;
    await db.query('UPDATE learning_materials SET is_published = ? WHERE id = ?', [isPub, req.params.id]);
    return res.json({ success: true, isPublished: Boolean(isPub) });
  } catch (err) {
    console.error('[learningAdminExtended/publish-material]', err);
    return res.status(500).json({ error: true, message: 'Failed to update material publish state' });
  }
});

router.delete('/cms/materials/:id', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const [[mat]] = await db.query('SELECT subject_id, stored_path FROM learning_materials WHERE id = ? LIMIT 1', [req.params.id]);
    if (!mat) return res.status(404).json({ error: true, message: 'Material not found' });
    if (!(await canActorAccessSubject(req.actor, mat.subject_id))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    await db.query('DELETE FROM learning_materials WHERE id = ?', [req.params.id]);
    if (mat.stored_path) {
      const p = path.resolve(MATERIALS_UPLOAD_DIR, path.basename(mat.stored_path));
      if (p.startsWith(MATERIALS_UPLOAD_DIR) && fs.existsSync(p)) {
        fs.unlink(p, () => {});
      }
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('[learningAdminExtended/delete-material]', err);
    return res.status(500).json({ error: true, message: 'Failed to delete material' });
  }
});

// ==================== 4. ASSIGNMENTS CRUD ====================

router.post('/cms/assignments', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const { subjectId, unitId, topicId, title, description, difficulty = 'Medium', maxMarks = 10, dueLabel, starterNotes } = req.body || {};
    if (!subjectId || !title || !description) {
      return res.status(400).json({ error: true, message: 'subjectId, title, and description are required' });
    }
    if (!(await canActorAccessSubject(req.actor, Number(subjectId)))) {
      return res.status(403).json({ error: true, message: 'Access denied' });
    }
    const pub = req.actor.role === 'faculty' ? 'draft' : 'published';
    const [ins] = await db.query(
      `INSERT INTO learning_assignments
        (subject_id, unit_id, topic_id, title, description, difficulty, max_marks, due_label, starter_notes, publish_status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [Number(subjectId), unitId || null, topicId || null, title, description, difficulty, Number(maxMarks || 10), dueLabel || null, starterNotes || null, pub, req.actor.username]
    );
    return res.json({ success: true, assignmentId: ins.insertId, publishStatus: pub });
  } catch (err) {
    console.error('[learningAdminExtended/add-assignment]', err);
    return res.status(500).json({ error: true, message: 'Failed to add assignment' });
  }
});

// ==================== 5. STUDENT PROGRESS & ANALYTICS EXPORT ====================

router.get('/admin/student-progress', requireLearningActor(['faculty', 'admin', 'itadmin']), async (req, res) => {
  try {
    const [students] = await db.query(
      `SELECT p.student_roll AS studentRoll,
              MAX(s.full_name) AS fullName,
              MAX(s.department) AS department,
              MAX(s.year) AS year,
              MAX(s.semester) AS semester,
              COUNT(DISTINCT p.subject_id) AS subjectsStarted,
              SUM(CASE WHEN p.is_read = 1 THEN 1 ELSE 0 END) AS topicsRead,
              SUM(CASE WHEN p.is_mastered = 1 THEN 1 ELSE 0 END) AS topicsMastered,
              ROUND(AVG(p.assessment_best_pct), 1) AS avgAssessmentPct,
              COALESCE(SUM(p.time_spent_sec), 0) AS totalTimeSpentSec,
              MAX(p.last_studied_at) AS lastStudiedAt
       FROM learning_student_progress p
       LEFT JOIN students s ON s.roll_number = p.student_roll
       GROUP BY p.student_roll
       ORDER BY lastStudiedAt DESC
       LIMIT 200`
    );

    return res.json({ students });
  } catch (err) {
    console.error('[learningAdminExtended/student-progress]', err);
    return res.status(500).json({ error: true, message: 'Failed to load student progress analytics' });
  }
});

router.get('/admin/analytics/export', requireLearningActor(['admin', 'itadmin']), async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.student_roll,
              COALESCE(s.full_name, '') AS full_name,
              COALESCE(s.department, '') AS department,
              COALESCE(s.year, '') AS year,
              COALESCE(s.semester, '') AS semester,
              COUNT(DISTINCT p.subject_id) AS subjects_started,
              SUM(CASE WHEN p.is_read = 1 THEN 1 ELSE 0 END) AS topics_read,
              SUM(CASE WHEN p.is_mastered = 1 THEN 1 ELSE 0 END) AS topics_mastered,
              ROUND(COALESCE(AVG(p.assessment_best_pct), 0), 1) AS avg_assessment_pct,
              ROUND(COALESCE(SUM(p.time_spent_sec), 0) / 60, 1) AS minutes_spent,
              MAX(p.last_studied_at) AS last_studied_at
       FROM learning_student_progress p
       LEFT JOIN students s ON s.roll_number = p.student_roll
       GROUP BY p.student_roll, s.full_name, s.department, s.year, s.semester
       ORDER BY topics_mastered DESC, topics_read DESC`
    );

    const header = 'Roll Number,Full Name,Department,Year,Semester,Subjects Started,Topics Read,Topics Mastered,Avg Assessment %,Minutes Spent,Last Studied';
    const csvLines = rows.map((r) =>
      [
        r.student_roll,
        `"${String(r.full_name || '').replace(/"/g, '""')}"`,
        r.department,
        r.year,
        r.semester,
        r.subjects_started,
        r.topics_read,
        r.topics_mastered,
        r.avg_assessment_pct,
        r.minutes_spent,
        r.last_studied_at ? new Date(r.last_studied_at).toISOString() : '',
      ].join(',')
    );

    const csv = [header, ...csvLines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="gnits-learning-analytics.csv"');
    return res.send(csv);
  } catch (err) {
    console.error('[learningAdminExtended/export]', err);
    return res.status(500).json({ error: true, message: 'Failed to export analytics' });
  }
});

module.exports = router;
