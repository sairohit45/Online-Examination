/**
 * backend/routes/learning.js
 * Public & Student Learning Hub REST API (/api/learning/*).
 */
'use strict';

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const {
  optionalStudentAuth,
  requireStudentAuth,
  stripInternalAuditFields,
} = require('../middleware/learningAuth');
const { executeSingleInput, evaluateCodingProblem } = require('../services/learningExecutionBridge');
const { enrichTopicPayload } = require('../services/topicKnowledgeEnricher');

function safeJsonParse(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

/**
 * GET /api/learning/hub
 * Main Learning Hub landing payload: categories with counts, popular subjects, labs,
 * and authenticated student continue-learning / recent / recommended / progress summary.
 */
router.get('/hub', optionalStudentAuth, async (req, res) => {
  try {
    const [categories] = await db.query(
      `SELECT browse_category AS category, COUNT(*) AS count
       FROM learning_subjects
       WHERE is_public = 1 AND publish_status = 'published'
       GROUP BY browse_category
       ORDER BY FIELD(browse_category,
         'Programming','Computer Science','Mathematics & Engineering',
         'AI & Data Science','Electronics & Engineering','Laboratory Learning',
         'Humanities & Management','Project & Seminar')`
    );

    const [popularSubjects] = await db.query(
      `SELECT s.id, s.slug, s.title, s.short_title, s.browse_category, s.subject_kind, s.introduction,
              (SELECT COUNT(*) FROM learning_units u WHERE u.subject_id = s.id) AS unit_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id) AS topic_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS enriched_count
       FROM learning_subjects s
       WHERE s.is_public = 1 AND s.publish_status = 'published' AND s.is_popular = 1
       ORDER BY s.display_order ASC
       LIMIT 16`
    );

    const [featuredLabs] = await db.query(
      `SELECT s.id, s.slug, s.title, s.short_title, s.introduction,
              (SELECT COUNT(*) FROM learning_lab_experiments e WHERE e.subject_id = s.id AND e.is_official_syllabus = 1) AS experiment_count
       FROM learning_subjects s
       WHERE s.is_public = 1 AND s.publish_status = 'published' AND s.subject_kind = 'lab'
       ORDER BY s.is_popular DESC, s.display_order ASC
       LIMIT 8`
    );

    const [[totals]] = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM learning_subjects WHERE is_public = 1 AND publish_status = 'published') AS totalSubjects,
        (SELECT COUNT(*) FROM learning_units) AS totalUnits,
        (SELECT COUNT(*) FROM learning_topics) AS totalTopics,
        (SELECT COUNT(*) FROM learning_topics WHERE has_full_content = 1) AS enrichedTopics,
        (SELECT COUNT(*) FROM learning_practice_questions WHERE publish_status = 'published') AS totalQuestions,
        (SELECT COUNT(*) FROM learning_coding_problems WHERE publish_status = 'published') AS totalCodingProblems,
        (SELECT COUNT(*) FROM learning_subjects WHERE subject_kind = 'lab') AS totalLabs`
    );

    let studentSections = null;
    if (req.student?.rollNumber) {
      const roll = req.student.rollNumber;
      const [recentTopics] = await db.query(
        `SELECT p.topic_id, p.is_read, p.is_practiced, p.is_assessed, p.is_mastered,
                p.last_studied_at, t.slug AS topic_slug, t.title AS topic_title,
                t.difficulty, s.slug AS subject_slug, s.title AS subject_title
         FROM learning_student_progress p
         INNER JOIN learning_topics t ON t.id = p.topic_id
         INNER JOIN learning_subjects s ON s.id = p.subject_id
         WHERE p.student_roll = ?
         ORDER BY p.last_studied_at DESC
         LIMIT 6`,
        [roll]
      );

      const [[progStats]] = await db.query(
        `SELECT
          COUNT(*) AS topicsStarted,
          SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) AS topicsRead,
          SUM(CASE WHEN is_practiced = 1 THEN 1 ELSE 0 END) AS topicsPracticed,
          SUM(CASE WHEN is_assessed = 1 THEN 1 ELSE 0 END) AS topicsAssessed,
          SUM(CASE WHEN is_mastered = 1 THEN 1 ELSE 0 END) AS topicsMastered,
          COUNT(DISTINCT subject_id) AS subjectsStarted
         FROM learning_student_progress
         WHERE student_roll = ?`,
        [roll]
      );

      const [[attemptStats]] = await db.query(
        `SELECT
          COUNT(*) AS totalAttempts,
          SUM(CASE WHEN attempt_mode IN ('mcq','topic_assessment') THEN 1 ELSE 0 END) AS mcqAttempts,
          SUM(CASE WHEN attempt_mode IN ('mcq','topic_assessment') AND is_correct = 1 THEN 1 ELSE 0 END) AS mcqCorrect,
          COUNT(DISTINCT CASE WHEN attempt_mode = 'coding' AND is_correct = 1 THEN coding_problem_id END) AS codingSolved
         FROM learning_practice_attempts
         WHERE student_roll = ?`,
        [roll]
      );

      const [recommended] = await db.query(
        `SELECT t.slug AS topic_slug, t.title AS topic_title, t.difficulty, t.estimated_read_mins,
                s.slug AS subject_slug, s.title AS subject_title
         FROM learning_topics t
         INNER JOIN learning_subjects s ON s.id = t.subject_id
         LEFT JOIN learning_student_progress p ON p.topic_id = t.id AND p.student_roll = ?
         WHERE t.has_full_content = 1 AND (p.id IS NULL OR p.is_mastered = 0)
         ORDER BY COALESCE(p.assessment_best_pct, 100) ASC, s.is_popular DESC, t.id ASC
         LIMIT 6`,
        [roll]
      );

      const [[studyStats]] = await db.query(
        'SELECT COALESCE(SUM(seconds_spent), 0) AS totalTimeSpentSec FROM learning_study_sessions WHERE student_roll = ?',
        [roll]
      ).catch(() => [[{ totalTimeSpentSec: 0 }]]);

      const [recentlyViewedSubjects] = await db.query(
        `SELECT s.id, s.slug, s.title, s.short_title, s.browse_category, s.subject_kind,
                v.last_viewed_at AS lastViewedAt,
                (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.publish_status = 'published') AS topicCount,
                (SELECT COUNT(*) FROM learning_student_progress p WHERE p.subject_id = s.id AND p.student_roll = ? AND p.is_read = 1) AS readCount
         FROM learning_subject_views v
         INNER JOIN learning_subjects s ON s.id = v.subject_id
         WHERE v.student_roll = ?
         ORDER BY v.last_viewed_at DESC
         LIMIT 6`,
        [roll, roll]
      ).catch(() => [[]]);

      studentSections = {
        continueLearning: recentTopics[0] || null,
        recentTopics,
        recentlyViewedSubjects,
        recommendedTopics: recommended,
        summary: {
          subjectsStarted: Number(progStats?.subjectsStarted || 0),
          topicsRead: Number(progStats?.topicsRead || 0),
          topicsPracticed: Number(progStats?.topicsPracticed || 0),
          topicsAssessed: Number(progStats?.topicsAssessed || 0),
          topicsMastered: Number(progStats?.topicsMastered || 0),
          mcqAccuracyPct:
            Number(attemptStats?.mcqAttempts || 0) > 0
              ? Math.round((Number(attemptStats.mcqCorrect) / Number(attemptStats.mcqAttempts)) * 100)
              : 0,
          codingSolved: Number(attemptStats?.codingSolved || 0),
          totalTimeSpentSec: Number(studyStats?.totalTimeSpentSec || 0),
        },
      };
    } else {
      const [recommendedPublic] = await db.query(
        `SELECT t.slug AS topic_slug, t.title AS topic_title, t.difficulty, t.estimated_read_mins,
                s.slug AS subject_slug, s.title AS subject_title
         FROM learning_topics t
         INNER JOIN learning_subjects s ON s.id = t.subject_id
         WHERE t.has_full_content = 1
         ORDER BY s.is_popular DESC, t.display_order ASC
         LIMIT 6`
      );
      studentSections = {
        continueLearning: null,
        recentTopics: [],
        recentlyViewedSubjects: [],
        recommendedTopics: recommendedPublic,
        summary: null,
      };
    }

    const [recentMaterials] = await db.query(
      `SELECT m.id, m.material_type AS materialType, m.title, m.external_url AS externalUrl,
              m.file_name AS fileName, m.created_at AS createdAt,
              s.slug AS subjectSlug, s.title AS subjectTitle,
              t.slug AS topicSlug, t.title AS topicTitle
       FROM learning_materials m
       INNER JOIN learning_subjects s ON s.id = m.subject_id
       LEFT JOIN learning_topics t ON t.id = m.topic_id
       WHERE m.is_published = 1
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 8`
    ).catch(() => [[]]);

    res.json(
      stripInternalAuditFields({
        categories,
        popularSubjects,
        featuredLabs,
        totals,
        recentMaterials: recentMaterials.map((m) => ({
          ...m,
          downloadUrl: m.externalUrl || `/api/learning/materials/${m.id}/download`,
        })),
        studentSections,
      })
    );
  } catch (err) {
    console.error('[learning/hub]', err);
    res.status(500).json({ error: true, message: 'Failed to load Learning Hub overview' });
  }
});

/**
 * GET /api/learning/subjects
 * Paginated dynamic subject directory across all 143 canonical syllabus subjects.
 */
router.get('/subjects', optionalStudentAuth, async (req, res) => {
  try {
    const category = String(req.query.category || '').trim();
    const q = String(req.query.q || '').trim();
    const kind = String(req.query.kind || '').trim();
    const popularOnly = req.query.popular === 'true' || req.query.popular === '1';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || '48'), 10) || 48));
    const offset = (page - 1) * limit;

    const where = [`s.is_public = 1`, `s.publish_status = 'published'`];
    const params = [];

    if (category && category !== 'All') {
      where.push(`s.browse_category = ?`);
      params.push(category);
    }
    if (kind) {
      where.push(`s.subject_kind = ?`);
      params.push(kind);
    }
    if (popularOnly) {
      where.push(`s.is_popular = 1`);
    }
    if (q) {
      where.push(`(LOWER(s.title) LIKE ? OR LOWER(s.short_title) LIKE ? OR LOWER(COALESCE(s.introduction, '')) LIKE ?)`);
      const like = `%${q.toLowerCase()}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await db.query(`SELECT COUNT(*) AS total FROM learning_subjects s WHERE ${whereSql}`, params);

    const [rows] = await db.query(
      `SELECT s.id, s.slug, s.title, s.short_title, s.browse_category, s.subject_kind,
              s.introduction, s.is_popular,
              (SELECT COUNT(*) FROM learning_units u WHERE u.subject_id = s.id) AS unit_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id) AS topic_count,
              (SELECT COUNT(*) FROM learning_topics t WHERE t.subject_id = s.id AND t.has_full_content = 1) AS enriched_count,
              (SELECT COUNT(*) FROM learning_practice_questions q WHERE q.subject_id = s.id AND q.publish_status = 'published') AS question_count,
              (SELECT COUNT(*) FROM learning_coding_problems cp WHERE cp.subject_id = s.id AND cp.publish_status = 'published') AS coding_count
       FROM learning_subjects s
       WHERE ${whereSql}
       ORDER BY s.is_popular DESC, s.display_order ASC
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
      return {
        ...r,
        studentReadCount: Number(p?.read_count || 0),
        studentMasteredCount: Number(p?.mastered_count || 0),
      };
    });

    res.json(
      stripInternalAuditFields({
        items,
        total: Number(countRow?.total || 0),
        page,
        limit,
        totalPages: Math.max(1, Math.ceil((countRow?.total || 0) / limit)),
      })
    );
  } catch (err) {
    console.error('[learning/subjects]', err);
    res.status(500).json({ error: true, message: 'Failed to load subject catalogue' });
  }
});

/**
 * GET /api/learning/subjects/:slug
 * Complete Subject Workspace: Overview, Unit -> Topic -> Subtopic tree, examples,
 * practice counts, lab experiments, and student progress per topic.
 */
router.get('/subjects/:slug', optionalStudentAuth, async (req, res) => {
  try {
    const [subjRows] = await db.query(
      `SELECT id, slug, title, short_title, browse_category, subject_kind,
              introduction, overview, what_you_will_learn, prerequisites, important_concepts, is_popular
       FROM learning_subjects
       WHERE slug = ? AND is_public = 1 AND publish_status = 'published'
       LIMIT 1`,
      [req.params.slug]
    );

    if (!subjRows.length) {
      return res.status(404).json({ error: true, message: 'Subject not found' });
    }

    const rawSubj = subjRows[0];
    const subject = {
      ...rawSubj,
      what_you_will_learn: safeJsonParse(rawSubj.what_you_will_learn, []),
      prerequisites: safeJsonParse(rawSubj.prerequisites, []),
      important_concepts: safeJsonParse(rawSubj.important_concepts, []),
    };

    const [units] = await db.query(
      `SELECT id, unit_number, slug, title, summary, approx_hours, is_lab_unit, display_order
       FROM learning_units
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY display_order ASC, unit_number ASC`,
      [subject.id]
    );

    const [topics] = await db.query(
      `SELECT id, unit_id, slug, title, difficulty, estimated_read_mins,
              is_official_syllabus, syllabus_status, has_full_content,
              has_code_examples, has_practice, has_mcq, has_coding_problems, has_lab_exercises,
              display_order
       FROM learning_topics
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY display_order ASC, id ASC`,
      [subject.id]
    );

    const topicIds = topics.map((t) => t.id);
    let subtopicsByTopic = new Map();
    if (topicIds.length > 0) {
      const [subRows] = await db.query(
        `SELECT id, topic_id, slug, title, content_origin, display_order
         FROM learning_subtopics
         WHERE topic_id IN (?)
         ORDER BY display_order ASC`,
        [topicIds]
      );
      subRows.forEach((sr) => {
        if (!subtopicsByTopic.has(sr.topic_id)) subtopicsByTopic.set(sr.topic_id, []);
        subtopicsByTopic.get(sr.topic_id).push(sr);
      });
    }

    let progressByTopic = new Map();
    let bookmarkedTopicIds = new Set();
    if (req.student?.rollNumber) {
      const [pRows] = await db.query(
        `SELECT topic_id, is_read, is_practiced, is_assessed, is_mastered, assessment_best_pct
         FROM learning_student_progress
         WHERE student_roll = ? AND subject_id = ?`,
        [req.student.rollNumber, subject.id]
      );
      progressByTopic = new Map(pRows.map((p) => [p.topic_id, p]));

      const [bRows] = await db.query(
        'SELECT topic_id FROM learning_bookmarks WHERE student_roll = ? AND subject_id = ?',
        [req.student.rollNumber, subject.id]
      );
      bookmarkedTopicIds = new Set(bRows.map((b) => b.topic_id));
    }

    const topicsByUnit = new Map();
    topics.forEach((t) => {
      const p = progressByTopic.get(t.id);
      const enriched = {
        ...t,
        subtopics: subtopicsByTopic.get(t.id) || [],
        progress: p
          ? {
              isRead: Boolean(p.is_read),
              isPracticed: Boolean(p.is_practiced),
              isAssessed: Boolean(p.is_assessed),
              isMastered: Boolean(p.is_mastered),
              bestPct: p.assessment_best_pct !== null ? Number(p.assessment_best_pct) : null,
            }
          : null,
        isBookmarked: bookmarkedTopicIds.has(t.id),
      };
      if (!topicsByUnit.has(t.unit_id)) topicsByUnit.set(t.unit_id, []);
      topicsByUnit.get(t.unit_id).push(enriched);
    });

    const structuredUnits = units.map((u) => ({
      ...u,
      topics: topicsByUnit.get(u.id) || [],
    }));

    const [[practiceCounts]] = await db.query(
      `SELECT
        SUM(CASE WHEN question_type = 'mcq' THEN 1 ELSE 0 END) AS mcqCount,
        SUM(CASE WHEN question_type = 'short_answer' THEN 1 ELSE 0 END) AS shortCount,
        SUM(CASE WHEN question_type = 'long_answer' THEN 1 ELSE 0 END) AS longCount,
        SUM(CASE WHEN question_type = 'numerical' THEN 1 ELSE 0 END) AS numericalCount,
        SUM(CASE WHEN question_type = 'interview' THEN 1 ELSE 0 END) AS interviewCount
       FROM learning_practice_questions
       WHERE subject_id = ? AND publish_status = 'published'`,
      [subject.id]
    );

    const [codingProblems] = await db.query(
      `SELECT id, slug, title, difficulty, execution_engine, ml_domain
       FROM learning_coding_problems
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY id ASC`,
      [subject.id]
    );

    const [labExperiments] = await db.query(
      `SELECT id, experiment_number, title, is_official_syllabus, objective, code_language
       FROM learning_lab_experiments
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY is_official_syllabus DESC, display_order ASC`,
      [subject.id]
    );

    const [relatedSubjects] = await db.query(
      `SELECT id, slug, title, short_title, browse_category, subject_kind
       FROM learning_subjects
       WHERE browse_category = ? AND id != ? AND is_public = 1 AND publish_status = 'published'
       ORDER BY is_popular DESC, display_order ASC
       LIMIT 6`,
      [subject.browse_category, subject.id]
    );

    const [offerings] = await db.query(
      `SELECT d.code AS departmentCode, d.name AS departmentName,
              y.year_number AS yearNumber, y.roman_label AS yearLabel,
              sem.semester_number AS semesterNumber, sem.year_sem_code AS semesterCode, sem.label AS semesterLabel,
              o.subject_code AS courseCode, o.course_group AS courseGroup,
              o.is_elective AS isElective, o.elective_bucket AS electiveBucket, o.credits
       FROM learning_subject_offerings o
       INNER JOIN learning_departments d ON d.id = o.department_id
       INNER JOIN learning_semesters sem ON sem.id = o.semester_id
       INNER JOIN learning_academic_years y ON y.id = sem.academic_year_id
       WHERE o.subject_id = ? AND o.is_active = 1
       ORDER BY d.display_order ASC, sem.semester_number ASC`,
      [subject.id]
    ).catch(() => [[]]);

    const [materials] = await db.query(
      `SELECT m.id, m.material_type AS materialType, m.title, m.description, m.file_name AS fileName,
              m.external_url AS externalUrl, m.exam_year AS examYear, m.download_count AS downloadCount,
              m.created_at AS createdAt, u.unit_number AS unitNumber, t.slug AS topicSlug, t.title AS topicTitle
       FROM learning_materials m
       LEFT JOIN learning_units u ON u.id = m.unit_id
       LEFT JOIN learning_topics t ON t.id = m.topic_id
       WHERE m.subject_id = ? AND m.is_published = 1
       ORDER BY m.created_at DESC`,
      [subject.id]
    ).catch(() => [[]]);

    const [[assignCountRow]] = await db.query(
      `SELECT COUNT(*) AS cnt FROM learning_assignments WHERE subject_id = ? AND publish_status = 'published'`,
      [subject.id]
    ).catch(() => [[{ cnt: 0 }]]);

    res.json(
      stripInternalAuditFields({
        subject,
        offerings: offerings.map((o) => ({ ...o, isElective: Boolean(o.isElective) })),
        materials: materials.map((m) => ({
          ...m,
          downloadUrl: m.externalUrl || `/api/learning/materials/${m.id}/download`,
        })),
        materialCounts: {
          notesCount: materials.filter((m) => m.materialType === 'notes' || m.materialType === 'pdf').length,
          pptCount: materials.filter((m) => m.materialType === 'ppt').length,
          videoCount: materials.filter((m) => m.materialType === 'video').length,
          previousPaperCount: materials.filter((m) => m.materialType === 'previous_paper').length,
          assignmentsCount: Number(assignCountRow?.cnt || 0),
        },
        units: structuredUnits,
        practiceCounts: {
          mcqCount: Number(practiceCounts?.mcqCount || 0),
          shortCount: Number(practiceCounts?.shortCount || 0),
          longCount: Number(practiceCounts?.longCount || 0),
          numericalCount: Number(practiceCounts?.numericalCount || 0),
          interviewCount: Number(practiceCounts?.interviewCount || 0),
        },
        codingProblems,
        labExperiments,
        relatedSubjects,
      })
    );
  } catch (err) {
    console.error('[learning/subjects/:slug]', err);
    res.status(500).json({ error: true, message: 'Failed to load subject details' });
  }
});

/**
 * GET /api/learning/topics/:topicSlug
 * Full GeeksforGeeks-style 3-column topic payload:
 * - Left sidebar tree (all subject units -> topics -> subtopics)
 * - Center 25-section structured content + examples + inline practice preview + coding links
 * - Prev/next topic navigation + related topics + student progress
 */
router.get('/topics/:topicSlug', optionalStudentAuth, async (req, res) => {
  try {
    const [topicRows] = await db.query(
      `SELECT t.*, s.slug AS subject_slug, s.title AS subject_title, s.browse_category, s.subject_kind,
              u.unit_number, u.slug AS unit_slug, u.title AS unit_title, u.summary AS unit_summary
       FROM learning_topics t
       INNER JOIN learning_subjects s ON s.id = t.subject_id
       INNER JOIN learning_units u ON u.id = t.unit_id
       WHERE t.slug = ? AND t.publish_status = 'published'
       LIMIT 1`,
      [req.params.topicSlug]
    );

    if (!topicRows.length) {
      return res.status(404).json({ error: true, message: 'Topic not found' });
    }
    const topic = topicRows[0];

    const [contentRows] = await db.query(
      `SELECT * FROM learning_content
       WHERE topic_id = ? AND content_status = 'published'
       ORDER BY version DESC
       LIMIT 1`,
      [topic.id]
    );

    const rawContent = contentRows[0] || null;
    const content = rawContent
      ? {
          id: rawContent.id,
          version: rawContent.version,
          introduction: rawContent.introduction,
          learningObjectives: safeJsonParse(rawContent.learning_objectives, []),
          prerequisites: safeJsonParse(rawContent.prerequisites, []),
          detailedExplanation: rawContent.detailed_explanation,
          importantDefinitions: safeJsonParse(rawContent.important_definitions, []),
          keyConcepts: safeJsonParse(rawContent.key_concepts, []),
          stepByStepExplanation: rawContent.step_by_step_explanation,
          diagramSpecs: safeJsonParse(rawContent.diagram_specs, []),
          realWorldApplications: safeJsonParse(rawContent.real_world_applications, []),
          commonMistakes: safeJsonParse(rawContent.common_mistakes, []),
          importantPoints: safeJsonParse(rawContent.important_points, []),
          advantages: safeJsonParse(rawContent.advantages, []),
          disadvantages: safeJsonParse(rawContent.disadvantages, []),
          importantExamQuestions: safeJsonParse(rawContent.important_exam_questions, []),
          previousExamQuestions: safeJsonParse(rawContent.previous_exam_questions, []),
          revisionNotes: rawContent.revision_notes,
          summary: rawContent.summary,
        }
      : null;

    const [subtopics] = await db.query(
      'SELECT id, slug, title, content_origin FROM learning_subtopics WHERE topic_id = ? ORDER BY display_order ASC',
      [topic.id]
    );

    const [examples] = await db.query(
      `SELECT id, example_type, title, problem_statement, solution_steps,
              code_language, code_snippet, expected_output, code_explanation, table_sample_data
       FROM learning_examples
       WHERE topic_id = ?
       ORDER BY display_order ASC, id ASC`,
      [topic.id]
    );

    const [resources] = await db.query(
      `SELECT id, resource_type, title, file_url_or_path, alt_text, caption
       FROM learning_resources
       WHERE is_public = 1 AND (topic_id = ? OR (subject_id = ? AND topic_id IS NULL))
       ORDER BY id ASC`,
      [topic.id, topic.subject_id]
    );

    // Practice preview + interview Q&As for inline display on the topic page
    const [practicePreview] = await db.query(
      `SELECT id, question_type, difficulty, marks, question_text, model_answer, step_by_step_solution
       FROM learning_practice_questions
       WHERE topic_id = ? AND publish_status = 'published'
       ORDER BY question_type ASC, id ASC
       LIMIT 20`,
      [topic.id]
    );

    const mcqIds = practicePreview.filter((q) => q.question_type === 'mcq').map((q) => q.id);
    let optionsByQ = new Map();
    if (mcqIds.length > 0) {
      // Never send is_correct on read before student submits attempt
      const [optRows] = await db.query(
        `SELECT question_id, option_index, option_text
         FROM learning_question_options
         WHERE question_id IN (?)
         ORDER BY option_index ASC`,
        [mcqIds]
      );
      optRows.forEach((o) => {
        if (!optionsByQ.has(o.question_id)) optionsByQ.set(o.question_id, []);
        optionsByQ.get(o.question_id).push({ optionIndex: o.option_index, optionText: o.option_text });
      });
    }

    const formattedPractice = practicePreview.map((q) => ({
      ...q,
      options: optionsByQ.get(q.id) || [],
    }));

    const [codingProblems] = await db.query(
      `SELECT id, slug, title, difficulty, execution_engine, ml_domain,
              problem_description, input_format, output_format, constraints_text,
              sample_input, sample_output, example_explanation, starter_code_json, supported_languages
       FROM learning_coding_problems
       WHERE topic_id = ? AND publish_status = 'published'
       ORDER BY id ASC`,
      [topic.id]
    );

    // Full left-sidebar navigation tree for this subject
    const [sidebarUnits] = await db.query(
      `SELECT id, unit_number, slug, title, approx_hours, display_order
       FROM learning_units
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY display_order ASC`,
      [topic.subject_id]
    );
    const [sidebarTopics] = await db.query(
      `SELECT id, unit_id, slug, title, has_full_content, display_order
       FROM learning_topics
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY display_order ASC, id ASC`,
      [topic.subject_id]
    );

    const sidebarTopicMap = new Map();
    sidebarTopics.forEach((st) => {
      if (!sidebarTopicMap.has(st.unit_id)) sidebarTopicMap.set(st.unit_id, []);
      sidebarTopicMap.get(st.unit_id).push(st);
    });

    const sidebarTree = sidebarUnits.map((u) => ({
      ...u,
      topics: sidebarTopicMap.get(u.id) || [],
    }));

    // Previous / Next topics + Related topics
    let prevTopic = null;
    let nextTopic = null;
    if (topic.prev_topic_id) {
      const [pRows] = await db.query('SELECT id, slug, title FROM learning_topics WHERE id = ? LIMIT 1', [
        topic.prev_topic_id,
      ]);
      prevTopic = pRows[0] || null;
    }
    if (topic.next_topic_id) {
      const [nRows] = await db.query('SELECT id, slug, title FROM learning_topics WHERE id = ? LIMIT 1', [
        topic.next_topic_id,
      ]);
      nextTopic = nRows[0] || null;
    }

    const [relatedTopics] = await db.query(
      `SELECT slug, title, difficulty
       FROM learning_topics
       WHERE subject_id = ? AND id != ? AND publish_status = 'published'
       ORDER BY (unit_id = ?) DESC, has_full_content DESC, display_order ASC
       LIMIT 6`,
      [topic.subject_id, topic.id, topic.unit_id]
    );

    let labExperiment = null;
    if (topic.subject_kind === 'lab' || topic.has_lab_exercises) {
      const [labRows] = await db.query(
        `SELECT id, experiment_number, title, is_official_syllabus, objective, theory,
                required_tools, procedure_steps, implementation_code, code_language,
                expected_output, viva_questions
         FROM learning_lab_experiments
         WHERE topic_id = ? AND publish_status = 'published'
         LIMIT 1`,
        [topic.id]
      );
      if (labRows.length) {
        const l = labRows[0];
        labExperiment = {
          ...l,
          required_tools: safeJsonParse(l.required_tools, []),
          procedure_steps: safeJsonParse(l.procedure_steps, []),
          viva_questions: safeJsonParse(l.viva_questions, []),
        };
      }
    }

    // Track last visited timestamp safely for signed-in student (without claiming READ/MASTERED)
    let studentState = { isRead: false, isPracticed: false, isAssessed: false, isMastered: false, isBookmarked: false };
    if (req.student?.rollNumber) {
      const roll = req.student.rollNumber;
      await db.query(
        `INSERT INTO learning_student_progress (student_roll, student_id, subject_id, topic_id)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE last_studied_at = CURRENT_TIMESTAMP`,
        [roll, req.student.id || null, topic.subject_id, topic.id]
      );
      const [[pRow]] = await db.query(
        `SELECT is_read, is_practiced, is_assessed, is_mastered, read_scroll_pct, assessment_best_pct
         FROM learning_student_progress WHERE student_roll = ? AND topic_id = ? LIMIT 1`,
        [roll, topic.id]
      );
      const [[bRow]] = await db.query(
        'SELECT id FROM learning_bookmarks WHERE student_roll = ? AND topic_id = ? LIMIT 1',
        [roll, topic.id]
      );
      studentState = {
        isRead: Boolean(pRow?.is_read),
        isPracticed: Boolean(pRow?.is_practiced),
        isAssessed: Boolean(pRow?.is_assessed),
        isMastered: Boolean(pRow?.is_mastered),
        readScrollPct: Number(pRow?.read_scroll_pct || 0),
        assessmentBestPct: pRow?.assessment_best_pct !== null && pRow?.assessment_best_pct !== undefined ? Number(pRow.assessment_best_pct) : null,
        isBookmarked: Boolean(bRow),
      };
    }

    const [topicOfferings] = await db.query(
      `SELECT d.code AS departmentCode, sem.year_sem_code AS semesterCode, o.subject_code AS courseCode,
              o.is_elective AS isElective
       FROM learning_subject_offerings o
       INNER JOIN learning_departments d ON d.id = o.department_id
       INNER JOIN learning_semesters sem ON sem.id = o.semester_id
       WHERE o.subject_id = ? AND o.is_active = 1
       ORDER BY d.display_order ASC, sem.semester_number ASC`,
      [topic.subject_id]
    ).catch(() => [[]]);

    const [topicMaterials] = await db.query(
      `SELECT id, material_type AS materialType, title, description, file_name AS fileName,
              external_url AS externalUrl, exam_year AS examYear, download_count AS downloadCount
       FROM learning_materials
       WHERE is_published = 1 AND (topic_id = ? OR (subject_id = ? AND topic_id IS NULL))
       ORDER BY (topic_id = ?) DESC, created_at DESC`,
      [topic.id, topic.subject_id, topic.id]
    ).catch(() => [[]]);

    const [topicAssignments] = await db.query(
      `SELECT id, title, description, difficulty, max_marks AS maxMarks, due_label AS dueLabel
       FROM learning_assignments
       WHERE publish_status = 'published' AND (topic_id = ? OR (subject_id = ? AND topic_id IS NULL))
       ORDER BY id DESC LIMIT 6`,
      [topic.id, topic.subject_id]
    ).catch(() => [[]]);

    const parsedExamples = examples.map((ex) => ({
      ...ex,
      table_sample_data: safeJsonParse(ex.table_sample_data, null),
    }));

    const enriched = enrichTopicPayload({
      topic,
      content,
      subtopics,
      examples: parsedExamples,
      practiceQuestions: formattedPractice,
    });

    res.json(
      stripInternalAuditFields({
        topic,
        content: enriched.content,
        subtopics,
        subtopicGuides: enriched.subtopicGuides,
        offerings: topicOfferings.map((o) => ({ ...o, isElective: Boolean(o.isElective) })),
        materials: topicMaterials.map((m) => ({
          ...m,
          downloadUrl: m.externalUrl || `/api/learning/materials/${m.id}/download`,
        })),
        assignments: topicAssignments,
        examples: enriched.examples,
        resources,
        practiceQuestions: enriched.practiceQuestions,
        codingProblems: codingProblems.map((cp) => ({
          ...cp,
          starter_code_json: safeJsonParse(cp.starter_code_json, {}),
          supported_languages: safeJsonParse(cp.supported_languages, ['python']),
        })),
        labExperiment,
        sidebarTree,
        prevTopic,
        nextTopic,
        relatedTopics,
        studentState,
      })
    );
  } catch (err) {
    console.error('[learning/topics/:topicSlug]', err);
    res.status(500).json({ error: true, message: 'Failed to load topic content' });
  }
});

/**
 * GET /api/learning/practice
 * Lists available MCQs / Written Practice / Interview questions by subject slug or topic slug.
 */
router.get('/practice', async (req, res) => {
  try {
    const subjectSlug = String(req.query.subject || '').trim();
    const topicSlug = String(req.query.topic || '').trim();
    const qType = String(req.query.type || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
    const offset = (page - 1) * limit;

    const where = [`q.publish_status = 'published'`];
    const params = [];

    if (subjectSlug) {
      where.push(`s.slug = ?`);
      params.push(subjectSlug);
    }
    if (topicSlug) {
      where.push(`t.slug = ?`);
      params.push(topicSlug);
    }
    if (qType) {
      where.push(`q.question_type = ?`);
      params.push(qType);
    }
    if (difficulty) {
      where.push(`q.difficulty = ?`);
      params.push(difficulty);
    }

    const whereSql = where.join(' AND ');
    const [[cntRow]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM learning_practice_questions q
       INNER JOIN learning_subjects s ON s.id = q.subject_id
       INNER JOIN learning_topics t ON t.id = q.topic_id
       WHERE ${whereSql}`,
      params
    );

    const [rows] = await db.query(
      `SELECT q.id, q.question_type, q.difficulty, q.marks, q.question_text,
              q.model_answer, q.step_by_step_solution,
              s.slug AS subject_slug, s.title AS subject_title,
              t.slug AS topic_slug, t.title AS topic_title, t.id AS topic_id, s.id AS subject_id
       FROM learning_practice_questions q
       INNER JOIN learning_subjects s ON s.id = q.subject_id
       INNER JOIN learning_topics t ON t.id = q.topic_id
       WHERE ${whereSql}
       ORDER BY q.id ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const mcqIds = rows.filter((r) => r.question_type === 'mcq').map((r) => r.id);
    let optionsByQ = new Map();
    if (mcqIds.length > 0) {
      const [optRows] = await db.query(
        `SELECT question_id, option_index, option_text
         FROM learning_question_options
         WHERE question_id IN (?)
         ORDER BY option_index ASC`,
        [mcqIds]
      );
      optRows.forEach((o) => {
        if (!optionsByQ.has(o.question_id)) optionsByQ.set(o.question_id, []);
        optionsByQ.get(o.question_id).push({ optionIndex: o.option_index, optionText: o.option_text });
      });
    }

    res.json(
      stripInternalAuditFields({
        items: rows.map((r) => ({ ...r, options: optionsByQ.get(r.id) || [] })),
        total: Number(cntRow?.total || 0),
        page,
        limit,
      })
    );
  } catch (err) {
    console.error('[learning/practice]', err);
    res.status(500).json({ error: true, message: 'Failed to load practice questions' });
  }
});

/**
 * GET /api/learning/labs
 * All 27 laboratory subjects directory.
 */
router.get('/labs', async (_req, res) => {
  try {
    const [labs] = await db.query(
      `SELECT s.id, s.slug, s.title, s.short_title, s.introduction,
              (SELECT COUNT(*) FROM learning_lab_experiments e WHERE e.subject_id = s.id AND e.is_official_syllabus = 1) AS official_count,
              (SELECT COUNT(*) FROM learning_lab_experiments e WHERE e.subject_id = s.id AND e.is_official_syllabus = 0) AS additional_count
       FROM learning_subjects s
       WHERE s.subject_kind = 'lab' AND s.is_public = 1 AND s.publish_status = 'published'
       ORDER BY s.display_order ASC`
    );
    res.json(stripInternalAuditFields({ labs }));
  } catch (err) {
    console.error('[learning/labs]', err);
    res.status(500).json({ error: true, message: 'Failed to load laboratories directory' });
  }
});

/**
 * GET /api/learning/labs/:subjectSlug
 * Laboratory Workbench details separating Official Syllabus Experiments from Additional Practice.
 */
router.get('/labs/:subjectSlug', async (req, res) => {
  try {
    const [subjRows] = await db.query(
      `SELECT id, slug, title, short_title, introduction, overview
       FROM learning_subjects
       WHERE slug = ? AND is_public = 1 AND publish_status = 'published'
       LIMIT 1`,
      [req.params.subjectSlug]
    );
    if (!subjRows.length) {
      return res.status(404).json({ error: true, message: 'Laboratory subject not found' });
    }
    const subject = subjRows[0];

    const [expts] = await db.query(
      `SELECT id, experiment_number, title, is_official_syllabus, objective, theory,
              required_tools, procedure_steps, implementation_code, code_language,
              expected_output, viva_questions, topic_id
       FROM learning_lab_experiments
       WHERE subject_id = ? AND publish_status = 'published'
       ORDER BY is_official_syllabus DESC, display_order ASC, id ASC`,
      [subject.id]
    );

    const formatted = expts.map((e) => ({
      ...e,
      isOfficialSyllabus: Boolean(e.is_official_syllabus),
      requiredTools: safeJsonParse(e.required_tools, []),
      procedureSteps: safeJsonParse(e.procedure_steps, []),
      vivaQuestions: safeJsonParse(e.viva_questions, []),
    }));

    res.json(
      stripInternalAuditFields({
        subject,
        officialExperiments: formatted.filter((x) => x.isOfficialSyllabus),
        additionalPractice: formatted.filter((x) => !x.isOfficialSyllabus),
      })
    );
  } catch (err) {
    console.error('[learning/labs/:slug]', err);
    res.status(500).json({ error: true, message: 'Failed to load laboratory manual' });
  }
});

/**
 * GET /api/learning/coding
 * Lists all topic-linked coding challenges (Judge0 & ML Sandbox). Hidden test cases stripped!
 */
router.get('/coding', async (req, res) => {
  try {
    const subjectSlug = String(req.query.subject || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();
    const topicSlug = String(req.query.topic || '').trim();

    const where = [`cp.publish_status = 'published'`];
    const params = [];
    if (subjectSlug) { where.push(`s.slug = ?`); params.push(subjectSlug); }
    if (topicSlug) { where.push(`t.slug = ?`); params.push(topicSlug); }
    if (difficulty) { where.push(`cp.difficulty = ?`); params.push(difficulty); }

    const [problems] = await db.query(
      `SELECT cp.id, cp.slug, cp.title, cp.difficulty, cp.execution_engine, cp.ml_domain,
              cp.problem_description, cp.input_format, cp.output_format, cp.constraints_text,
              cp.sample_input, cp.sample_output, cp.example_explanation, cp.starter_code_json,
              cp.supported_languages,
              s.slug AS subject_slug, s.title AS subject_title,
              t.slug AS topic_slug, t.title AS topic_title,
              (SELECT COUNT(*) FROM learning_coding_test_cases tc WHERE tc.coding_problem_id = cp.id AND tc.is_hidden = 1) AS hidden_test_count
       FROM learning_coding_problems cp
       INNER JOIN learning_subjects s ON s.id = cp.subject_id
       INNER JOIN learning_topics t ON t.id = cp.topic_id
       WHERE ${where.join(' AND ')}
       ORDER BY cp.id ASC`,
      params
    );

    res.json(
      stripInternalAuditFields({
        problems: problems.map((p) => ({
          ...p,
          starterCode: safeJsonParse(p.starter_code_json, {}),
          supportedLanguages: safeJsonParse(p.supported_languages, ['python']),
        })),
      })
    );
  } catch (err) {
    console.error('[learning/coding]', err);
    res.status(500).json({ error: true, message: 'Failed to load coding challenges' });
  }
});

/**
 * POST /api/learning/coding/run-custom
 * Executes arbitrary snippet via existing Judge0 / ML Sandbox bridge without local eval.
 */
router.post('/coding/run-custom', optionalStudentAuth, async (req, res) => {
  try {
    const { code, language, stdin, engine, mlDomain } = req.body || {};
    const actorKey = req.student?.rollNumber || req.ip || 'guest';
    const result = await executeSingleInput({
      code,
      language,
      stdin: stdin || '',
      engine: engine === 'ml_sandbox' ? 'ml_sandbox' : 'judge0',
      mlDomain: mlDomain || 'ML',
      actorKey,
    });
    if (result.error) {
      return res.status(result.statusCode || 400).json({ error: true, message: result.message });
    }
    return res.json(stripInternalAuditFields(result));
  } catch (err) {
    console.error('[learning/coding/run-custom]', err);
    return res.status(500).json({ error: true, message: 'Execution service temporarily unavailable' });
  }
});

/**
 * POST /api/learning/coding/:problemId/evaluate
 * Runs sample test cases (isSubmit=false) or full sample+hidden evaluation (isSubmit=true)
 * via Judge0 / ML Sandbox and updates signed-in student mastery metrics cleanly.
 */
router.post('/coding/:problemId/evaluate', optionalStudentAuth, async (req, res) => {
  try {
    const codingProblemId = parseInt(req.params.problemId, 10);
    if (!codingProblemId) {
      return res.status(400).json({ error: true, message: 'Invalid problem ID' });
    }
    const { language, code, isSubmit } = req.body || {};
    const evalRes = await evaluateCodingProblem({
      codingProblemId,
      language,
      code,
      isSubmit: Boolean(isSubmit),
      studentRoll: req.student?.rollNumber || null,
      studentId: req.student?.id || null,
    });
    if (evalRes.error) {
      return res.status(evalRes.statusCode || 400).json({ error: true, message: evalRes.message });
    }
    return res.json(stripInternalAuditFields(evalRes));
  } catch (err) {
    console.error('[learning/coding/evaluate]', err);
    return res.status(500).json({ error: true, message: 'Failed to evaluate coding solution' });
  }
});

/**
 * GET /api/learning/search
 * Global Server-Side Indexed Search (?q=&subject=&unit=&difficulty=&type=&page=&limit=)
 */
router.get('/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const subjectSlug = String(req.query.subject || '').trim();
    const unitNum = req.query.unit ? parseInt(String(req.query.unit), 10) : null;
    const difficulty = String(req.query.difficulty || '').trim();
    const contentType = String(req.query.type || 'all').trim(); // all|subject|topic|mcq|coding|lab
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '24'), 10) || 24));

    const like = `%${q.toLowerCase()}%`;
    const results = [];

    if (contentType === 'all' || contentType === 'subject') {
      const sWhere = [`is_public = 1`, `publish_status = 'published'`];
      const sParams = [];
      if (q) { sWhere.push(`(LOWER(title) LIKE ? OR LOWER(short_title) LIKE ? OR LOWER(COALESCE(introduction,'')) LIKE ?)`); sParams.push(like, like, like); }
      if (subjectSlug) { sWhere.push(`slug = ?`); sParams.push(subjectSlug); }
      const [sRows] = await db.query(
        `SELECT 'subject' AS result_type, id, slug, title, browse_category AS badge, introduction AS snippet
         FROM learning_subjects WHERE ${sWhere.join(' AND ')} ORDER BY is_popular DESC, display_order ASC LIMIT 25`,
        sParams
      );
      sRows.forEach((r) => results.push({ ...r, url: `/learning/subject/${r.slug}` }));
    }

    if (contentType === 'all' || contentType === 'topic') {
      const tWhere = [`t.publish_status = 'published'`];
      const tParams = [];
      if (q) {
        tWhere.push(`(LOWER(t.title) LIKE ? OR LOWER(s.title) LIKE ? OR EXISTS (SELECT 1 FROM learning_subtopics st WHERE st.topic_id = t.id AND LOWER(st.title) LIKE ?))`);
        tParams.push(like, like, like);
      }
      if (subjectSlug) { tWhere.push(`s.slug = ?`); tParams.push(subjectSlug); }
      if (unitNum) { tWhere.push(`u.unit_number = ?`); tParams.push(unitNum); }
      if (difficulty) { tWhere.push(`t.difficulty = ?`); tParams.push(difficulty); }
      const [tRows] = await db.query(
        `SELECT 'topic' AS result_type, t.id, t.slug, t.title, t.difficulty AS badge,
                CONCAT(s.title, ' — Unit ', u.unit_number, ': ', u.title) AS snippet,
                t.has_full_content
         FROM learning_topics t
         INNER JOIN learning_subjects s ON s.id = t.subject_id
         INNER JOIN learning_units u ON u.id = t.unit_id
         WHERE ${tWhere.join(' AND ')}
         ORDER BY t.has_full_content DESC, s.is_popular DESC, t.id ASC
         LIMIT 40`,
        tParams
      );
      tRows.forEach((r) => results.push({ ...r, url: `/learning/topic/${r.slug}` }));
    }

    if (contentType === 'all' || contentType === 'coding') {
      const cWhere = [`cp.publish_status = 'published'`];
      const cParams = [];
      if (q) { cWhere.push(`(LOWER(cp.title) LIKE ? OR LOWER(cp.problem_description) LIKE ?)`); cParams.push(like, like); }
      if (subjectSlug) { cWhere.push(`s.slug = ?`); cParams.push(subjectSlug); }
      if (difficulty) { cWhere.push(`cp.difficulty = ?`); cParams.push(difficulty); }
      const [cRows] = await db.query(
        `SELECT 'coding' AS result_type, cp.id, cp.slug, cp.title, cp.difficulty AS badge,
                CONCAT(s.title, ' (', cp.execution_engine, ')') AS snippet
         FROM learning_coding_problems cp
         INNER JOIN learning_subjects s ON s.id = cp.subject_id
         WHERE ${cWhere.join(' AND ')} LIMIT 15`,
        cParams
      );
      cRows.forEach((r) => results.push({ ...r, url: `/learning/coding?problem=${r.slug}` }));
    }

    if (contentType === 'all' || contentType === 'lab') {
      const lWhere = [`e.publish_status = 'published'`];
      const lParams = [];
      if (q) { lWhere.push(`(LOWER(e.title) LIKE ? OR LOWER(e.objective) LIKE ?)`); lParams.push(like, like); }
      if (subjectSlug) { lWhere.push(`s.slug = ?`); lParams.push(subjectSlug); }
      const [lRows] = await db.query(
        `SELECT 'lab' AS result_type, e.id, s.slug, CONCAT(s.short_title, ' — ', e.experiment_number, ': ', e.title) AS title,
                IF(e.is_official_syllabus=1, 'Official Lab', 'Additional Practice') AS badge,
                e.objective AS snippet
         FROM learning_lab_experiments e
         INNER JOIN learning_subjects s ON s.id = e.subject_id
         WHERE ${lWhere.join(' AND ')} LIMIT 20`,
        lParams
      );
      lRows.forEach((r) => results.push({ ...r, url: `/learning/labs/${r.slug}` }));
    }

    if (contentType === 'all' || contentType === 'mcq') {
      const qWhere = [`pq.publish_status = 'published'`];
      const qParams = [];
      if (q) { qWhere.push(`LOWER(pq.question_text) LIKE ?`); qParams.push(like); }
      if (subjectSlug) { qWhere.push(`s.slug = ?`); qParams.push(subjectSlug); }
      if (difficulty) { qWhere.push(`pq.difficulty = ?`); qParams.push(difficulty); }
      const [qRows] = await db.query(
        `SELECT 'practice' AS result_type, pq.id, t.slug, pq.question_text AS title,
                UPPER(REPLACE(pq.question_type, '_', ' ')) AS badge,
                CONCAT(s.title, ' — ', t.title) AS snippet
         FROM learning_practice_questions pq
         INNER JOIN learning_subjects s ON s.id = pq.subject_id
         INNER JOIN learning_topics t ON t.id = pq.topic_id
         WHERE ${qWhere.join(' AND ')} LIMIT 20`,
        qParams
      );
      qRows.forEach((r) => results.push({ ...r, url: `/learning/topic/${r.slug}/practice` }));
    }

    const total = results.length;
    const paged = results.slice((page - 1) * limit, page * limit);

    res.json(stripInternalAuditFields({ items: paged, total, page, limit }));
  } catch (err) {
    console.error('[learning/search]', err);
    res.status(500).json({ error: true, message: 'Search failed' });
  }
});

// ==================== AUTHENTICATED STUDENT LEARNING PROGRESS & PRACTICE ====================

router.get('/progress/dashboard', requireStudentAuth, async (req, res) => {
  try {
    const roll = req.student.rollNumber;

    const [progressRows] = await db.query(
      `SELECT p.*, t.slug AS topic_slug, t.title AS topic_title, t.difficulty,
              t.estimated_read_mins, s.slug AS subject_slug, s.title AS subject_title,
              s.browse_category,
              COALESCE(a.attempt_count, 0) AS attempt_count,
              COALESCE(a.mcq_attempt_count, 0) AS mcq_attempt_count,
              COALESCE(a.coding_attempt_count, 0) AS coding_attempt_count,
              COALESCE(a.avg_accuracy_pct, 0) AS avg_accuracy_pct,
              a.last_attempt_at
       FROM learning_student_progress p
       INNER JOIN learning_topics t ON t.id = p.topic_id
       INNER JOIN learning_subjects s ON s.id = p.subject_id
       LEFT JOIN (
         SELECT topic_id,
                COUNT(*) AS attempt_count,
                SUM(CASE WHEN attempt_mode IN ('mcq', 'topic_assessment') THEN 1 ELSE 0 END) AS mcq_attempt_count,
                SUM(CASE WHEN attempt_mode = 'coding' THEN 1 ELSE 0 END) AS coding_attempt_count,
                ROUND(AVG(CASE
                  WHEN max_score > 0 THEN (score / max_score) * 100
                  WHEN is_correct = 1 THEN 100
                  ELSE 0
                END), 1) AS avg_accuracy_pct,
                MAX(attempted_at) AS last_attempt_at
         FROM learning_practice_attempts
         WHERE student_roll = ?
         GROUP BY topic_id
       ) a ON a.topic_id = p.topic_id
       WHERE p.student_roll = ?
       ORDER BY p.last_studied_at DESC`,
      [roll, roll]
    );

    const [bookmarks] = await db.query(
      `SELECT b.topic_id, b.created_at, t.slug AS topic_slug, t.title AS topic_title,
              s.slug AS subject_slug, s.title AS subject_title
       FROM learning_bookmarks b
       INNER JOIN learning_topics t ON t.id = b.topic_id
       INNER JOIN learning_subjects s ON s.id = b.subject_id
       WHERE b.student_roll = ?
       ORDER BY b.created_at DESC`,
      [roll]
    );

    const [recentAttempts] = await db.query(
      `SELECT a.id, a.attempt_mode, a.is_correct, a.score, a.max_score, a.attempted_at,
              t.slug AS topic_slug, t.title AS topic_title,
              s.slug AS subject_slug, s.title AS subject_title
       FROM learning_practice_attempts a
       INNER JOIN learning_topics t ON t.id = a.topic_id
       INNER JOIN learning_subjects s ON s.id = a.subject_id
       WHERE a.student_roll = ?
       ORDER BY a.attempted_at DESC
       LIMIT 30`,
      [roll]
    );

    const [weakTopics] = await db.query(
      `SELECT a.topic_id, t.slug AS topic_slug, t.title AS topic_title, s.title AS subject_title,
              COUNT(*) AS attempts,
              ROUND(AVG(CASE WHEN a.max_score > 0 THEN (a.score / a.max_score) * 100 ELSE 0 END), 1) AS avg_pct
       FROM learning_practice_attempts a
       INNER JOIN learning_topics t ON t.id = a.topic_id
       INNER JOIN learning_subjects s ON s.id = a.subject_id
       WHERE a.student_roll = ?
       GROUP BY a.topic_id, t.slug, t.title, s.title
       HAVING avg_pct < 70
       ORDER BY avg_pct ASC
       LIMIT 8`,
      [roll]
    );

    const subjectsStarted = new Set(progressRows.map((p) => p.subject_id)).size;
    const topicsRead = progressRows.filter((p) => p.is_read).length;
    const topicsPracticed = progressRows.filter((p) => p.is_practiced).length;
    const topicsAssessed = progressRows.filter((p) => p.is_assessed).length;
    const topicsMastered = progressRows.filter((p) => p.is_mastered).length;

    const mcqAttempts = recentAttempts.filter((a) => a.attempt_mode === 'mcq' || a.attempt_mode === 'topic_assessment');
    const mcqCorrect = mcqAttempts.filter((a) => a.is_correct).length;

    const [weeklyRows] = await db.query(
      `SELECT study_date AS studyDate,
              ROUND(SUM(seconds_spent) / 60, 1) AS minutesSpent,
              COUNT(DISTINCT topic_id) AS topicsStudied
       FROM learning_study_sessions
       WHERE student_roll = ? AND study_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY study_date
       ORDER BY study_date ASC`,
      [roll]
    ).catch(() => [[]]);

    const weeklyMap = new Map(
      weeklyRows.map((r) => [new Date(r.studyDate).toISOString().slice(0, 10), r])
    );
    const weeklyActivity = [];
    for (let dOffset = 6; dOffset >= 0; dOffset -= 1) {
      const dt = new Date();
      dt.setDate(dt.getDate() - dOffset);
      const iso = dt.toISOString().slice(0, 10);
      const rec = weeklyMap.get(iso);
      weeklyActivity.push({
        date: iso,
        dayLabel: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        minutesSpent: Number(rec?.minutesSpent || 0),
        topicsStudied: Number(rec?.topicsStudied || 0),
      });
    }

    const [[timeRow]] = await db.query(
      'SELECT COALESCE(SUM(seconds_spent), 0) AS totalTimeSpentSec FROM learning_study_sessions WHERE student_roll = ?',
      [roll]
    ).catch(() => [[{ totalTimeSpentSec: 0 }]]);

    const [quizAttempts] = await db.query(
      `SELECT qa.id, qa.quiz_mode AS quizMode, qa.total_questions AS totalQuestions,
              qa.correct_count AS correctCount, qa.score_pct AS scorePct, qa.created_at AS createdAt,
              s.slug AS subjectSlug, s.title AS subjectTitle
       FROM learning_quiz_attempts qa
       INNER JOIN learning_subjects s ON s.id = qa.subject_id
       WHERE qa.student_roll = ?
       ORDER BY qa.created_at DESC
       LIMIT 15`,
      [roll]
    ).catch(() => [[]]);

    const [subjectProgress] = await db.query(
      `SELECT s.id AS subjectId, s.slug AS subjectSlug, s.title AS subjectTitle,
              COUNT(DISTINCT t.id) AS totalTopics,
              SUM(CASE WHEN p.is_read = 1 THEN 1 ELSE 0 END) AS readCount,
              SUM(CASE WHEN p.is_mastered = 1 THEN 1 ELSE 0 END) AS masteredCount,
              COALESCE(SUM(p.time_spent_sec), 0) AS timeSpentSec
       FROM learning_student_progress p
       INNER JOIN learning_subjects s ON s.id = p.subject_id
       LEFT JOIN learning_topics t ON t.subject_id = s.id AND t.publish_status = 'published'
       WHERE p.student_roll = ?
       GROUP BY s.id, s.slug, s.title
       ORDER BY MAX(p.last_studied_at) DESC`,
      [roll]
    ).catch(() => [[]]);

    const [recentlyViewedSubjects] = await db.query(
      `SELECT s.slug, s.title, s.browse_category, v.last_viewed_at AS lastViewedAt
       FROM learning_subject_views v
       INNER JOIN learning_subjects s ON s.id = v.subject_id
       WHERE v.student_roll = ?
       ORDER BY v.last_viewed_at DESC
       LIMIT 6`,
      [roll]
    ).catch(() => [[]]);

    const quizAvgPct = quizAttempts.length
      ? Math.round(quizAttempts.reduce((acc, q) => acc + Number(q.scorePct || 0), 0) / quizAttempts.length)
      : 0;

    res.json(
      stripInternalAuditFields({
        metrics: {
          subjectsStarted,
          topicsRead,
          topicsPracticed,
          topicsAssessed,
          topicsMastered,
          mcqAttemptsCount: mcqAttempts.length,
          mcqAccuracyPct: mcqAttempts.length > 0 ? Math.round((mcqCorrect / mcqAttempts.length) * 100) : 0,
          codingSolvedCount: new Set(
            recentAttempts.filter((a) => a.attempt_mode === 'coding' && a.is_correct).map((a) => `${a.topic_id}:${a.id}`)
          ).size,
          totalTimeSpentSec: Number(timeRow?.totalTimeSpentSec || 0),
          quizzesTaken: quizAttempts.length,
          quizAvgPct,
        },
        weeklyActivity,
        subjectProgress: subjectProgress.map((sp) => ({
          ...sp,
          progressPct: sp.totalTopics > 0 ? Math.min(100, Math.round((Number(sp.readCount) / Number(sp.totalTopics)) * 100)) : 0,
        })),
        recentlyViewedSubjects,
        quizAttempts,
        topics: progressRows,
        recentTopics: progressRows.slice(0, 12),
        bookmarks,
        recentAttempts,
        weakTopics,
        suggestedRevision: weakTopics.length ? weakTopics : progressRows.filter((p) => p.is_read && !p.is_mastered).slice(0, 6),
      })
    );
  } catch (err) {
    console.error('[learning/progress/dashboard]', err);
    res.status(500).json({ error: true, message: 'Failed to load student learning dashboard' });
  }
});

/**
 * POST /api/learning/progress/read
 * Marks reading engagement (read_scroll_pct >= 60 or explicit Mark Read toggle).
 * NEVER elevates MASTERED on its own!
 */
router.post('/progress/read', requireStudentAuth, async (req, res) => {
  try {
    const roll = req.student.rollNumber;
    const { topicId, scrollPct = 0, manualMark } = req.body || {};
    const tid = parseInt(topicId, 10);
    if (!tid) return res.status(400).json({ error: true, message: 'topicId is required' });

    const [tRows] = await db.query('SELECT id, subject_id FROM learning_topics WHERE id = ? LIMIT 1', [tid]);
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });
    const subjectId = tRows[0].subject_id;

    const pct = Math.min(100, Math.max(0, parseInt(scrollPct, 10) || 0));
    const isReadVal = manualMark === false ? 0 : (manualMark === true || pct >= 60 ? 1 : 0);

    await db.query(
      `INSERT INTO learning_student_progress
        (student_roll, student_id, subject_id, topic_id, is_read, read_at, read_scroll_pct, is_manually_marked)
       VALUES (?, ?, ?, ?, ?, IF(? = 1, CURRENT_TIMESTAMP, NULL), ?, ?)
       ON DUPLICATE KEY UPDATE
         read_scroll_pct = GREATEST(read_scroll_pct, ?),
         is_read = IF(? IS NOT NULL, ?, GREATEST(is_read, ?)),
         read_at = IF(is_read = 1 AND read_at IS NULL, CURRENT_TIMESTAMP, read_at),
         is_manually_marked = IF(? IS NOT NULL, 1, is_manually_marked),
         is_mastered = IF(
           (IF(? IS NOT NULL, ?, GREATEST(is_read, ?))) = 1 AND is_practiced = 1 AND is_assessed = 1 AND COALESCE(assessment_best_pct, 0) >= 80,
           1,
           0
         ),
         mastered_at = IF(is_mastered = 1 AND mastered_at IS NULL, CURRENT_TIMESTAMP, mastered_at),
         last_studied_at = CURRENT_TIMESTAMP`,
      [
        roll,
        req.student.id || null,
        subjectId,
        tid,
        isReadVal,
        isReadVal,
        pct,
        manualMark !== undefined ? 1 : 0,
        pct,
        manualMark !== undefined ? 1 : null,
        isReadVal,
        isReadVal,
        manualMark !== undefined ? 1 : null,
        manualMark !== undefined ? 1 : null,
        isReadVal,
        isReadVal,
      ]
    );

    const [[updated]] = await db.query(
      'SELECT is_read, is_practiced, is_assessed, is_mastered, read_scroll_pct FROM learning_student_progress WHERE student_roll = ? AND topic_id = ? LIMIT 1',
      [roll, tid]
    );
    return res.json(stripInternalAuditFields({ state: updated }));
  } catch (err) {
    console.error('[learning/progress/read]', err);
    return res.status(500).json({ error: true, message: 'Failed to update read status' });
  }
});

/**
 * POST /api/learning/practice/attempt
 * Server-side MCQ grading & written self-check / topic assessment scoring + Mastery evaluation.
 */
router.post('/practice/attempt', optionalStudentAuth, async (req, res) => {
  try {
    const { topicId, questionId, attemptMode = 'mcq', selectedOptionIndex, submittedAnswer, timeTakenSec = 0, assessmentResponses } =
      req.body || {};

    // Case A: Batch Topic Assessment (multiple MCQs submitted together for official topic score %)
    if (attemptMode === 'topic_assessment' && Array.isArray(assessmentResponses) && assessmentResponses.length > 0) {
      const tid = parseInt(topicId, 10);
      if (!tid) return res.status(400).json({ error: true, message: 'topicId required for assessment' });

      const qIds = assessmentResponses.map((r) => parseInt(r.questionId, 10)).filter(Boolean);
      if (!qIds.length) {
        return res.status(400).json({ error: true, message: 'No valid questionIds provided' });
      }
      const [optRows] = await db.query(
        `SELECT o.question_id, o.option_index, o.is_correct, pq.subject_id, pq.explanation
         FROM learning_question_options o
         INNER JOIN learning_practice_questions pq ON pq.id = o.question_id
         WHERE o.question_id IN (?)`,
        [qIds]
      );

      const answerMap = new Map();
      let subjectId = null;
      optRows.forEach((o) => {
        subjectId = o.subject_id;
        if (!answerMap.has(o.question_id)) {
          answerMap.set(o.question_id, { correctIdx: -1, explanation: o.explanation || '' });
        }
        if (o.is_correct) answerMap.get(o.question_id).correctIdx = o.option_index;
      });

      let correct = 0;
      const breakdown = assessmentResponses.map((resp) => {
        const info = answerMap.get(Number(resp.questionId)) || { correctIdx: -1, explanation: '' };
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

      const total = assessmentResponses.length;
      const pct = Math.round((correct / total) * 100);

      if (req.student?.rollNumber && subjectId) {
        const roll = req.student.rollNumber;
        await db.query(
          `INSERT INTO learning_practice_attempts
            (student_roll, student_id, subject_id, topic_id, attempt_mode, is_correct, score, max_score, time_taken_sec)
           VALUES (?, ?, ?, ?, 'topic_assessment', ?, ?, ?, ?)`,
          [roll, req.student.id || null, subjectId, tid, pct >= 80 ? 1 : 0, correct, total, Number(timeTakenSec) || 0]
        );
        await db.query(
          `INSERT INTO learning_student_progress
            (student_roll, student_id, subject_id, topic_id, is_practiced, practiced_at, is_assessed, assessed_at, assessment_best_pct)
           VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP, ?)
           ON DUPLICATE KEY UPDATE
             is_practiced = 1,
             practiced_at = COALESCE(practiced_at, CURRENT_TIMESTAMP),
             is_assessed = 1,
             assessed_at = COALESCE(assessed_at, CURRENT_TIMESTAMP),
             assessment_best_pct = GREATEST(COALESCE(assessment_best_pct, 0), ?),
             is_mastered = IF(is_read = 1 AND GREATEST(COALESCE(assessment_best_pct, 0), ?) >= 80, 1, is_mastered),
             mastered_at = IF(is_read = 1 AND GREATEST(COALESCE(assessment_best_pct, 0), ?) >= 80 AND mastered_at IS NULL, CURRENT_TIMESTAMP, mastered_at),
             last_studied_at = CURRENT_TIMESTAMP`,
          [roll, req.student.id || null, subjectId, tid, pct, pct, pct, pct]
        );
      }

      return res.json(stripInternalAuditFields({ correct, total, scorePct: pct, breakdown }));
    }

    // Case B: Single MCQ / Short Answer / Long Answer / Numerical check
    const qid = parseInt(questionId, 10);
    if (!qid) return res.status(400).json({ error: true, message: 'questionId is required' });

    const [qRows] = await db.query(
      'SELECT id, subject_id, topic_id, question_type, explanation, model_answer, step_by_step_solution FROM learning_practice_questions WHERE id = ? LIMIT 1',
      [qid]
    );
    if (!qRows.length) return res.status(404).json({ error: true, message: 'Question not found' });
    const question = qRows[0];

    let isCorrect = null;
    let correctOptionIndex = null;

    if (question.question_type === 'mcq') {
      const [opts] = await db.query(
        'SELECT option_index, is_correct FROM learning_question_options WHERE question_id = ?',
        [qid]
      );
      const correctRow = opts.find((o) => o.is_correct);
      correctOptionIndex = correctRow ? correctRow.option_index : null;
      isCorrect = correctOptionIndex !== null && Number(selectedOptionIndex) === Number(correctOptionIndex);
    } else {
      isCorrect = 1; // Written/numerical self-practice logged upon check
    }

    if (req.student?.rollNumber) {
      const roll = req.student.rollNumber;
      await db.query(
        `INSERT INTO learning_practice_attempts
          (student_roll, student_id, subject_id, topic_id, attempt_mode, question_id,
           selected_option_index, submitted_answer, is_correct, score, max_score, time_taken_sec)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          roll,
          req.student.id || null,
          question.subject_id,
          question.topic_id,
          question.question_type === 'mcq' ? 'mcq' : attemptMode,
          qid,
          selectedOptionIndex !== undefined ? Number(selectedOptionIndex) : null,
          submittedAnswer ? String(submittedAnswer).slice(0, 6000) : null,
          isCorrect ? 1 : 0,
          isCorrect ? 1 : 0,
          Number(timeTakenSec) || 0,
        ]
      );

      await db.query(
        `INSERT INTO learning_student_progress
          (student_roll, student_id, subject_id, topic_id, is_practiced, practiced_at)
         VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE
           is_practiced = 1,
           practiced_at = COALESCE(practiced_at, CURRENT_TIMESTAMP),
           last_studied_at = CURRENT_TIMESTAMP`,
        [roll, req.student.id || null, question.subject_id, question.topic_id]
      );
    }

    return res.json(
      stripInternalAuditFields({
        questionId: qid,
        isCorrect: Boolean(isCorrect),
        correctOptionIndex,
        explanation: question.explanation,
        modelAnswer: question.model_answer,
        stepByStepSolution: question.step_by_step_solution,
      })
    );
  } catch (err) {
    console.error('[learning/practice/attempt]', err);
    return res.status(500).json({ error: true, message: 'Failed to submit practice attempt' });
  }
});

