/**
 * backend/tests/learning.test.js
 * Structural and security tests for GNITS Learning & Practice Hub.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getUnifiedCatalog } = require('../data/catalog');
const { stripInternalAuditFields } = require('../middleware/learningAuth');
const { buildAcademicPrompt } = require('../services/ollamaService');
const { getAssistantConfig, generateAssistantReply } = require('../services/aiAssistantService');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { enrichTopicPayload } = require('../services/topicKnowledgeEnricher');
const {
  FEEDBACK_TABLE_DDL,
  ensureStudentFeedbackTable,
  saveStudentFeedback,
  listStudentFeedback,
  deleteStudentFeedback,
} = require('../utils/feedbackTable');

test('Unified syllabus catalog covers CSE, CSD, and CSM offerings across semesters with electives flagged', () => {
  const catalog = getUnifiedCatalog();
  const branches = new Set();
  const yearSems = new Set();
  let electiveCount = 0;
  let coreCount = 0;

  for (const subj of catalog) {
    for (const src of subj.sources || []) {
      branches.add(src.branch);
      yearSems.add(src.yearSem);
      if (/^(PE|OE)/.test(src.group)) electiveCount += 1;
      else coreCount += 1;
    }
  }

  assert.deepEqual([...branches].sort(), ['CSD', 'CSE', 'CSM']);
  assert.equal(yearSems.size, 8);
  assert.ok(electiveCount > 0 && coreCount > 0, 'Both core and elective offerings must exist');
});

test('Ollama buildAcademicPrompt constructs grounded context for Telugu, MCQs, and line-by-line code explanation', () => {
  const teluguPrompt = buildAcademicPrompt({
    action: 'telugu',
    department: 'CSM',
    subject: 'Operating Systems',
    unit: 'Unit 4: Synchronization',
    topic: 'Semaphores',
  });
  assert.match(teluguPrompt, /B\.Tech CSM/);
  assert.match(teluguPrompt, /Operating Systems/);
  assert.match(teluguPrompt, /Telugu/);

  const codePrompt = buildAcademicPrompt({
    action: 'explain_code',
    department: 'CSE',
    subject: 'Data Structures',
    topic: 'Binary Search',
    codeSnippet: 'int mid = l + (r - l) / 2;',
  });
  assert.match(codePrompt, /line by line/);
  assert.match(codePrompt, /int mid = l \+ \(r - l\) \/ 2;/);
});

test('Unified syllabus catalog contains exact 143 canonical subjects and 27 labs without duplicate slugs', () => {
  const catalog = getUnifiedCatalog();
  assert.equal(catalog.length, 143);

  const slugs = new Set();
  const topicSlugs = new Set();
  let totalTheoryUnits = 0;
  let totalLabs = 0;

  for (const subj of catalog) {
    assert.ok(subj.slug && !slugs.has(subj.slug), `Duplicate subject slug: ${subj.slug}`);
    slugs.add(subj.slug);

    if (subj.subjectKind === 'lab') {
      totalLabs += 1;
      assert.ok(Array.isArray(subj.labs) && subj.labs.length > 0, `Lab missing experiments: ${subj.slug}`);
    } else if (subj.subjectKind !== 'project' && subj.subjectKind !== 'seminar') {
      totalTheoryUnits += subj.units.length;
      assert.equal(subj.units.length, 5, `Expected 5 units for ${subj.slug}`);
    }

    for (const u of subj.units) {
      assert.ok(u.topics.length >= 1, `Unit missing topics: ${subj.slug} U${u.unitNumber}`);
      for (const t of u.topics) {
        assert.ok(!topicSlugs.has(t.slug), `Duplicate topic slug: ${t.slug}`);
        topicSlugs.add(t.slug);
      }
    }
  }

  assert.equal(totalLabs, 27);
  assert.equal(totalTheoryUnits, 555);
});

test('126EQ code collision remains safely separated into Agile Methodology and Software Testing Methodologies', () => {
  const catalog = getUnifiedCatalog();
  const agile = catalog.find((s) => s.slug === 'agile-methodology');
  const testing = catalog.find((s) => s.slug === 'software-testing-methodologies');

  assert.ok(agile, 'Agile Methodology canonical entry missing');
  assert.ok(testing, 'Software Testing Methodologies canonical entry missing');
  assert.notEqual(agile.slug, testing.slug);
  assert.ok(agile.sources.some((src) => src.code === '126EQ' && src.branch === 'CSE'));
  assert.ok(testing.sources.some((src) => src.code === '126EQ' && src.branch === 'CSD'));
});

test('stripInternalAuditFields recursively removes all restricted academic metadata', () => {
  const dirty = {
    slug: 'operating-systems',
    title: 'Operating Systems',
    subject_code: '124BL',
    program_branch: 'CSE',
    year_sem: 'II-II',
    regulation: 'R22',
    semester: '2',
    branch: 'CSE',
    nested: {
      topic: 'Deadlocks',
      source_pdf: 'CSE.pdf',
      pdf_pages: '121-123',
      credits: 3,
    },
  };

  const clean = stripInternalAuditFields(dirty);
  assert.equal(clean.slug, 'operating-systems');
  assert.equal(clean.title, 'Operating Systems');
  assert.equal(clean.nested.topic, 'Deadlocks');
  for (const forbidden of ['subject_code', 'program_branch', 'year_sem', 'regulation', 'semester', 'branch']) {
    assert.equal(clean[forbidden], undefined);
  }
  assert.equal(clean.nested.source_pdf, undefined);
  assert.equal(clean.nested.pdf_pages, undefined);
  assert.equal(clean.nested.credits, undefined);
});

test('aiAssistantService resolves server-to-server provider config cleanly without exposing secrets', async () => {
  const keys = [
    'N8N_WEBHOOK_URL',
    'OLLAMA_BASE_URL',
    'OLLAMA_MODEL',
    'AI_PROVIDER',
    'GROQ_API_KEY',
    'GROQ_MODEL',
    'GEMINI_API_KEY',
    'OPENAI_API_KEY',
    'HF_TOKEN',
    'HUGGINGFACE_API_KEY',
  ];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));

  try {
    for (const k of keys) delete process.env[k];
    const unconf = getAssistantConfig();
    assert.equal(unconf.configured, false);
    assert.equal(unconf.provider, 'unconfigured');

    // Built-in ChatGPT-style responder answers general & syllabus questions cleanly even when no API key is set
    const introReply = await generateAssistantReply({ sessionId: 'test', message: 'introduce yourself' });
    assert.ok(introReply.reply.includes('GNITS AI'));
    assert.ok(!introReply.reply.includes('N8N_WEBHOOK_URL'));

    const travelReply = await generateAssistantReply({ sessionId: 'test', message: 'Plan a 3 day trip itinerary to Goa' });
    assert.equal(travelReply.relatedTopics.length, 0);
    assert.ok(!travelReply.reply.includes('python'));

    const gptReply = await generateAssistantReply({ sessionId: 'test', message: 'what is chatgpt' });
    assert.ok(gptReply.reply.toLowerCase().includes('transformer'));
    assert.equal(gptReply.relatedTopics.length, 0);

    const letterReply = await generateAssistantReply({ sessionId: 'test', message: 'Write a professional resignation letter' });
    assert.match(letterReply.reply, /Resignation|Manager Name|Sincere/i);
    assert.equal(letterReply.relatedTopics.length, 0);
    assert.ok(!letterReply.reply.includes('python'));

    const interviewReply = await generateAssistantReply({ sessionId: 'test', message: 'Give me HR interview tips and tell me about yourself answer' });
    assert.match(interviewReply.reply, /Tell me about yourself|STAR Method/i);
    assert.equal(interviewReply.relatedTopics.length, 0);

    process.env.GROQ_API_KEY = 'gsk_test_key';
    const groqCfg = getAssistantConfig();
    assert.equal(groqCfg.configured, true);
    assert.equal(groqCfg.provider, 'groq');
    assert.equal(groqCfg.model, 'openai/gpt-oss-20b');
    delete process.env.GROQ_API_KEY;

    process.env.N8N_WEBHOOK_URL = 'https://n8n.example.com/webhook/gnits-ai';
    process.env.OLLAMA_MODEL = 'qwen2.5-coder';
    const n8nCfg = getAssistantConfig();
    assert.equal(n8nCfg.configured, true);
    assert.equal(n8nCfg.provider, 'n8n');
    assert.equal(n8nCfg.model, 'qwen2.5-coder');
  } finally {
    for (const k of keys) {
      if (saved[k] !== undefined) process.env[k] = saved[k];
      else delete process.env[k];
    }
  }
});

test('enrichTopicPayload generates explanations, clickable subtopic guides, and SVG diagrams for unauthored topics', () => {
  const result = enrichTopicPayload({
    topic: {
      id: 42,
      slug: 'deadlocks-and-bankers-algorithm',
      title: 'Deadlocks and Bankers Algorithm',
      subject_title: 'Operating Systems',
      unit_title: 'Concurrency & Synchronization',
      unit_number: 3,
      browse_category: 'Computer Science',
    },
    content: null,
    subtopics: [
      { id: 1, slug: 'coffman-conditions', title: 'Coffman Necessary Conditions' },
      { id: 2, slug: 'safe-sequence-check', title: 'Bankers Safety Algorithm' },
    ],
    examples: [],
    practiceQuestions: [],
  });

  assert.ok(result.content);
  assert.ok(result.content.detailedExplanation.includes('Operating Systems'));
  assert.ok(Array.isArray(result.content.diagramSpecs) && result.content.diagramSpecs.length >= 2);
  assert.equal(result.content.diagramSpecs[0].type, 'svg');
  assert.ok(result.content.diagramSpecs[0].source.startsWith('<svg '));
  assert.equal(result.subtopicGuides.length, 2);
  assert.equal(result.subtopicGuides[0].anchorId, 'subtopic-coffman-conditions');
  assert.equal(result.subtopicGuides[1].diagram.type, 'svg');
  assert.ok(result.examples.length >= 1);
  assert.ok(result.practiceQuestions.length >= 1);
});

test('enrichTopicPayload preserves manually authored content while adding subtopicGuides', () => {
  const authored = {
    id: 9,
    version: 2,
    introduction: 'Manual authored intro',
    detailedExplanation: 'Manual deep explanation.',
    diagramSpecs: [{ title: 'Custom Flow', type: 'svg', source: '<svg></svg>' }],
  };
  const result = enrichTopicPayload({
    topic: { id: 9, slug: 'binary-search-tree', title: 'Binary Search Tree', subject_title: 'Data Structures', unit_number: 3 },
    content: authored,
    subtopics: [{ id: 11, slug: 'bst-insertion', title: 'BST Insertion' }],
    examples: [{ id: 1, title: 'Custom Ex' }],
    practiceQuestions: [{ id: 1, question_text: 'Manual Q' }],
  });

  assert.equal(result.content.introduction, 'Manual authored intro');
  assert.equal(result.content.diagramSpecs.length, 1);
  assert.equal(result.examples[0].title, 'Custom Ex');
  assert.equal(result.practiceQuestions[0].question_text, 'Manual Q');
  assert.equal(result.subtopicGuides.length, 1);
  assert.equal(result.subtopicGuides[0].anchorId, 'subtopic-bst-insertion');
});

test('ensureStudentFeedbackTable validates schema DDL, caches per db handle, and retries after failure', async () => {
  assert.match(FEEDBACK_TABLE_DDL, /CREATE TABLE IF NOT EXISTS learning_student_feedback/);
  for (const col of ['roll_number', 'student_name', 'department', 'year', 'section', 'message']) {
    assert.ok(FEEDBACK_TABLE_DDL.includes(col), `DDL missing column: ${col}`);
  }

  let calls = 0;
  const mockDb = {
    async query(sql) {
      calls += 1;
      assert.equal(sql, FEEDBACK_TABLE_DDL);
      return [[]];
    },
  };

  await Promise.all([ensureStudentFeedbackTable(mockDb), ensureStudentFeedbackTable(mockDb)]);
  await ensureStudentFeedbackTable(mockDb);
  assert.equal(calls, 1);

  let flakyCalls = 0;
  const flakyDb = {
    async query() {
      flakyCalls += 1;
      if (flakyCalls === 1) throw new Error('Transient DB error');
      return [[]];
    },
  };

  await assert.rejects(() => ensureStudentFeedbackTable(flakyDb), /Transient DB error/);
  await ensureStudentFeedbackTable(flakyDb);
  assert.equal(flakyCalls, 2);

  // Verify local fallback persistence when MySQL is unavailable locally
  const tmpFile = path.join(os.tmpdir(), `gnits-feedback-test-${Date.now()}.json`);
  const offlineDb = {
    async query() {
      const err = new Error('connect ECONNREFUSED 127.0.0.1:3306');
      err.code = 'ECONNREFUSED';
      throw err;
    },
  };
  try {
    const saved = await saveStudentFeedback(
      offlineDb,
      {
        rollNumber: '23251A6601',
        studentName: 'Test Student',
        department: 'CSE(AI&ML)',
        year: '3rd Year',
        section: 'A',
        message: 'Great coding playground and portal.',
      },
      { fallbackFile: tmpFile }
    );
    assert.equal(saved.storage, 'local');
    assert.equal(saved.id, 1);

    const rows = await listStudentFeedback(offlineDb, { fallbackFile: tmpFile });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].rollNumber, '23251A6601');

    const deleted = await deleteStudentFeedback(offlineDb, saved.id, { fallbackFile: tmpFile });
    assert.equal(deleted, true);

    const afterDelete = await listStudentFeedback(offlineDb, { fallbackFile: tmpFile });
    assert.equal(afterDelete.length, 0);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});
