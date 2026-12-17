'use strict';

/**
 * Short-TTL in-memory cache with in-flight request coalescing for shared
 * exam reads (/api/exam-config, /api/questions, /api/coding-questions).
 * Prevents 300-400 simultaneous exam starts from issuing duplicate MySQL queries.
 */

const DEFAULT_TTL_MS = Math.max(
  0,
  parseInt(process.env.EXAM_CACHE_TTL_MS || '30000', 10) || 30000
);
const MAX_ENTRIES = 500;

const cache = new Map();
const inFlight = new Map();

function pruneIfNeeded() {
  if (cache.size < MAX_ENTRIES) return;
  const now = Date.now();
  for (const [k, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(k);
  }
  while (cache.size >= MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

async function getOrLoad(key, loader, ttlMs = DEFAULT_TTL_MS) {
  if (ttlMs <= 0) {
    return loader();
  }

  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  if (inFlight.has(key)) {
    return inFlight.get(key);
  }

  const pending = (async () => {
    try {
      const value = await loader();
      pruneIfNeeded();
      cache.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, pending);
  return pending;
}

function invalidateExamCache() {
  cache.clear();
  inFlight.clear();
}

module.exports = {
  getOrLoad,
  invalidateExamCache,
};