/**
 * POST /api/learning/bookmarks/toggle
 */
router.post('/bookmarks/toggle', requireStudentAuth, async (req, res) => {
  try {
    const roll = req.student.rollNumber;
    const tid = parseInt(req.body?.topicId, 10);
    if (!tid) return res.status(400).json({ error: true, message: 'topicId is required' });

    const [tRows] = await db.query('SELECT id, subject_id FROM learning_topics WHERE id = ? LIMIT 1', [tid]);
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });

    const [existing] = await db.query(
      'SELECT id FROM learning_bookmarks WHERE student_roll = ? AND topic_id = ? LIMIT 1',
      [roll, tid]
    );
    if (existing.length) {
      await db.query('DELETE FROM learning_bookmarks WHERE id = ?', [existing[0].id]);
      return res.json({ bookmarked: false });
    }
    await db.query(
      'INSERT INTO learning_bookmarks (student_roll, subject_id, topic_id) VALUES (?, ?, ?)',
      [roll, tRows[0].subject_id, tid]
    );
    return res.json({ bookmarked: true });
  } catch (err) {
    console.error('[learning/bookmarks/toggle]', err);
    return res.status(500).json({ error: true, message: 'Failed to toggle bookmark' });
  }
});

/**
 * POST /api/learning/reports
 */
