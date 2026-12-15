'use strict';

function normalizeLines(text) {
  if (!text) return [];
  return String(text)
    .replace(/\r\n/g, '\n')
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

function outputsMatch(actual, expected) {
  const a = normalizeLines(actual);
  const e = normalizeLines(expected);
  if (a.length !== e.length) return false;
  return a.every((line, i) => line === e[i]);
}

function normalizeTestCase(tc = {}, isHidden = false) {
  return {
    input: String(tc?.input ?? tc?.stdin ?? ''),
    output: String(tc?.output ?? tc?.expected ?? tc?.expectedOutput ?? tc?.expected_output ?? ''),
    weight: Number(tc?.weight) || 1,
    isHidden,
  };
}

function parseTestCases(questionData, key) {
  if (!questionData || typeof questionData !== 'object') return [];
  const raw = questionData[key];
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function pickFirstTestCases(questionData, keys, isHidden) {
  for (const key of keys) {
    const rawList = parseTestCases(questionData, key);
    if (rawList.length > 0) {
      const normalized = rawList
        .map((tc) => normalizeTestCase(tc, isHidden))
        .filter((tc) => tc.input.trim() !== '' || tc.output.trim() !== '');
      if (normalized.length > 0) {
        return normalized.filter((tc, idx, arr) => {
          const inKey = normalizeLines(tc.input).join('\n');
          const outKey = normalizeLines(tc.output).join('\n');
          return arr.findIndex(
            (x) => normalizeLines(x.input).join('\n') === inKey && normalizeLines(x.output).join('\n') === outKey
          ) === idx;
        });
      }
    }
  }
  return [];
}

function resolveSplitTestCases(questionData) {
  const visible = pickFirstTestCases(questionData, ['testCases', 'cases', 'visible_test_cases'], false);
  const rawHidden = pickFirstTestCases(questionData, ['hiddenCases', 'hidden_test_cases', 'hiddenTestCases'], true);

  const hidden = rawHidden.filter((hc) => {
    const hIn = normalizeLines(hc.input).join('\n');
    const hOut = normalizeLines(hc.output).join('\n');
    return !visible.some(
      (vc) => normalizeLines(vc.input).join('\n') === hIn && normalizeLines(vc.output).join('\n') === hOut
    );
  });

  return { visible, hidden };
}

function resolveTestCases(questionData, isSubmit, includeHidden = false) {
  const { visible, hidden } = resolveSplitTestCases(questionData);
  const all = (isSubmit || includeHidden) ? [...visible, ...hidden] : visible;
  return all.length ? all : [{ input: '', output: '', weight: 1, isHidden: false }];
}

function parseQuestionMeta(questionRaw) {
  if (!questionRaw) {
    return { title: '', visibleCount: 0, hiddenCount: 0, expectedTotal: 0, isAptitude: false };
  }
  let parsed = questionRaw;
  if (typeof questionRaw === 'string') {
    try {
      parsed = JSON.parse(questionRaw);
    } catch {
      return { title: '', visibleCount: 0, hiddenCount: 0, expectedTotal: 0, isAptitude: false };
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { title: '', visibleCount: 0, hiddenCount: 0, expectedTotal: 0, isAptitude: false };
  }
  const isAptitude = parsed.kind === 'aptitude' || parsed.questionCategory === 'aptitude';
  if (isAptitude) {
    const rawTitle = String(parsed.title || parsed.questionText || parsed.description || '').trim();
    return {
      title: rawTitle.length > 90 ? `${rawTitle.slice(0, 87)}...` : rawTitle,
      visibleCount: 1,
      hiddenCount: 0,
      expectedTotal: 1,
      isAptitude: true,
    };
  }
  const { visible, hidden } = resolveSplitTestCases(parsed);
  return {
    title: parsed.title || '',
    visibleCount: visible.length,
    hiddenCount: hidden.length,
    expectedTotal: visible.length + hidden.length,
    isAptitude: false,
  };
}

/**
 * Reconciles legacy/inflated test-case counts on an exam submission row against
 * the question's current deduplicated visible + hidden test-case total.
 */
function reconcileSubmissionCounts(sub, questionRaw) {
  if (!sub || !sub.exam_id || !questionRaw) return sub;
  const meta = parseQuestionMeta(questionRaw);
  const expectedTotal = meta.expectedTotal;
  const oldTotal = Number(sub.total_test_cases) || 0;
  const oldPassed = Number(sub.passed_test_cases) || 0;

  let nextPassed = oldPassed;
  let nextTotal = oldTotal;
  if (meta.isAptitude || String(sub.language || '').trim().toLowerCase() === 'aptitude') {
    nextTotal = 1;
    nextPassed = String(sub.status || '').trim() === 'Accepted' || Number(sub.score) >= 100 ? 1 : 0;
  } else if (expectedTotal > 0 && oldTotal !== expectedTotal) {
    nextTotal = expectedTotal;
    if (String(sub.status || '').trim() === 'Accepted' || Number(sub.score) >= 100 || (oldTotal > 0 && oldPassed >= oldTotal)) {
      nextPassed = expectedTotal;
    } else if (oldTotal > 0) {
      nextPassed = Math.min(expectedTotal, Math.round((oldPassed / oldTotal) * expectedTotal));
    } else {
      nextPassed = 0;
    }
  }

  return {
    ...sub,
    passed_test_cases: nextPassed,
    total_test_cases: nextTotal,
    question_title: sub.question_title || meta.title,
    visible_cases_count: meta.visibleCount,
    hidden_cases_count: meta.hiddenCount,
    is_aptitude: Boolean(meta.isAptitude || String(sub.language || '').trim().toLowerCase() === 'aptitude'),
  };
}

module.exports = {
  normalizeLines,
  outputsMatch,
  normalizeTestCase,
  parseTestCases,
  pickFirstTestCases,
  resolveSplitTestCases,
  resolveTestCases,
  parseQuestionMeta,
  reconcileSubmissionCounts,
};
