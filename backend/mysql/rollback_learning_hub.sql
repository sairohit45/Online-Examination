-- Safe rollback for GNITS Learning & Practice Hub.
-- Drops ONLY learning_* tables in reverse foreign-key dependency order.
-- Existing examination, student, department, coding, and ML tables remain untouched.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS learning_contact_enquiries;
DROP TABLE IF EXISTS learning_assistant_messages;
DROP TABLE IF EXISTS learning_import_logs;
DROP TABLE IF EXISTS learning_faculty_assignments;
DROP TABLE IF EXISTS learning_faculty_users;
DROP TABLE IF EXISTS learning_content_reports;
DROP TABLE IF EXISTS learning_content_reviews;
DROP TABLE IF EXISTS learning_practice_attempts;
DROP TABLE IF EXISTS learning_bookmarks;
DROP TABLE IF EXISTS learning_student_progress;
DROP TABLE IF EXISTS learning_lab_experiments;
DROP TABLE IF EXISTS learning_coding_test_cases;
DROP TABLE IF EXISTS learning_coding_problems;
DROP TABLE IF EXISTS learning_question_options;
DROP TABLE IF EXISTS learning_practice_questions;
DROP TABLE IF EXISTS learning_resources;
DROP TABLE IF EXISTS learning_examples;
DROP TABLE IF EXISTS learning_content;
DROP TABLE IF EXISTS learning_source_mappings;
DROP TABLE IF EXISTS learning_subtopics;
DROP TABLE IF EXISTS learning_topics;
DROP TABLE IF EXISTS learning_units;
DROP TABLE IF EXISTS learning_subjects;

SET FOREIGN_KEY_CHECKS = 1;
