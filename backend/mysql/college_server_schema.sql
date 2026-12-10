-- college_server_schema.sql
-- Complete, idempotent MySQL 8.0 schema for deploying Online-Examination
-- on a fresh local MySQL 8.0 database on the college Ubuntu server.
--
-- Usage:
--   mysql -u exam_user -p exam_db < backend/mysql/college_server_schema.sql

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ==============================
-- 1. Core Exam & Student Tables
-- ==============================

CREATE TABLE IF NOT EXISTS students (
  id INT NOT NULL AUTO_INCREMENT,
  roll_number VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(255) NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  plain_password VARCHAR(255) DEFAULT NULL,
  full_name VARCHAR(100) NOT NULL,
  department VARCHAR(64) NOT NULL,
  section VARCHAR(16) NOT NULL,
  year VARCHAR(50) NOT NULL,
  semester VARCHAR(50) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_students_roll (roll_number),
  INDEX idx_students_filter (department, year, semester, section)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS questions (
  id INT NOT NULL AUTO_INCREMENT,
  department VARCHAR(64) NOT NULL,
  section VARCHAR(16) NOT NULL,
  year VARCHAR(50) NOT NULL DEFAULT '1',
  semester VARCHAR(50) NOT NULL DEFAULT '1',
  subject VARCHAR(255) NOT NULL,
  programming_language VARCHAR(64) NULL,
  question TEXT NOT NULL,
  option_a TEXT NULL,
  option_b TEXT NULL,
  option_c TEXT NULL,
  option_d TEXT NULL,
  correct_option CHAR(1) NULL,
  question_type VARCHAR(16) NOT NULL DEFAULT 'mcq',
  options JSON NULL,
  correct_answer_index INT NULL,
  accepted_answers JSON NULL,
  image_url TEXT NULL,
  exam_date DATE NULL,
  time_limit INT NOT NULL DEFAULT 15,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_questions_filters (department, section, year, semester, subject, exam_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exam_configs (
  id INT NOT NULL AUTO_INCREMENT,
  department VARCHAR(64) NOT NULL,
  section VARCHAR(16) NOT NULL,
  year VARCHAR(50) NOT NULL,
  semester VARCHAR(50) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  time_limit INT NOT NULL DEFAULT 15,
  question_count INT DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  shuffle_questions TINYINT(1) NOT NULL DEFAULT 0,
  show_previous_scores TINYINT(1) NOT NULL DEFAULT 0,
  exam_date DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_exam_configs_filters (department, section, year, semester, subject, exam_date),
  UNIQUE KEY uniq_exam_configs_key (department, section, year, semester, subject, exam_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS responses (
  id INT NOT NULL AUTO_INCREMENT,
  roll_number VARCHAR(32) NOT NULL,
  name VARCHAR(128) NOT NULL,
  department VARCHAR(64) NOT NULL,
  section VARCHAR(16) NOT NULL,
  year VARCHAR(50) NOT NULL DEFAULT '1',
  semester VARCHAR(50) NOT NULL DEFAULT '1',
  subject VARCHAR(255) NOT NULL,
  score INT NOT NULL DEFAULT 0,
  total_marks INT NOT NULL DEFAULT 0,
  tab_switched TINYINT(1) NOT NULL DEFAULT 0,
  answers JSON NULL,
  exam_date DATE NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_responses_attempt (roll_number, subject, exam_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================
-- 2. IT Admin Lookup Tables
-- ==============================

CREATE TABLE IF NOT EXISTS departments (
  id INT NOT NULL AUTO_INCREMENT,
  label VARCHAR(128) NOT NULL,
  value VARCHAR(64) NOT NULL UNIQUE,
  admin_username VARCHAR(128) NULL,
  admin_password VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sections (
  id INT NOT NULL AUTO_INCREMENT,
  label VARCHAR(64) NOT NULL,
  value VARCHAR(16) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS years (
  id INT NOT NULL AUTO_INCREMENT,
  label VARCHAR(32) NOT NULL,
  value VARCHAR(16) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS semesters (
  id INT NOT NULL AUTO_INCREMENT,
  label VARCHAR(32) NOT NULL,
  value VARCHAR(16) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subjects (
  id INT NOT NULL AUTO_INCREMENT,
  department_value VARCHAR(64) NOT NULL,
  year_value VARCHAR(16) NOT NULL,
  semester_value VARCHAR(16) NOT NULL,
  label VARCHAR(255) NOT NULL,
  value VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_subject (department_value, year_value, semester_value, value)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_settings (
  setting_key VARCHAR(255) NOT NULL,
  setting_value LONGTEXT NULL,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================
-- 3. Coding Platform & Proctoring
-- ==============================

CREATE TABLE IF NOT EXISTS code_submissions (
  id INT NOT NULL AUTO_INCREMENT,
  student_id VARCHAR(100) NOT NULL,
  question_id VARCHAR(100) NOT NULL,
  exam_id VARCHAR(100) NULL,
  code MEDIUMTEXT NOT NULL,
  language VARCHAR(20) NOT NULL DEFAULT 'python',
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  passed_test_cases INT NOT NULL DEFAULT 0,
  total_test_cases INT NOT NULL DEFAULT 0,
  score FLOAT NOT NULL DEFAULT 0,
  execution_time FLOAT NOT NULL DEFAULT 0,
  memory INT NOT NULL DEFAULT 0,
  tab_switched TINYINT(1) NOT NULL DEFAULT 0,
  stdout MEDIUMTEXT NULL,
  stderr MEDIUMTEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cs_student (student_id),
  INDEX idx_cs_question (question_id),
  INDEX idx_cs_exam (exam_id),
  INDEX idx_cs_status (status),
  INDEX idx_cs_composite (student_id, question_id, exam_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coding_practice_questions (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  difficulty ENUM('Easy', 'Medium', 'Hard') NOT NULL,
  topic VARCHAR(255) NOT NULL,
  input_format TEXT NULL,
  output_format TEXT NULL,
  visible_test_cases JSON NULL,
  hidden_test_cases JSON NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cpq_diff_topic (difficulty, topic, is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cheat_logs (
  id INT NOT NULL AUTO_INCREMENT,
  student_id VARCHAR(100) NOT NULL,
  exam_id VARCHAR(100) NOT NULL,
  event_type ENUM('TAB_SWITCH', 'COPY', 'PASTE', 'EXIT_FULLSCREEN') NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_cheat_student (student_id),
  INDEX idx_cheat_exam (exam_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================
-- 4. AI / ML Execution Tables
-- ==============================

CREATE TABLE IF NOT EXISTS execution_results (
  id INT NOT NULL AUTO_INCREMENT,
  student_id INT NOT NULL,
  question_id INT NULL,
  exam_id VARCHAR(100) NULL,
  language VARCHAR(50) NOT NULL DEFAULT 'python',
  domain VARCHAR(100) NULL,
  code MEDIUMTEXT NULL,
  stdout MEDIUMTEXT NULL,
  stderr MEDIUMTEXT NULL,
  compile_error MEDIUMTEXT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  has_graphs TINYINT(1) NOT NULL DEFAULT 0,
  has_images TINYINT(1) NOT NULL DEFAULT 0,
  has_metrics TINYINT(1) NOT NULL DEFAULT 0,
  ai_suspected TINYINT(1) NOT NULL DEFAULT 0,
  auto_grade_score FLOAT NULL,
  auto_grade_passed TINYINT(1) NULL,
  auto_grade_detail TEXT NULL,
  score FLOAT NOT NULL DEFAULT 0,
  execution_time_ms INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_er_student (student_id),
  INDEX idx_er_question (question_id),
  INDEX idx_er_exam (exam_id),
  INDEX idx_er_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS graph_outputs (
  id INT NOT NULL AUTO_INCREMENT,
  execution_id INT NOT NULL,
  student_id INT NOT NULL,
  question_id INT NULL,
  exam_id VARCHAR(100) NULL,
  graph_title VARCHAR(255) NULL,
  graph_type VARCHAR(50) NULL DEFAULT 'matplotlib',
  file_path VARCHAR(500) NULL,
  base64_data LONGTEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_go_exec (execution_id),
  INDEX idx_go_student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS image_outputs (
  id INT NOT NULL AUTO_INCREMENT,
  execution_id INT NOT NULL,
  student_id INT NOT NULL,
  question_id INT NULL,
  exam_id VARCHAR(100) NULL,
  image_label VARCHAR(255) NULL,
  file_path VARCHAR(500) NULL,
  base64_data LONGTEXT NULL,
  mime_type VARCHAR(50) NULL DEFAULT 'image/png',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_io_exec (execution_id),
  INDEX idx_io_student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS student_metrics (
  id INT NOT NULL AUTO_INCREMENT,
  execution_id INT NOT NULL,
  student_id INT NOT NULL,
  question_id INT NULL,
  exam_id VARCHAR(100) NULL,
  metric_name VARCHAR(100) NOT NULL,
  metric_value DOUBLE NOT NULL DEFAULT 0,
  metric_unit VARCHAR(50) NULL,
  domain VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_sm_exec (execution_id),
  INDEX idx_sm_student (student_id),
  INDEX idx_sm_domain (domain)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS runtime_logs (
  id INT NOT NULL AUTO_INCREMENT,
  execution_id INT NOT NULL,
  log_level VARCHAR(20) NOT NULL DEFAULT 'INFO',
  message TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_rl_exec (execution_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plagiarism_results (
  id INT NOT NULL AUTO_INCREMENT,
  exam_id VARCHAR(100) NULL,
  question_id INT NULL,
  student_id_a INT NOT NULL,
  student_id_b INT NOT NULL,
  similarity_pct DOUBLE NOT NULL DEFAULT 0,
  flagged TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pair (exam_id, question_id, student_id_a, student_id_b),
  INDEX idx_pr_exam (exam_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS question_datasets (
  id INT NOT NULL AUTO_INCREMENT,
  question_id INT NULL,
  dataset_type VARCHAR(50) NOT NULL DEFAULT 'csv',
  dataset_name VARCHAR(255) NOT NULL,
  dataset_path VARCHAR(500) NOT NULL,
  dataset_size BIGINT NULL DEFAULT 0,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_qd_question (question_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================
-- 5. Safe MySQL 8.0 Column Patches
-- ==============================

DROP PROCEDURE IF EXISTS college_add_col_if_missing;
DELIMITER $$
CREATE PROCEDURE college_add_col_if_missing(
  IN p_table VARCHAR(64),
  IN p_column VARCHAR(64),
  IN p_definition TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = p_table
      AND column_name = p_column
  ) THEN
    SET @sql = CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN ', p_definition);
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

CALL college_add_col_if_missing('students', 'email', '`email` VARCHAR(255) NULL UNIQUE AFTER `full_name`');
CALL college_add_col_if_missing('questions', 'programming_language', '`programming_language` VARCHAR(64) NULL AFTER `subject`');
CALL college_add_col_if_missing('questions', 'time_limit', '`time_limit` INT NOT NULL DEFAULT 15');
CALL college_add_col_if_missing('questions', 'exam_date', '`exam_date` DATE NULL');
CALL college_add_col_if_missing('questions', 'question_type', '`question_type` VARCHAR(16) NOT NULL DEFAULT ''mcq''');
CALL college_add_col_if_missing('questions', 'options', '`options` JSON NULL');
CALL college_add_col_if_missing('questions', 'correct_answer_index', '`correct_answer_index` INT NULL');
CALL college_add_col_if_missing('questions', 'accepted_answers', '`accepted_answers` JSON NULL');
CALL college_add_col_if_missing('exam_configs', 'question_count', '`question_count` INT DEFAULT NULL');
CALL college_add_col_if_missing('exam_configs', 'show_previous_scores', '`show_previous_scores` TINYINT(1) NOT NULL DEFAULT 0');
CALL college_add_col_if_missing('responses', 'answers', '`answers` JSON NULL');
CALL college_add_col_if_missing('responses', 'exam_date', '`exam_date` DATE NULL');
CALL college_add_col_if_missing('departments', 'admin_username', '`admin_username` VARCHAR(128) NULL');
CALL college_add_col_if_missing('departments', 'admin_password', '`admin_password` VARCHAR(255) NULL');
CALL college_add_col_if_missing('coding_practice_questions', 'is_deleted', '`is_deleted` TINYINT(1) NOT NULL DEFAULT 0');
CALL college_add_col_if_missing('coding_practice_questions', 'updated_at', '`updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');

DROP PROCEDURE IF EXISTS college_add_col_if_missing;

-- ==============================
-- 6. Leaderboard Views (MySQL 8.0)
-- ==============================

CREATE OR REPLACE VIEW v_leaderboard AS
SELECT
  s.id AS student_id,
  s.full_name AS name,
  s.roll_number,
  s.department,
  SUM(cs.score) AS total_score,
  COUNT(*) AS submissions,
  MIN(cs.execution_time) AS best_time,
  MIN(cs.memory) AS best_memory,
  MAX(cs.created_at) AS last_submitted
FROM code_submissions cs
JOIN students s ON (s.id = cs.student_id OR s.roll_number = cs.student_id)
GROUP BY s.id, s.full_name, s.roll_number, s.department
ORDER BY total_score DESC, best_time ASC;

CREATE OR REPLACE VIEW v_leaderboard_best AS
WITH BestSubmissions AS (
  SELECT
    student_id,
    question_id,
    exam_id,
    MAX(score) AS max_score,
    MIN(execution_time) AS min_time,
    MAX(created_at) AS last_submit
  FROM code_submissions
  GROUP BY student_id, question_id, exam_id
)
SELECT
  s.id AS student_id,
  s.full_name AS name,
  s.roll_number,
  s.department,
  bs.exam_id,
  SUM(bs.max_score) AS total_score,
  COUNT(DISTINCT bs.question_id) AS problems_solved,
  SUM(bs.min_time) AS total_time,
  MAX(bs.last_submit) AS last_activity
FROM students s
JOIN BestSubmissions bs ON (s.id = bs.student_id OR s.roll_number = bs.student_id)
GROUP BY s.id, s.full_name, s.roll_number, s.department, bs.exam_id
ORDER BY total_score DESC, total_time ASC;

-- ==============================
-- 7. Seed Default Lookup Data
-- ==============================

INSERT IGNORE INTO departments (label, value) VALUES
  ('CSE (AI & ML)', 'CSE(AI&ML)'),
  ('CSE (Data Science)', 'CSE(DataScience)');

INSERT IGNORE INTO sections (label, value) VALUES
  ('Section A', 'A'),
  ('Section B', 'B');

INSERT IGNORE INTO years (label, value) VALUES
  ('1st Year', '1'),
  ('2nd Year', '2'),
  ('3rd Year', '3'),
  ('4th Year', '4');

INSERT IGNORE INTO semesters (label, value) VALUES
  ('Sem I', '1'),
  ('Sem II', '2');

INSERT IGNORE INTO subjects (department_value, year_value, semester_value, label, value) VALUES
  ('CSE(AI&ML)', '1', '1', 'Programming for Problem Solving', 'Programming for Problem Solving'),
  ('CSE(AI&ML)', '1', '1', 'Engineering Mathematics I', 'Engineering Mathematics I'),
  ('CSE(AI&ML)', '1', '1', 'Physics for Computing', 'Physics for Computing'),
  ('CSE(AI&ML)', '1', '1', 'Basic Electrical Engineering', 'Basic Electrical Engineering'),
  ('CSE(AI&ML)', '1', '1', 'Introduction to AI', 'Introduction to AI'),
  ('CSE(AI&ML)', '1', '2', 'Data Structures', 'Data Structures'),
  ('CSE(AI&ML)', '1', '2', 'Engineering Mathematics II', 'Engineering Mathematics II'),
  ('CSE(AI&ML)', '1', '2', 'Digital Logic Design', 'Digital Logic Design'),
  ('CSE(AI&ML)', '1', '2', 'Object Oriented Programming', 'Object Oriented Programming'),
  ('CSE(AI&ML)', '1', '2', 'Python for AI', 'Python for AI'),
  ('CSE(AI&ML)', '2', '1', 'Discrete Mathematics', 'Discrete Mathematics'),
  ('CSE(AI&ML)', '2', '1', 'Database Management Systems', 'Database Management Systems'),
  ('CSE(AI&ML)', '2', '1', 'Computer Organization', 'Computer Organization'),
  ('CSE(AI&ML)', '2', '1', 'Probability & Statistics', 'Probability & Statistics'),
  ('CSE(AI&ML)', '2', '1', 'Machine Learning I', 'Machine Learning I'),
  ('CSE(AI&ML)', '2', '2', 'Discrete Mathematics', 'Discrete Mathematics'),
  ('CSE(AI&ML)', '2', '2', 'Object Oriented Programming through JAVA', 'Object Oriented Programming through JAVA'),
  ('CSE(AI&ML)', '2', '2', 'Operating Systems', 'Operating Systems'),
  ('CSE(AI&ML)', '2', '2', 'Computer Organization and Architecture', 'Computer Organization and Architecture'),
  ('CSE(AI&ML)', '2', '2', 'Artificial Intelligence', 'Artificial Intelligence'),
  ('CSE(AI&ML)', '3', '1', 'Artificial Intelligence', 'Artificial Intelligence'),
  ('CSE(AI&ML)', '3', '1', 'Machine Learning II', 'Machine Learning II'),
  ('CSE(AI&ML)', '3', '1', 'Natural Language Processing', 'Natural Language Processing'),
  ('CSE(AI&ML)', '3', '1', 'Computer Vision', 'Computer Vision'),
  ('CSE(AI&ML)', '3', '1', 'Software Engineering', 'Software Engineering'),
  ('CSE(AI&ML)', '3', '2', 'Managerial Economics and Financial Analysis', 'Managerial Economics and Financial Analysis'),
  ('CSE(AI&ML)', '3', '2', 'Automata and Compiler Design', 'Automata and Compiler Design'),
  ('CSE(AI&ML)', '3', '2', 'Neural Networks and Deep Learning', 'Neural Networks and Deep Learning'),
  ('CSE(AI&ML)', '3', '2', 'Cryptography and Network Security', 'Cryptography and Network Security'),
  ('CSE(AI&ML)', '3', '2', 'Disaster Management', 'Disaster Management'),
  ('CSE(AI&ML)', '3', '2', 'Introduction to Data Analytics', 'Introduction to Data Analytics'),
  ('CSE(AI&ML)', '4', '1', 'Advanced Deep Learning', 'Advanced Deep Learning'),
  ('CSE(AI&ML)', '4', '1', 'Generative AI', 'Generative AI'),
  ('CSE(AI&ML)', '4', '1', 'Ethics in AI', 'Ethics in AI'),
  ('CSE(AI&ML)', '4', '1', 'Data Mining', 'Data Mining'),
  ('CSE(AI&ML)', '4', '1', 'Project Management', 'Project Management'),
  ('CSE(AI&ML)', '4', '2', 'Entrepreneurship and Project Management', 'Entrepreneurship and Project Management'),
  ('CSE(AI&ML)', '4', '2', 'Software Testing Methodologies', 'Software Testing Methodologies'),
  ('CSE(AI&ML)', '4', '2', 'Environmental Impact Assessment', 'Environmental Impact Assessment'),
  ('CSE(DataScience)', '1', '1', 'Programming for Problem Solving', 'Programming for Problem Solving'),
  ('CSE(DataScience)', '1', '1', 'Engineering Mathematics I', 'Engineering Mathematics I'),
  ('CSE(DataScience)', '1', '1', 'Physics for Data Science', 'Physics for Data Science'),
  ('CSE(DataScience)', '1', '1', 'Basic Electronics', 'Basic Electronics'),
  ('CSE(DataScience)', '1', '1', 'Introduction to Data Science', 'Introduction to Data Science'),
  ('CSE(DataScience)', '1', '2', 'Data Structures', 'Data Structures'),
  ('CSE(DataScience)', '1', '2', 'Engineering Mathematics II', 'Engineering Mathematics II'),
  ('CSE(DataScience)', '1', '2', 'Statistics Basics', 'Statistics Basics'),
  ('CSE(DataScience)', '1', '2', 'Object Oriented Programming', 'Object Oriented Programming'),
  ('CSE(DataScience)', '1', '2', 'Python for Data Analysis', 'Python for Data Analysis'),
  ('CSE(DataScience)', '2', '1', 'Database Management Systems', 'Database Management Systems'),
  ('CSE(DataScience)', '2', '1', 'Probability & Statistics', 'Probability & Statistics'),
  ('CSE(DataScience)', '2', '1', 'Data Warehousing', 'Data Warehousing'),
  ('CSE(DataScience)', '2', '1', 'Exploratory Data Analysis', 'Exploratory Data Analysis'),
  ('CSE(DataScience)', '2', '1', 'Machine Learning I', 'Machine Learning I'),
  ('CSE(DataScience)', '2', '2', 'Discrete Mathematics', 'Discrete Mathematics'),
  ('CSE(DataScience)', '2', '2', 'Object Oriented Programming through JAVA', 'Object Oriented Programming through JAVA'),
  ('CSE(DataScience)', '2', '2', 'Operating Systems', 'Operating Systems'),
  ('CSE(DataScience)', '2', '2', 'Computer Organization and Architecture', 'Computer Organization and Architecture'),
  ('CSE(DataScience)', '2', '2', 'Data Handling Visualization', 'Data Handling Visualization'),
  ('CSE(DataScience)', '3', '1', 'Data Mining', 'Data Mining'),
  ('CSE(DataScience)', '3', '1', 'Machine Learning II', 'Machine Learning II'),
  ('CSE(DataScience)', '3', '1', 'Business Intelligence', 'Business Intelligence'),
  ('CSE(DataScience)', '3', '1', 'Time Series Analysis', 'Time Series Analysis'),
  ('CSE(DataScience)', '3', '1', 'Software Engineering', 'Software Engineering'),
  ('CSE(DataScience)', '3', '2', 'Managerial Economics and Financial Analysis', 'Managerial Economics and Financial Analysis'),
  ('CSE(DataScience)', '3', '2', 'Data Science', 'Data Science'),
  ('CSE(DataScience)', '3', '2', 'Predictive Analytics', 'Predictive Analytics'),
  ('CSE(DataScience)', '3', '2', 'Spatial and Multimedia Databases', 'Spatial and Multimedia Databases'),
  ('CSE(DataScience)', '3', '2', 'Disaster Management', 'Disaster Management'),
  ('CSE(DataScience)', '3', '2', 'Introduction to Data Analytics', 'Introduction to Data Analytics'),
  ('CSE(DataScience)', '4', '1', 'Advanced Analytics', 'Advanced Analytics'),
  ('CSE(DataScience)', '4', '1', 'Deep Learning for Data Science', 'Deep Learning for Data Science'),
  ('CSE(DataScience)', '4', '1', 'NLP for Data Science', 'NLP for Data Science'),
  ('CSE(DataScience)', '4', '1', 'Data Ethics', 'Data Ethics'),
  ('CSE(DataScience)', '4', '1', 'Project Management', 'Project Management'),
  ('CSE(DataScience)', '4', '2', 'Entrepreneurship and Project Management', 'Entrepreneurship and Project Management'),
  ('CSE(DataScience)', '4', '2', 'Data Stream Mining', 'Data Stream Mining'),
  ('CSE(DataScience)', '4', '2', 'Environmental Impact Assessment', 'Environmental Impact Assessment');
