/**
 * backend/services/learningImportService.js
 * Transactional, idempotent syllabus catalogue importer (Stages 6-7) and
 * separated reviewed content-batch importer (Stages 8-12).
 */
'use strict';

const db = require('../config/db');
const { getUnifiedCatalog } = require('../data/catalog');
const labDetails = require('../data/contentPacks/labDetails');
const packProgrammingAndDSA = require('../data/contentPacks/packProgrammingAndDSA');
const packCoreCS = require('../data/contentPacks/packCoreCS');
const packMathAndAI = require('../data/contentPacks/packMathAndAI');
const packSystemsAndCloud = require('../data/contentPacks/packSystemsAndCloud');
const packElectronicsAndHumanities = require('../data/contentPacks/packElectronicsAndHumanities');

const ALL_CONTENT_PACKS = [
  ...packProgrammingAndDSA,
  ...packCoreCS,
  ...packMathAndAI,
  ...packSystemsAndCloud,
  ...packElectronicsAndHumanities,
];

function jsonOrNull(val) {
  if (val === undefined || val === null) return null;
  return JSON.stringify(val);
}

/**
 * Computes dry-run diff or runs transactional catalogue import for all 143 canonical subjects,
 * 555+ units, 27 official lab suites, official topics/subtopics, and 354 internal source mappings.
 */
