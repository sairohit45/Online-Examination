'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getOrLoad, invalidateExamCache } = require('../utils/examReadCache');

test('getOrLoad caches responses within TTL and coalesces concurrent in-flight loads', async () => {
  invalidateExamCache();
  let calls = 0;

  const loader = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 15));
    return { questions: [1, 2, 3] };
  };

  const results = await Promise.all(
    Array.from({ length: 50 }, () => getOrLoad('test:exam-1', loader, 5000))
  );
  assert.equal(calls, 1);
  assert.equal(results.length, 50);
  assert.deepEqual(results[0], { questions: [1, 2, 3] });

  const hit = await getOrLoad('test:exam-1', loader, 5000);
  assert.equal(calls, 1);
  assert.deepEqual(hit, { questions: [1, 2, 3] });

  invalidateExamCache();
  await getOrLoad('test:exam-1', loader, 5000);
  assert.equal(calls, 2);
  invalidateExamCache();
});
