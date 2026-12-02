/**
 * backend/tests/learning.test.js
 * Structural and security tests for GNITS Learning & Practice Hub.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getUnifiedCatalog } = require('../data/catalog');
const { stripInternalAuditFields } = require('../middleware/learningAuth');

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