async function importUnifiedCatalog({ importedBy = 'system', dryRun = false } = {}) {
  const catalog = getUnifiedCatalog();
  const batchId = `r22-${Date.now()}`;

  const totals = {
    batchId,
    dryRun: Boolean(dryRun),
    subjectsCount: catalog.length,
    unitsCount: catalog.reduce((acc, s) => acc + s.units.length, 0),
    topicsCount: catalog.reduce((acc, s) => acc + s.units.reduce((uAcc, u) => uAcc + u.topics.length, 0), 0),
    subtopicsCount: catalog.reduce(
      (acc, s) =>
        acc +
        s.units.reduce(
          (uAcc, u) => uAcc + u.topics.reduce((tAcc, t) => tAcc + (t.subtopics?.length || 0), 0),
          0
        ),
      0
    ),
    sourceMappingsCount: catalog.reduce((acc, s) => acc + (s.sources?.length || 0), 0),
    labsCount: catalog.reduce((acc, s) => acc + (s.labs?.length || 0), 0),
    subjectsUpserted: 0,
    unitsUpserted: 0,
    topicsUpserted: 0,
    errors: [],
  };

  if (dryRun) {
    return totals;
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    for (const subj of catalog) {
      try {
        const [subjRes] = await conn.query(
          `INSERT INTO learning_subjects
            (slug, title, short_title, browse_category, subject_kind, introduction, overview,
             what_you_will_learn, prerequisites, important_concepts, is_popular, is_public,
             publish_status, display_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'published', ?)
           ON DUPLICATE KEY UPDATE
             id = LAST_INSERT_ID(id),
             title = VALUES(title),
             short_title = VALUES(short_title),
             browse_category = VALUES(browse_category),
             subject_kind = VALUES(subject_kind),
             introduction = COALESCE(learning_subjects.introduction, VALUES(introduction)),
             overview = COALESCE(learning_subjects.overview, VALUES(overview)),
             what_you_will_learn = VALUES(what_you_will_learn),
             prerequisites = VALUES(prerequisites),
             important_concepts = VALUES(important_concepts),
             is_popular = VALUES(is_popular),
             display_order = VALUES(display_order)`,
          [
            subj.slug,
            subj.title,
            subj.shortTitle,
            subj.browseCategory,
            subj.subjectKind,
            subj.introduction,
            subj.overview,
            jsonOrNull(subj.whatYouWillLearn),
            jsonOrNull(subj.prerequisites),
            jsonOrNull(subj.importantConcepts),
            subj.isPopular ? 1 : 0,
            subj.order,
          ]
        );
        const subjectId = subjRes.insertId;
        totals.subjectsUpserted += 1;

        const orderedTopicIds = [];
        let firstUnitId = null;

        for (const unit of subj.units) {
          const [unitRes] = await conn.query(
            `INSERT INTO learning_units
              (subject_id, unit_number, slug, title, summary, approx_hours, is_lab_unit, publish_status, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?)
             ON DUPLICATE KEY UPDATE
               id = LAST_INSERT_ID(id),
               title = VALUES(title),
               summary = VALUES(summary),
               approx_hours = VALUES(approx_hours),
               is_lab_unit = VALUES(is_lab_unit),
               display_order = VALUES(display_order)`,
            [
              subjectId,
              unit.unitNumber,
              unit.slug,
              unit.title,
              unit.summary || null,
              unit.hours || null,
              unit.isLabUnit ? 1 : 0,
              unit.displayOrder,
            ]
          );
          const unitId = unitRes.insertId;
          if (!firstUnitId) firstUnitId = unitId;
          totals.unitsUpserted += 1;

          for (const topic of unit.topics) {
            const [topicRes] = await conn.query(
              `INSERT INTO learning_topics
                (subject_id, unit_id, slug, title, difficulty, estimated_read_mins,
                 is_official_syllabus, syllabus_origin_type, syllabus_status, publish_status,
                 has_code_examples, has_lab_exercises, display_order)
               VALUES (?, ?, ?, ?, ?, ?, 1, 'official_syllabus', ?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE
                 id = LAST_INSERT_ID(id),
                 unit_id = VALUES(unit_id),
                 title = VALUES(title),
                 estimated_read_mins = VALUES(estimated_read_mins),
                 has_lab_exercises = GREATEST(learning_topics.has_lab_exercises, VALUES(has_lab_exercises)),
                 display_order = VALUES(display_order)`,
              [
                subjectId,
                unitId,
                topic.slug,
                topic.title,
                topic.difficulty || 'Intermediate',
                topic.estimatedReadMins || 12,
                topic.syllabusStatus === 'missing_in_pdf' ? 'missing_in_pdf' : 'awaiting_content',
                topic.publishStatus || 'published',
                topic.hasCodeExamples ? 1 : 0,
                topic.hasLabExercises ? 1 : 0,
                topic.displayOrder,
              ]
            );
            const topicId = topicRes.insertId;
            orderedTopicIds.push(topicId);
            totals.topicsUpserted += 1;

            for (const sub of topic.subtopics || []) {
              await conn.query(
                `INSERT INTO learning_subtopics (topic_id, slug, title, content_origin, display_order)
                 VALUES (?, ?, ?, 'official_syllabus', ?)
                 ON DUPLICATE KEY UPDATE title = VALUES(title), display_order = VALUES(display_order)`,
                [topicId, sub.slug, sub.title, sub.displayOrder]
              );
            }
          }
        }

        // Link prev/next topics sequentially inside this subject
        for (let i = 0; i < orderedTopicIds.length; i += 1) {
          const prevId = i > 0 ? orderedTopicIds[i - 1] : null;
          const nextId = i < orderedTopicIds.length - 1 ? orderedTopicIds[i + 1] : null;
          await conn.query(
            'UPDATE learning_topics SET prev_topic_id = ?, next_topic_id = ? WHERE id = ?',
            [prevId, nextId, orderedTopicIds[i]]
          );
        }

        // Upsert internal PDF source mappings (strictly for Admin/Audit coverage dashboard)
        for (const src of subj.sources || []) {
          await conn.query(
            `INSERT INTO learning_source_mappings
              (canonical_subject_id, canonical_unit_id, source_pdf, pdf_pages, program_branch,
               year_sem, course_group, subject_code, credits, offering_dept, original_subject_name,
               extraction_status, verification_notes, import_batch_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               pdf_pages = VALUES(pdf_pages),
               credits = VALUES(credits),
               offering_dept = VALUES(offering_dept),
               original_subject_name = VALUES(original_subject_name),
               extraction_status = VALUES(extraction_status),
               verification_notes = VALUES(verification_notes),
               import_batch_id = VALUES(import_batch_id)`,
            [
              subjectId,
              firstUnitId,
              src.pdf,
              src.pages,
              src.branch,
              src.yearSem,
              src.group,
              src.code,
              Number(src.credits || 0),
              src.offeringDept || null,
              subj.title,
              src.status || 'verified',
              src.notes || null,
              batchId,
            ]
          );
        }

        // Seed official lab experiments for laboratory subjects
        if (subj.subjectKind === 'lab' && Array.isArray(subj.labs) && subj.labs.length > 0) {
          const [existingLabs] = await conn.query(
            'SELECT id, experiment_number, is_official_syllabus FROM learning_lab_experiments WHERE subject_id = ?',
            [subjectId]
          );
          const existingByKey = new Map(
            existingLabs.map((r) => [`${r.is_official_syllabus}:${r.experiment_number}`, r.id])
          );
          const detailPack = labDetails[subj.slug] || null;

          for (let lIdx = 0; lIdx < subj.labs.length; lIdx += 1) {
            const lab = subj.labs[lIdx];
            const extra = detailPack?.byNum?.[lab.num] || null;
            const theory =
              extra?.theory ||
              detailPack?.defaultTheory ||
              `Official laboratory module: ${lab.title}. Objective: ${lab.objective}`;
            const procedure = extra?.procedureSteps || [
              `Review theoretical background and required apparatus/tools (${(lab.tools || []).join(', ') || 'Lab Workbench'}).`,
              `Prepare clean input data / setup matching ${lab.title}.`,
              `Execute solution step by step and capture actual outputs cleanly for viva defense.`,
            ];
            const key = `1:${lab.num}`;
            const matchingTopicId = orderedTopicIds[lIdx] || null;
            if (!existingByKey.has(key)) {
              await conn.query(
                `INSERT INTO learning_lab_experiments
                  (subject_id, unit_id, topic_id, experiment_number, title, is_official_syllabus,
                   objective, theory, required_tools, procedure_steps, implementation_code,
                   code_language, expected_output, viva_questions, publish_status, display_order)
                 VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
                [
                  subjectId,
                  firstUnitId,
                  matchingTopicId,
                  lab.num,
                  lab.title,
                  lab.objective,
                  theory,
                  jsonOrNull(lab.tools || []),
                  jsonOrNull(procedure),
                  extra?.implementationCode || null,
                  extra?.codeLanguage || lab.codeLanguage || null,
                  extra?.expectedOutput || null,
                  jsonOrNull(extra?.vivaQuestions || []),
                  lIdx + 1,
                ]
              );
            }
          }

          // Clearly distinct Additional Practice exercises (is_official_syllabus = 0)
          for (let pIdx = 0; pIdx < (detailPack?.additionalPractice || []).length; pIdx += 1) {
            const prac = detailPack.additionalPractice[pIdx];
            const key = `0:${prac.experimentNumber}`;
            if (!existingByKey.has(key)) {
              await conn.query(
                `INSERT INTO learning_lab_experiments
                  (subject_id, unit_id, topic_id, experiment_number, title, is_official_syllabus,
                   objective, theory, required_tools, procedure_steps, implementation_code,
                   code_language, expected_output, viva_questions, publish_status, display_order)
                 VALUES (?, ?, NULL, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
                [
                  subjectId,
                  firstUnitId,
                  prac.experimentNumber,
                  prac.title,
                  prac.objective,
                  prac.theory || null,
                  jsonOrNull(prac.tools || []),
                  jsonOrNull(prac.procedureSteps || []),
                  prac.implementationCode || null,
                  prac.codeLanguage || null,
                  prac.expectedOutput || null,
                  jsonOrNull(prac.vivaQuestions || []),
                  100 + pIdx,
                ]
              );
            }
          }
        }
      } catch (subjErr) {
        totals.errors.push(`${subj.slug}: ${subjErr.message}`);
      }
    }

    await conn.query(
      `INSERT INTO learning_import_logs
        (batch_id, imported_by, source_files, subjects_upserted, units_upserted, topics_upserted, errors_count, error_details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        batchId,
        importedBy,
        JSON.stringify(['CSE.pdf', 'CSD.pdf', 'CSM.pdf']),
        totals.subjectsUpserted,
        totals.unitsUpserted,
        totals.topicsUpserted,
        totals.errors.length,
        jsonOrNull(totals.errors),
      ]
    );

    await conn.commit();
    await seedDepartmentsYearsSemestersAndOfferings();
    return totals;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Stages 8-12: Imports reviewed curated educational content packs into matching official topics.
 * Leaves topics outside authored batches cleanly in awaiting_content state (no fake boilerplate).
 */
async function importReviewedContentPacks({ importedBy = 'system_content_import' } = {}) {
  const conn = await db.getConnection();
  const stats = { packsProcessed: 0, topicsEnriched: 0, questionsAdded: 0, codingAdded: 0, unmatched: [] };

  try {
    await conn.beginTransaction();

    for (const pack of ALL_CONTENT_PACKS) {
      stats.packsProcessed += 1;
      const [topicRows] = await conn.query(
        `SELECT t.id AS topic_id, t.subject_id, t.unit_id, t.title
         FROM learning_topics t
         INNER JOIN learning_subjects s ON s.id = t.subject_id
         INNER JOIN learning_units u ON u.id = t.unit_id
         WHERE s.slug = ? AND u.unit_number = ?
         ORDER BY (LOWER(t.title) LIKE ?) DESC, t.display_order ASC
         LIMIT 1`,
        [pack.subjectSlug, pack.unitNumber, `%${String(pack.topicMatch || '').toLowerCase()}%`]
      );

      if (!topicRows.length) {
        stats.unmatched.push(`${pack.subjectSlug} U${pack.unitNumber} (${pack.topicMatch})`);
        continue;
      }

      const { topic_id: topicId, subject_id: subjectId } = topicRows[0];
      const c = pack.content;

      await conn.query(
        `INSERT INTO learning_content
          (topic_id, version, content_status, author_role, author_identifier, reviewer_identifier,
           introduction, learning_objectives, prerequisites, detailed_explanation,
           important_definitions, key_concepts, step_by_step_explanation, diagram_specs,
           real_world_applications, common_mistakes, important_points, revision_notes, summary,
           is_official_approved, published_at)
         VALUES (?, 1, 'published', 'system_import', ?, 'curriculum-review',
                 ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE
           content_status = 'published',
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
           revision_notes = VALUES(revision_notes),
           summary = VALUES(summary),
           is_official_approved = 1`,
        [
          topicId,
          importedBy,
          c.introduction,
          jsonOrNull(c.learningObjectives),
          jsonOrNull(c.prerequisites),
          c.detailedExplanation,
          jsonOrNull(c.importantDefinitions),
          jsonOrNull(c.keyConcepts),
          c.stepByStepExplanation || null,
          jsonOrNull(c.diagramSpecs || []),
          jsonOrNull(c.realWorldApplications || []),
          jsonOrNull(c.commonMistakes || []),
          jsonOrNull(c.importantPoints || []),
          c.revisionNotes || null,
          c.summary || null,
        ]
      );

      // Replace examples idempotently if empty for topic
      const [existingEx] = await conn.query('SELECT COUNT(*) AS cnt FROM learning_examples WHERE topic_id = ?', [topicId]);
      let hasCodeEx = false;
      if ((existingEx[0]?.cnt || 0) === 0 && Array.isArray(pack.examples)) {
        for (let i = 0; i < pack.examples.length; i += 1) {
          const ex = pack.examples[i];
          if (ex.codeSnippet) hasCodeEx = true;
          await conn.query(
            `INSERT INTO learning_examples
              (topic_id, example_type, title, problem_statement, solution_steps,
               code_language, code_snippet, expected_output, code_explanation, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              topicId,
              ex.exampleType || 'worked',
              ex.title,
              ex.problemStatement,
              ex.solutionSteps || null,
              ex.codeLanguage || null,
              ex.codeSnippet || null,
              ex.expectedOutput || null,
              ex.codeExplanation || null,
              i + 1,
            ]
          );
        }
      } else {
        hasCodeEx = Boolean(pack.examples?.some((e) => e.codeSnippet));
      }

      // Insert practice questions & MCQs if none exist yet for this topic
      const [existingQ] = await conn.query(
        'SELECT COUNT(*) AS cnt FROM learning_practice_questions WHERE topic_id = ?',
        [topicId]
      );
      let hasMcq = false;
      let hasPractice = false;
      if ((existingQ[0]?.cnt || 0) === 0 && Array.isArray(pack.practiceQuestions)) {
        for (const pq of pack.practiceQuestions) {
          hasPractice = true;
          if (pq.questionType === 'mcq') hasMcq = true;
          const [qRes] = await conn.query(
            `INSERT INTO learning_practice_questions
              (subject_id, topic_id, question_type, difficulty, marks, question_text,
               model_answer, step_by_step_solution, explanation, publish_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
            [
              subjectId,
              topicId,
              pq.questionType,
              pq.difficulty || 'Medium',
              pq.marks || 1,
              pq.questionText,
              pq.modelAnswer || null,
              pq.stepByStepSolution || null,
              pq.explanation || null,
            ]
          );
          const qId = qRes.insertId;
          stats.questionsAdded += 1;

          if (Array.isArray(pq.options)) {
            for (let oIdx = 0; oIdx < pq.options.length; oIdx += 1) {
              const opt = pq.options[oIdx];
              await conn.query(
                `INSERT INTO learning_question_options (question_id, option_index, option_text, is_correct)
                 VALUES (?, ?, ?, ?)`,
                [qId, oIdx, opt.text, opt.isCorrect ? 1 : 0]
              );
            }
          }
        }
      } else {
        hasMcq = Boolean(pack.practiceQuestions?.some((q) => q.questionType === 'mcq'));
        hasPractice = (existingQ[0]?.cnt || 0) > 0;
      }

      // Insert linked Judge0 / ML Sandbox coding problems
      let hasCoding = false;
      if (Array.isArray(pack.codingProblems)) {
        for (const cp of pack.codingProblems) {
          hasCoding = true;
          const [cpRes] = await conn.query(
            `INSERT INTO learning_coding_problems
              (subject_id, topic_id, slug, title, difficulty, execution_engine, ml_domain,
               problem_description, input_format, output_format, constraints_text,
               sample_input, sample_output, example_explanation, starter_code_json,
               supported_languages, publish_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')
             ON DUPLICATE KEY UPDATE
               id = LAST_INSERT_ID(id),
               title = VALUES(title),
               problem_description = VALUES(problem_description),
               starter_code_json = VALUES(starter_code_json)`,
            [
              subjectId,
              topicId,
              cp.slug,
              cp.title,
              cp.difficulty || 'Easy',
              cp.executionEngine || 'judge0',
              cp.mlDomain || null,
              cp.problemDescription,
              cp.inputFormat || null,
              cp.outputFormat || null,
              cp.constraintsText || null,
              cp.sampleInput || '',
              cp.sampleOutput || '',
              cp.exampleExplanation || null,
              jsonOrNull(cp.starterCode || {}),
              jsonOrNull(cp.supportedLanguages || ['python']),
            ]
          );
          const cpId = cpRes.insertId;
          stats.codingAdded += 1;

          const [existingTc] = await conn.query(
            'SELECT COUNT(*) AS cnt FROM learning_coding_test_cases WHERE coding_problem_id = ?',
            [cpId]
          );
          if ((existingTc[0]?.cnt || 0) === 0 && Array.isArray(cp.testCases)) {
            for (let tcIdx = 0; tcIdx < cp.testCases.length; tcIdx += 1) {
              const tc = cp.testCases[tcIdx];
              await conn.query(
                `INSERT INTO learning_coding_test_cases
                  (coding_problem_id, is_hidden, input_data, expected_output, display_order)
                 VALUES (?, ?, ?, ?, ?)`,
                [cpId, tc.isHidden ? 1 : 0, tc.input || '', tc.expected || '', tcIdx + 1]
              );
            }
          }
        }
      }

      await conn.query(
        `UPDATE learning_topics
         SET syllabus_status = 'verified',
             publish_status = 'published',
             has_full_content = 1,
             content_batch = ?,
             difficulty = ?,
             has_code_examples = GREATEST(has_code_examples, ?),
             has_practice = GREATEST(has_practice, ?),
             has_mcq = GREATEST(has_mcq, ?),
             has_coding_problems = GREATEST(has_coding_problems, ?)
         WHERE id = ?`,
        [
          pack.batch,
          pack.difficulty || 'Intermediate',
          hasCodeEx ? 1 : 0,
          hasPractice ? 1 : 0,
          hasMcq ? 1 : 0,
          hasCoding ? 1 : 0,
          topicId,
        ]
      );
      stats.topicsEnriched += 1;
    }

    await conn.commit();
    return stats;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function seedDepartmentsYearsSemestersAndOfferings() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const depts = [
      {
        code: 'CSE',
        name: 'Computer Science and Engineering',
        shortName: 'CSE',
        description: 'Core Computer Science, Systems, Algorithms, Security, Vision, and Cloud Engineering.',
        order: 1,
      },
      {
        code: 'CSD',
        name: 'Computer Science and Engineering (Data Science)',
        shortName: 'CSE (Data Science)',
        description: 'Data Science, Statistical Modeling, Predictive Analytics, Big Data, and Data Engineering.',
        order: 2,
      },
      {
        code: 'CSM',
        name: 'Computer Science and Engineering (Artificial Intelligence and Machine Learning)',
        shortName: 'CSE (AI & ML)',
        description: 'Artificial Intelligence, Machine Learning, Neural Networks, Deep Learning, and Reinforcement Learning.',
        order: 3,
      },
    ];

    const deptIdByCode = new Map();
    for (const d of depts) {
      const [res] = await conn.query(
        `INSERT INTO learning_departments (code, name, short_name, description, display_order)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           id = LAST_INSERT_ID(id),
           name = VALUES(name),
           short_name = VALUES(short_name),
           description = VALUES(description),
           display_order = VALUES(display_order)`,
        [d.code, d.name, d.shortName, d.description, d.order]
      );
      deptIdByCode.set(d.code, res.insertId);
    }

    const years = [
      { num: 1, roman: 'I Year', title: 'First Year' },
      { num: 2, roman: 'II Year', title: 'Second Year' },
      { num: 3, roman: 'III Year', title: 'Third Year' },
      { num: 4, roman: 'IV Year', title: 'Fourth Year' },
    ];
    const yearIdByNum = new Map();
    for (const y of years) {
      const [res] = await conn.query(
        `INSERT INTO learning_academic_years (year_number, roman_label, title)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), roman_label = VALUES(roman_label), title = VALUES(title)`,
        [y.num, y.roman, y.title]
      );
      yearIdByNum.set(y.num, res.insertId);
    }

    const sems = [
      { year: 1, semNum: 1, inYear: 1, code: 'I-I', label: 'I Year – I Semester' },
      { year: 1, semNum: 2, inYear: 2, code: 'I-II', label: 'I Year – II Semester' },
      { year: 2, semNum: 3, inYear: 1, code: 'II-I', label: 'II Year – I Semester' },
      { year: 2, semNum: 4, inYear: 2, code: 'II-II', label: 'II Year – II Semester' },
      { year: 3, semNum: 5, inYear: 1, code: 'III-I', label: 'III Year – I Semester' },
      { year: 3, semNum: 6, inYear: 2, code: 'III-II', label: 'III Year – II Semester' },
      { year: 4, semNum: 7, inYear: 1, code: 'IV-I', label: 'IV Year – I Semester' },
      { year: 4, semNum: 8, inYear: 2, code: 'IV-II', label: 'IV Year – II Semester' },
    ];
    const semIdByCode = new Map();
    for (const s of sems) {
      const yId = yearIdByNum.get(s.year);
      const [res] = await conn.query(
        `INSERT INTO learning_semesters (academic_year_id, semester_number, sem_in_year, year_sem_code, label)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           id = LAST_INSERT_ID(id),
           academic_year_id = VALUES(academic_year_id),
           sem_in_year = VALUES(sem_in_year),
           label = VALUES(label)`,
        [yId, s.semNum, s.inYear, s.code, s.label]
      );
      semIdByCode.set(s.code, res.insertId);
    }

    // Seed offerings directly from verified syllabus mappings (CSE.pdf, CSD.pdf, CSM.pdf)
    const [mappings] = await conn.query(
      `SELECT canonical_subject_id, program_branch, year_sem, course_group, subject_code, credits, verification_notes
       FROM learning_source_mappings`
    );

    let offeringsSeeded = 0;
    for (const m of mappings) {
      const deptId = deptIdByCode.get(String(m.program_branch || '').toUpperCase());
      const semId = semIdByCode.get(String(m.year_sem || '').trim());
      if (!deptId || !semId || !m.canonical_subject_id) continue;

      const group = String(m.course_group || 'PC').trim().toUpperCase();
      const isElective = /^(PE|OE)/.test(group) ? 1 : 0;
      const electiveBucket = isElective ? group : null;

      await conn.query(
        `INSERT INTO learning_subject_offerings
          (department_id, semester_id, subject_id, subject_code, course_group, is_elective, elective_bucket, credits, verified_against_pdf, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE
           course_group = VALUES(course_group),
           is_elective = VALUES(is_elective),
           elective_bucket = VALUES(elective_bucket),
           credits = VALUES(credits),
           verified_against_pdf = 1`,
        [
          deptId,
          semId,
          m.canonical_subject_id,
          m.subject_code || 'R22',
          group,
          isElective,
          electiveBucket,
          Number(m.credits || 0),
          m.verification_notes || null,
        ]
      );
      offeringsSeeded += 1;
    }

    await conn.commit();
    return { ok: true, offeringsSeeded };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

let bootSeedPromise = null;

async function ensureInitialLearningSeed() {
  if (bootSeedPromise) return bootSeedPromise;
  bootSeedPromise = (async () => {
    try {
      const [rows] = await db.query('SELECT COUNT(*) AS cnt FROM learning_subjects');
      if ((rows[0]?.cnt || 0) === 0) {
        console.log('[learningImportService] Empty Learning Hub detected; importing unified R22 catalogue...');
        const catRes = await importUnifiedCatalog({ importedBy: 'auto_boot_seed', dryRun: false });
        const contentRes = await importReviewedContentPacks({ importedBy: 'auto_boot_seed' });
        console.log(
          `[learningImportService] Seeded ${catRes.subjectsUpserted} subjects, ${catRes.unitsUpserted} units, ${catRes.topicsUpserted} topics, ${contentRes.topicsEnriched} reviewed topic packs.`
        );
      } else {
        const [offRows] = await db.query('SELECT COUNT(*) AS cnt FROM learning_subject_offerings');
        if ((offRows[0]?.cnt || 0) === 0) {
          const offRes = await seedDepartmentsYearsSemestersAndOfferings();
          console.log(`[learningImportService] Seeded ${offRes.offeringsSeeded} verified Dept/Sem offerings.`);
        }
      }
    } catch (err) {
      bootSeedPromise = null;
      console.error('[learningImportService] auto-seed skipped:', err.message);
    }
  })();
  return bootSeedPromise;
}

module.exports = {
  importUnifiedCatalog,
  importReviewedContentPacks,
  seedDepartmentsYearsSemestersAndOfferings,
  ensureInitialLearningSeed,
};