router.post('/reports', optionalStudentAuth, async (req, res) => {
  try {
    const { topicId, reportType = 'technical_error', description } = req.body || {};
    const tid = parseInt(topicId, 10);
    const desc = String(description || '').trim();
    if (!tid || desc.length < 5) {
      return res.status(400).json({ error: true, message: 'topicId and clear description (min 5 chars) are required' });
    }
    const [tRows] = await db.query('SELECT id, subject_id FROM learning_topics WHERE id = ? LIMIT 1', [tid]);
    if (!tRows.length) return res.status(404).json({ error: true, message: 'Topic not found' });

    const validTypes = ['technical_error', 'wrong_answer', 'broken_code', 'typo', 'missing_topic', 'other'];
    const safeType = validTypes.includes(reportType) ? reportType : 'other';

    await db.query(
      `INSERT INTO learning_content_reports (reporter_roll, subject_id, topic_id, report_type, description)
       VALUES (?, ?, ?, ?, ?)`,
      [req.student?.rollNumber || null, tRows[0].subject_id, tid, safeType, desc.slice(0, 2000)]
    );
    return res.json({ success: true, message: 'Report submitted for faculty & admin review' });
  } catch (err) {
    console.error('[learning/reports]', err);
    return res.status(500).json({ error: true, message: 'Failed to submit issue report' });
  }
});

module.exports = router;
