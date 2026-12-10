'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { submitJudge0 } = require('../utils/judge0Client');

function mockResponse(status, body) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
    json: async () => JSON.parse(text),
  };
}

describe('Judge0 client subscription fallback', () => {
  it('retries on the community server when RapidAPI reports no subscription', async () => {
    const calls = [];
    const result = await submitJudge0(
      { source_code: 'print(2 + 2)', language_id: 71 },
      {
        apiKey: 'test-key',
        fetchImpl: async (url, options) => {
          calls.push({ url, options });
          if (calls.length === 1) {
            return mockResponse(403, { message: 'You are not subscribed to this API.' });
          }
          return mockResponse(200, { stdout: '4\n', status: { id: 3, description: 'Accepted' } });
        },
      },
    );

    assert.equal(result.stdout, '4\n');
    assert.equal(calls.length, 2);
    assert.match(calls[0].url, /judge0-ce\.p\.rapidapi\.com/);
    assert.match(calls[1].url, /^https:\/\/ce\.judge0\.com\//);
    assert.equal(calls[1].options.headers['X-RapidAPI-Key'], undefined);
  });

  it('does not silently retry unrelated RapidAPI 403 errors', async () => {
    let requestCount = 0;
    await assert.rejects(
      submitJudge0(
        { source_code: 'print(2 + 2)', language_id: 71 },
        {
          apiKey: 'test-key',
          fetchImpl: async () => {
            requestCount += 1;
            return mockResponse(403, { message: 'Access denied' });
          },
        },
      ),
      /Judge0 CE HTTP 403:.*Access denied/,
    );
    assert.equal(requestCount, 1);
  });

  it('uses the community server directly when no RapidAPI key is configured', async () => {
    let requestedUrl = '';
    await submitJudge0(
      { source_code: 'print(2 + 2)', language_id: 71 },
      {
        apiKey: '',
        baseUrl: '',
        fetchImpl: async (url) => {
          requestedUrl = url;
          return mockResponse(200, { stdout: '4\n' });
        },
      },
    );
    assert.match(requestedUrl, /^https:\/\/ce\.judge0\.com\//);
  });

  it('routes directly to a self-hosted Judge0 instance when JUDGE0_BASE_URL is configured', async () => {
    const calls = [];
    const result = await submitJudge0(
      { source_code: 'print(2 + 2)', language_id: 71 },
      {
        baseUrl: 'http://127.0.0.1:2358/',
        authToken: 'secret-token',
        apiKey: 'ignored-rapidapi-key',
        fetchImpl: async (url, options) => {
          calls.push({ url, options });
          return mockResponse(200, { stdout: '4\n', status: { id: 3, description: 'Accepted' } });
        },
      },
    );

    assert.equal(result.stdout, '4\n');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'http://127.0.0.1:2358/submissions?base64_encoded=false&wait=true');
    assert.equal(calls[0].options.headers['X-Auth-Token'], 'secret-token');
    assert.equal(calls[0].options.headers['X-RapidAPI-Key'], undefined);
  });
});