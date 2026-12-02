/**
 * backend/mysql/migrate_learning_hub.js
 * Idempotent MySQL migration for the GNITS Learning & Practice Hub.
 *
 * Strictly additive: creates only `learning_*` tables and never alters
 * existing examination, student, department, coding, or ML tables.
 */
'use strict';

const db = require('../config/db');

const DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS learning_subjects (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    slug                VARCHAR(160) NOT NULL UNIQUE,
    title               VARCHAR(255) NOT NULL,
    short_title         VARCHAR(120) NOT NULL,
    browse_category     ENUM(
                          'Programming',
                          'Computer Science',
                          'Mathematics & Engineering',
                          'AI & Data Science',
                          'Electronics & Engineering',
                          'Laboratory Learning',
                          'Humanities & Management',
                          'Project & Seminar'
                        ) NOT NULL DEFAULT 'Computer Science',
    subject_kind        ENUM('theory','theory_practical','lab','mandatory','project','seminar') NOT NULL DEFAULT 'theory',
    introduction        TEXT NULL,
    overview            MEDIUMTEXT NULL,
    what_you_will_learn JSON NULL,
    prerequisites       JSON NULL,
    important_concepts  JSON NULL,
    is_popular          TINYINT(1) NOT NULL DEFAULT 0,
    is_public           TINYINT(1) NOT NULL DEFAULT 1,
    publish_status      ENUM('draft','in_review','published','archived') NOT NULL DEFAULT 'published',
    display_order       INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ls_cat_pub (browse_category, publish_status, display_order),
    FULLTEXT INDEX ft_ls_search (title, short_title, introduction)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_units (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    subject_id          INT NOT NULL,
    unit_number         INT NOT NULL,
    slug                VARCHAR(180) NOT NULL,
    title               VARCHAR(255) NOT NULL,
    summary             TEXT NULL,
    approx_hours        VARCHAR(32) NULL,
    is_lab_unit         TINYINT(1) NOT NULL DEFAULT 0,
    publish_status      ENUM('draft','in_review','published','archived') NOT NULL DEFAULT 'published',
    display_order       INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lu_subject_slug (subject_id, slug),
    UNIQUE KEY uq_lu_subject_num (subject_id, unit_number),
    INDEX idx_lu_order (subject_id, display_order),
    CONSTRAINT fk_lu_subject FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_topics (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    subject_id           INT NOT NULL,
    unit_id              INT NOT NULL,
    slug                 VARCHAR(200) NOT NULL UNIQUE,
    title                VARCHAR(255) NOT NULL,
    difficulty           ENUM('Beginner','Intermediate','Advanced') NOT NULL DEFAULT 'Intermediate',
    estimated_read_mins  INT NOT NULL DEFAULT 12,
    is_official_syllabus TINYINT(1) NOT NULL DEFAULT 1,
    syllabus_origin_type ENUM('official_syllabus','core_explanation','additional_explanation','industry_knowledge') NOT NULL DEFAULT 'official_syllabus',
    syllabus_status      ENUM('verified','awaiting_content','uncertain_extraction','missing_in_pdf') NOT NULL DEFAULT 'verified',
    publish_status       ENUM('draft','in_review','published','archived') NOT NULL DEFAULT 'draft',
    has_full_content     TINYINT(1) NOT NULL DEFAULT 0,
    content_batch        VARCHAR(64) NULL,
    has_code_examples    TINYINT(1) NOT NULL DEFAULT 0,
    has_practice         TINYINT(1) NOT NULL DEFAULT 0,
    has_mcq              TINYINT(1) NOT NULL DEFAULT 0,
    has_coding_problems  TINYINT(1) NOT NULL DEFAULT 0,
    has_lab_exercises    TINYINT(1) NOT NULL DEFAULT 0,
    prev_topic_id        INT NULL,
    next_topic_id        INT NULL,
    display_order        INT NOT NULL DEFAULT 0,
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lt_unit_title (unit_id, title),
    INDEX idx_lt_subj_unit (subject_id, unit_id, display_order),
    INDEX idx_lt_pub_diff (publish_status, difficulty),
    FULLTEXT INDEX ft_lt_title (title),
    CONSTRAINT fk_lt_subject FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lt_unit FOREIGN KEY (unit_id) REFERENCES learning_units(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_subtopics (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    topic_id            INT NOT NULL,
    slug                VARCHAR(200) NOT NULL,
    title               VARCHAR(255) NOT NULL,
    content_origin      ENUM('official_syllabus','additional_explanation','industry_knowledge') NOT NULL DEFAULT 'official_syllabus',
    display_order       INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lsub_topic_slug (topic_id, slug),
    FULLTEXT INDEX ft_lsub_title (title),
    CONSTRAINT fk_lsub_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_source_mappings (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    canonical_subject_id  INT NOT NULL,
    canonical_unit_id     INT NULL,
    canonical_topic_id    INT NULL,
    source_pdf            ENUM('CSE.pdf','CSD.pdf','CSM.pdf') NOT NULL,
    pdf_pages             VARCHAR(32) NOT NULL,
    program_branch        ENUM('CSE','CSD','CSM') NOT NULL,
    year_sem              VARCHAR(16) NOT NULL,
    course_group          VARCHAR(16) NOT NULL,
    subject_code          VARCHAR(24) NOT NULL,
    credits               DECIMAL(4,2) NOT NULL DEFAULT 0,
    offering_dept         VARCHAR(64) NULL,
    original_subject_name VARCHAR(255) NOT NULL,
    original_unit_heading VARCHAR(255) NULL,
    original_topic_text   TEXT NULL,
    extraction_status     ENUM('verified','missing_in_pdf','uncertain','collision_flagged') NOT NULL DEFAULT 'verified',
    verification_notes    TEXT NULL,
    import_batch_id       VARCHAR(64) NULL,
    created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lsm_source_row (source_pdf, program_branch, year_sem, course_group, subject_code, canonical_subject_id),
    INDEX idx_lsm_subj (canonical_subject_id),
    INDEX idx_lsm_status (extraction_status),
    CONSTRAINT fk_lsm_subj FOREIGN KEY (canonical_subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lsm_unit FOREIGN KEY (canonical_unit_id) REFERENCES learning_units(id) ON DELETE SET NULL,
    CONSTRAINT fk_lsm_topic FOREIGN KEY (canonical_topic_id) REFERENCES learning_topics(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_content (
    id                       INT AUTO_INCREMENT PRIMARY KEY,
    topic_id                 INT NOT NULL,
    subtopic_id              INT NULL,
    version                  INT NOT NULL DEFAULT 1,
    content_status           ENUM('draft','submitted_for_review','approved','published','rejected') NOT NULL DEFAULT 'draft',
    author_role              ENUM('itadmin','admin','faculty','system_import') NOT NULL DEFAULT 'faculty',
    author_identifier        VARCHAR(128) NULL,
    reviewer_identifier      VARCHAR(128) NULL,
    introduction             TEXT NULL,
    learning_objectives      JSON NULL,
    prerequisites            JSON NULL,
    detailed_explanation     MEDIUMTEXT NULL,
    important_definitions    JSON NULL,
    key_concepts             JSON NULL,
    step_by_step_explanation MEDIUMTEXT NULL,
    diagram_specs            JSON NULL,
    real_world_applications  JSON NULL,
    common_mistakes          JSON NULL,
    important_points         JSON NULL,
    revision_notes           MEDIUMTEXT NULL,
    summary                  TEXT NULL,
    related_topic_ids        JSON NULL,
    is_official_approved     TINYINT(1) NOT NULL DEFAULT 0,
    published_at             TIMESTAMP NULL,
    created_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lc_topic_ver (topic_id, version),
    INDEX idx_lc_status (content_status, is_official_approved),
    FULLTEXT INDEX ft_lc_body (introduction, detailed_explanation, revision_notes),
    CONSTRAINT fk_lc_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE,
    CONSTRAINT fk_lc_subtopic FOREIGN KEY (subtopic_id) REFERENCES learning_subtopics(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_examples (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    topic_id          INT NOT NULL,
    example_type      ENUM('conceptual','worked','practical','code','numerical','sql','circuit','protocol') NOT NULL,
    title             VARCHAR(255) NOT NULL,
    problem_statement TEXT NOT NULL,
    solution_steps    MEDIUMTEXT NULL,
    code_language     VARCHAR(32) NULL,
    code_snippet      MEDIUMTEXT NULL,
    expected_output   TEXT NULL,
    code_explanation  MEDIUMTEXT NULL,
    table_sample_data JSON NULL,
    display_order     INT NOT NULL DEFAULT 0,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_lex_topic (topic_id, display_order),
    FULLTEXT INDEX ft_lex_search (title, problem_statement),
    CONSTRAINT fk_lex_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_resources (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    subject_id       INT NOT NULL,
    topic_id         INT NULL,
    resource_type    ENUM('diagram','image','note','cheatsheet','reference') NOT NULL,
    title            VARCHAR(255) NOT NULL,
    file_url_or_path VARCHAR(500) NOT NULL,
    alt_text         VARCHAR(255) NULL,
    caption          TEXT NULL,
    is_public        TINYINT(1) NOT NULL DEFAULT 1,
    uploaded_by      VARCHAR(128) NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_lres_subj_topic (subject_id, topic_id),
    CONSTRAINT fk_lres_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lres_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_practice_questions (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    subject_id            INT NOT NULL,
    topic_id              INT NOT NULL,
    question_type         ENUM('mcq','short_answer','long_answer','numerical','interview') NOT NULL,
    difficulty            ENUM('Easy','Medium','Hard') NOT NULL DEFAULT 'Medium',
    marks                 TINYINT UNSIGNED NOT NULL DEFAULT 1,
    question_text         TEXT NOT NULL,
    model_answer          MEDIUMTEXT NULL,
    step_by_step_solution MEDIUMTEXT NULL,
    explanation           TEXT NULL,
    diagram_spec          JSON NULL,
    publish_status        ENUM('draft','in_review','published') NOT NULL DEFAULT 'draft',
    created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_lpq_filter (subject_id, topic_id, question_type, difficulty, publish_status),
    FULLTEXT INDEX ft_lpq_q (question_text),
    CONSTRAINT fk_lpq_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lpq_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_question_options (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    question_id        INT NOT NULL,
    option_index       TINYINT UNSIGNED NOT NULL,
    option_text        TEXT NOT NULL,
    is_correct         TINYINT(1) NOT NULL DEFAULT 0,
    option_explanation TEXT NULL,
    UNIQUE KEY uq_lqo_q_idx (question_id, option_index),
    CONSTRAINT fk_lqo_question FOREIGN KEY (question_id) REFERENCES learning_practice_questions(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_coding_problems (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    subject_id           INT NOT NULL,
    topic_id             INT NOT NULL,
    practice_question_id INT NULL,
    slug                 VARCHAR(180) NOT NULL UNIQUE,
    title                VARCHAR(255) NOT NULL,
    difficulty           ENUM('Easy','Medium','Hard') NOT NULL DEFAULT 'Medium',
    execution_engine     ENUM('judge0','ml_sandbox') NOT NULL DEFAULT 'judge0',
    ml_domain            VARCHAR(64) NULL,
    problem_description  MEDIUMTEXT NOT NULL,
    problem_explanation  TEXT NULL,
    input_format         TEXT NULL,
    output_format        TEXT NULL,
    constraints_text     TEXT NULL,
    sample_input         TEXT NULL,
    sample_output        TEXT NULL,
    example_explanation  TEXT NULL,
    starter_code_json    JSON NULL,
    supported_languages  JSON NULL,
    publish_status       ENUM('draft','in_review','published') NOT NULL DEFAULT 'draft',
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_lcp_subj_topic (subject_id, topic_id, difficulty, publish_status),
    FULLTEXT INDEX ft_lcp_title (title, problem_description),
    CONSTRAINT fk_lcp_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lcp_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_coding_test_cases (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    coding_problem_id INT NOT NULL,
    is_hidden         TINYINT(1) NOT NULL DEFAULT 0,
    input_data        MEDIUMTEXT NOT NULL,
    expected_output   MEDIUMTEXT NOT NULL,
    explanation       TEXT NULL,
    display_order     INT NOT NULL DEFAULT 0,
    INDEX idx_lctc_prob (coding_problem_id, is_hidden, display_order),
    CONSTRAINT fk_lctc_prob FOREIGN KEY (coding_problem_id) REFERENCES learning_coding_problems(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_lab_experiments (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    subject_id           INT NOT NULL,
    unit_id              INT NULL,
    topic_id             INT NULL,
    experiment_number    VARCHAR(48) NOT NULL,
    title                VARCHAR(255) NOT NULL,
    is_official_syllabus TINYINT(1) NOT NULL DEFAULT 1,
    objective            TEXT NOT NULL,
    theory               MEDIUMTEXT NULL,
    required_tools       JSON NULL,
    procedure_steps      JSON NULL,
    implementation_code  MEDIUMTEXT NULL,
    code_language        VARCHAR(32) NULL,
    expected_output      MEDIUMTEXT NULL,
    viva_questions       JSON NULL,
    practice_activities  JSON NULL,
    publish_status       ENUM('draft','in_review','published') NOT NULL DEFAULT 'published',
    display_order        INT NOT NULL DEFAULT 0,
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_lle_subj (subject_id, is_official_syllabus, display_order),
    FULLTEXT INDEX ft_lle_search (title, objective),
    CONSTRAINT fk_lle_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lle_unit FOREIGN KEY (unit_id) REFERENCES learning_units(id) ON DELETE SET NULL,
    CONSTRAINT fk_lle_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_student_progress (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    student_roll        VARCHAR(64) NOT NULL,
    student_id          INT NULL,
    subject_id          INT NOT NULL,
    topic_id            INT NOT NULL,
    is_read             TINYINT(1) NOT NULL DEFAULT 0,
    read_at             TIMESTAMP NULL,
    read_scroll_pct     TINYINT UNSIGNED NOT NULL DEFAULT 0,
    is_practiced        TINYINT(1) NOT NULL DEFAULT 0,
    practiced_at        TIMESTAMP NULL,
    is_assessed         TINYINT(1) NOT NULL DEFAULT 0,
    assessed_at         TIMESTAMP NULL,
    assessment_best_pct DECIMAL(5,2) NULL,
    is_mastered         TINYINT(1) NOT NULL DEFAULT 0,
    mastered_at         TIMESTAMP NULL,
    is_manually_marked  TINYINT(1) NOT NULL DEFAULT 0,
    last_studied_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lsp_roll_topic (student_roll, topic_id),
    INDEX idx_lsp_roll_subj (student_roll, subject_id, last_studied_at),
    CONSTRAINT fk_lsp_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lsp_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_bookmarks (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    student_roll VARCHAR(64) NOT NULL,
    subject_id   INT NOT NULL,
    topic_id     INT NOT NULL,
    note         VARCHAR(500) NULL,
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lb_roll_topic (student_roll, topic_id),
    INDEX idx_lb_roll (student_roll, created_at),
    CONSTRAINT fk_lb_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lb_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_practice_attempts (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    student_roll          VARCHAR(64) NOT NULL,
    student_id            INT NULL,
    subject_id            INT NOT NULL,
    topic_id              INT NOT NULL,
    attempt_mode          ENUM('mcq','short_answer','long_answer','numerical','lab_viva','coding','topic_assessment') NOT NULL,
    question_id           INT NULL,
    coding_problem_id     INT NULL,
    coding_submission_id  INT NULL,
    selected_option_index TINYINT NULL,
    submitted_answer      MEDIUMTEXT NULL,
    is_correct            TINYINT(1) NULL,
    score                 DECIMAL(6,2) NOT NULL DEFAULT 0,
    max_score             DECIMAL(6,2) NOT NULL DEFAULT 1,
    time_taken_sec        INT UNSIGNED NOT NULL DEFAULT 0,
    attempted_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_lpa_roll_topic (student_roll, topic_id, attempt_mode, attempted_at),
    CONSTRAINT fk_lpa_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lpa_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_content_reviews (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    entity_type    ENUM('content','example','practice_question','coding_problem','lab_experiment') NOT NULL,
    entity_id      INT NOT NULL,
    topic_id       INT NULL,
    submitted_by   VARCHAR(128) NOT NULL,
    submitted_role ENUM('itadmin','admin','faculty') NOT NULL,
    reviewer_id    VARCHAR(128) NULL,
    reviewer_role  ENUM('itadmin','admin') NULL,
    action         ENUM('submitted','approved','changes_requested','published','unpublished') NOT NULL,
    comments       TEXT NULL,
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_lcr_entity (entity_type, entity_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_content_reports (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    reporter_roll   VARCHAR(64) NULL,
    subject_id      INT NOT NULL,
    topic_id        INT NOT NULL,
    report_type     ENUM('technical_error','wrong_answer','broken_code','typo','missing_topic','other') NOT NULL,
    description     TEXT NOT NULL,
    status          ENUM('open','in_review','resolved','dismissed') NOT NULL DEFAULT 'open',
    resolved_by     VARCHAR(128) NULL,
    resolution_note TEXT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_lcrep_status (status, created_at),
    CONSTRAINT fk_lcrep_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE,
    CONSTRAINT fk_lcrep_topic FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_faculty_users (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    username         VARCHAR(100) NOT NULL UNIQUE,
    password_hash    VARCHAR(255) NOT NULL,
    full_name        VARCHAR(160) NOT NULL,
    email            VARCHAR(190) NULL,
    department_scope VARCHAR(64) NULL,
    is_active        TINYINT(1) NOT NULL DEFAULT 1,
    created_by       VARCHAR(100) NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_faculty_assignments (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    faculty_id  INT NOT NULL,
    subject_id  INT NOT NULL,
    can_edit    TINYINT(1) NOT NULL DEFAULT 1,
    assigned_by VARCHAR(100) NOT NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_lfa (faculty_id, subject_id),
    CONSTRAINT fk_lfa_faculty FOREIGN KEY (faculty_id) REFERENCES learning_faculty_users(id) ON DELETE CASCADE,
    CONSTRAINT fk_lfa_subj FOREIGN KEY (subject_id) REFERENCES learning_subjects(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS learning_import_logs (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    batch_id          VARCHAR(64) NOT NULL UNIQUE,
    imported_by       VARCHAR(128) NOT NULL,
    source_files      JSON NOT NULL,
    subjects_upserted INT NOT NULL DEFAULT 0,
    units_upserted    INT NOT NULL DEFAULT 0,
    topics_upserted   INT NOT NULL DEFAULT 0,
    errors_count      INT NOT NULL DEFAULT 0,
    error_details     JSON NULL,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

async function ensureColumn(table, column, ddl) {
  const [rows] = await db.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1`,
    [table, column]
  );
  if (rows.length === 0) {
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

let migrationPromise = null;

async function migrate() {
  if (migrationPromise) return migrationPromise;
  migrationPromise = (async () => {
    try {
      for (const sql of DDL_STATEMENTS) {
        await db.query(sql);
      }
      // Forward-compatibility column guards if earlier schema existed
      await ensureColumn('learning_topics', 'has_full_content', 'has_full_content TINYINT(1) NOT NULL DEFAULT 0');
      await ensureColumn('learning_topics', 'content_batch', 'content_batch VARCHAR(64) NULL');
      console.log('[migrate_learning_hub] All 21 Learning Hub tables verified/created');
      return { ok: true };
    } catch (err) {
      migrationPromise = null;
      console.error('[migrate_learning_hub] failed:', err.message);
      return { ok: false, error: err.message };
    }
  })();
  return migrationPromise;
}

if (require.main === module) {
  migrate().then((res) => {
    if (!res.ok) process.exit(1);
    process.exit(0);
  });
}

module.exports = { migrate, DDL_STATEMENTS };
