/**
 * backend/data/catalog/index.js
 * Unified canonical syllabus catalogue builder for all 143 subjects, 555+ units,
 * 27 laboratory experiment suites, deterministic Topic -> Subtopic hierarchy, and
 * internal audit source mappings (CSE.pdf, CSD.pdf, CSM.pdf).
 */
'use strict';

const common = require('./subjectsCommon');
const shared = require('./subjectsSharedBranch');
const branchSpecific = require('./subjectsBranchSpecific');
const openElectives = require('./subjectsOpenElectives');

const RAW_SUBJECTS = [...common, ...shared, ...branchSpecific, ...openElectives];

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'item';
}

/**
 * Splits a syllabus clause cleanly at semicolons/top-level periods (ignoring text inside parentheses)
 * so every official unit yields readable, authentic Topics and Subtopics.
 */
function splitTopLevel(text, delimiters = [';', '.']) {
  const parts = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
    if (depth === 0 && delimiters.includes(ch)) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function splitCommasTopLevel(text) {
  const parts = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
    if (depth === 0 && ch === ',') {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function buildTopicsFromUnit(subject, unit) {
  const sections = splitTopLevel(unit.topicsText || '', [';', '.']);
  const usedTitles = new Set();
  const topics = [];

  sections.forEach((rawSec, secIdx) => {
    const colonIdx = rawSec.indexOf(':');
    let topicTitle = rawSec;
    let subRaw = rawSec;
    if (colonIdx > 3 && colonIdx < 80) {
      topicTitle = rawSec.slice(0, colonIdx).trim();
      subRaw = rawSec.slice(colonIdx + 1).trim() || topicTitle;
    } else {
      const parenIdx = rawSec.indexOf('(');
      if (parenIdx > 6 && parenIdx < 80) {
        topicTitle = rawSec.slice(0, parenIdx).trim();
      } else {
        const commaItems = splitCommasTopLevel(rawSec);
        if (commaItems.length > 3) {
          topicTitle = `${commaItems.slice(0, 2).join(' & ')}`;
        }
      }
    }

    topicTitle = topicTitle.replace(/[:;,.\s]+$/, '').slice(0, 230).trim() || `${unit.title} Part ${secIdx + 1}`;
    let finalTitle = topicTitle;
    let suffix = 2;
    while (usedTitles.has(finalTitle.toLowerCase())) {
      finalTitle = `${topicTitle} (${suffix})`;
      suffix += 1;
    }
    usedTitles.add(finalTitle.toLowerCase());

    const subClauses = splitCommasTopLevel(subRaw)
      .map((s) => s.replace(/[;.]+$/, '').trim())
      .filter((s) => s.length > 1)
      .slice(0, 12);

    const uniqueSubs = [];
    const seenSubSlugs = new Set();
    subClauses.forEach((st, idx) => {
      const cleanSub = st.slice(0, 240);
      const sSlug = `${slugify(cleanSub).slice(0, 90)}-${idx + 1}`;
      if (!seenSubSlugs.has(sSlug)) {
        seenSubSlugs.add(sSlug);
        uniqueSubs.push({
          slug: sSlug,
          title: cleanSub,
          contentOrigin: 'official_syllabus',
          displayOrder: idx + 1,
        });
      }
    });

    const difficulty =
      unit.unitNumber <= 1 ? 'Beginner' : unit.unitNumber >= 4 ? 'Advanced' : 'Intermediate';

    topics.push({
      slug: `${subject.slug}-u${unit.unitNumber}-${secIdx + 1}-${slugify(finalTitle).slice(0, 75)}`.slice(0, 190),
      title: finalTitle,
      rawSyllabusClause: rawSec,
      difficulty,
      estimatedReadMins: Math.max(8, Math.min(22, 8 + uniqueSubs.length * 2)),
      isOfficialSyllabus: true,
      syllabusOriginType: 'official_syllabus',
      syllabusStatus: subject.subjectKind === 'project' || subject.subjectKind === 'seminar' ? 'missing_in_pdf' : 'verified',
      publishStatus: 'published',
      displayOrder: secIdx + 1,
      subtopics: uniqueSubs,
    });
  });

  // Fallback if topicsText yielded nothing
  if (topics.length === 0) {
    topics.push({
      slug: `${subject.slug}-u${unit.unitNumber}-overview`.slice(0, 190),
      title: unit.title,
      rawSyllabusClause: unit.topicsText || unit.title,
      difficulty: 'Intermediate',
      estimatedReadMins: 10,
      isOfficialSyllabus: true,
      syllabusOriginType: 'official_syllabus',
      syllabusStatus: 'verified',
      publishStatus: 'published',
      displayOrder: 1,
      subtopics: [],
    });
  }

  return topics;
}

function buildLabUnitAndTopics(subject) {
  const labs = subject.labs || [];
  return [
    {
      unitNumber: 1,
      slug: `${subject.slug}-experiments`,
      title: 'Official Laboratory Experiments & Viva Suite',
      hours: `${labs.length} Modules`,
      summary: `Complete hands-on experimental modules for ${subject.title} derived from the official laboratory syllabus.`,
      isLabUnit: true,
      displayOrder: 1,
      topics: labs.map((lab, idx) => ({
        slug: `${subject.slug}-exp-${idx + 1}-${slugify(lab.title).slice(0, 70)}`.slice(0, 190),
        title: `${lab.num}: ${lab.title}`.slice(0, 240),
        rawSyllabusClause: lab.objective,
        difficulty: idx < Math.ceil(labs.length / 3) ? 'Beginner' : idx >= Math.floor((labs.length * 2) / 3) ? 'Advanced' : 'Intermediate',
        estimatedReadMins: 15,
        isOfficialSyllabus: true,
        syllabusOriginType: 'official_syllabus',
        syllabusStatus: 'verified',
        publishStatus: 'published',
        hasLabExercises: true,
        hasCodeExamples: Boolean(lab.codeLanguage),
        displayOrder: idx + 1,
        subtopics: (lab.tools || []).map((t, tIdx) => ({
          slug: `tool-${tIdx + 1}-${slugify(t)}`,
          title: `Apparatus / Tool: ${t}`,
          contentOrigin: 'official_syllabus',
          displayOrder: tIdx + 1,
        })),
      })),
    },
  ];
}

function buildSubjectOverview(subject, builtUnits) {
  const unitNames = builtUnits.map((u) => u.title);
  if (subject.subjectKind === 'lab') {
    return {
      introduction: `${subject.title} provides structured hands-on laboratory training, implementation skills, expected outputs, and viva preparation aligned directly to the engineering syllabus.`,
      overview: `This practical laboratory course bridges theoretical concepts with real-world problem solving across ${subject.labs?.length || 0} progressive experimental sessions. Each experiment highlights clear objectives, required software/apparatus, step-by-step execution procedures, sample outputs, and viva questions.`,
      whatYouWillLearn: (subject.labs || []).slice(0, 6).map((l) => `${l.num}: ${l.title}`),
      prerequisites: ['Foundational familiarity with companion engineering theory and computing environment'],
      importantConcepts: (subject.labs || []).slice(0, 8).map((l) => l.title),
    };
  }
  if (subject.subjectKind === 'project' || subject.subjectKind === 'seminar') {
    return {
      introduction: `${subject.title} is an academic milestone component focused on independent engineering investigation, architecture design, documentation, and faculty review.`,
      overview: `Structured in accordance with institutional academic milestone guidelines covering topic selection, problem scoping, iterative engineering development, reporting standards, and oral defence readiness.`,
      whatYouWillLearn: [
        'Formulate well-scoped engineering problem statements and requirements',
        'Design scalable system architectures and benchmark working prototypes',
        'Prepare concise technical reports and structured oral presentations',
      ],
      prerequisites: ['Core programming, algorithms, software design, and systems coursework'],
      importantConcepts: ['Problem Scoping', 'Literature Survey', 'Architecture & Implementation', 'Verification & Viva'],
    };
  }
  return {
    introduction: `Master ${subject.title} unit by unit through structured conceptual breakdowns, worked engineering examples, interactive checks, and interview preparation.`,
    overview: `${subject.title} spans ${builtUnits.length} comprehensive syllabus units progressing from foundational principles (${unitNames[0] || 'Core Foundations'}) to applied systems and advanced problem solving (${unitNames[builtUnits.length - 1] || 'Applications'}). Every topic on this hub maps strictly to the official unit syllabus while offering practical worked walkthroughs and self-paced assessments.`,
    whatYouWillLearn: unitNames,
    prerequisites: [
      subject.browseCategory === 'AI & Data Science'
        ? 'Linear algebra, probability basics, and Python programming fundamentals'
        : subject.browseCategory === 'Computer Science'
        ? 'Foundational programming logic and discrete mathematical reasoning'
        : 'Core engineering mathematics and problem-solving aptitude',
    ],
    importantConcepts: builtUnits
      .flatMap((u) => u.topics.slice(0, 2).map((t) => t.title))
      .slice(0, 10),
  };
}

function getUnifiedCatalog() {
  return RAW_SUBJECTS.map((subj) => {
    const builtUnits =
      subj.subjectKind === 'lab'
        ? buildLabUnitAndTopics(subj)
        : (subj.units || []).map((u, uIdx) => {
            const topics = buildTopicsFromUnit(subj, u);
            return {
              unitNumber: u.unitNumber,
              slug: `${subj.slug}-unit-${u.unitNumber}`,
              title: u.title,
              hours: u.hours || null,
              summary: u.topicsText,
              isLabUnit: false,
              displayOrder: uIdx + 1,
              topics,
            };
          });

    const overviewMeta = buildSubjectOverview(subj, builtUnits);

    return {
      order: subj.order,
      slug: subj.slug,
      title: subj.title,
      shortTitle: subj.shortTitle,
      browseCategory: subj.browseCategory,
      subjectKind: subj.subjectKind,
      isPopular: Boolean(subj.isPopular),
      introduction: overviewMeta.introduction,
      overview: overviewMeta.overview,
      whatYouWillLearn: overviewMeta.whatYouWillLearn,
      prerequisites: overviewMeta.prerequisites,
      importantConcepts: overviewMeta.importantConcepts,
      sources: subj.sources || [],
      labs: subj.labs || [],
      units: builtUnits,
    };
  });
}

module.exports = {
  getUnifiedCatalog,
  slugify,
};
