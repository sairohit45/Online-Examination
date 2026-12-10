'use strict';

const RAPID_API_URL = 'https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true';
const COMMUNITY_URL = 'https://ce.judge0.com/submissions?base64_encoded=false&wait=true';

function isSubscriptionDenied(status, responseBody) {
  return status === 403 && /not\s+subscribed|subscribe\s+to\s+this\s+api|subscription\s+(?:is\s+)?required|must\s+subscribe/i.test(responseBody);
}

/**
 * Normalizes a self-hosted Judge0 base URL (e.g. http://127.0.0.1:2358)
 * into a synchronous submissions endpoint URL.
 */
function buildSubmissionUrl(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/\/submissions(?:\?|$)/i.test(trimmed)) {
    return trimmed.includes('?') ? trimmed : `${trimmed}?base64_encoded=false&wait=true`;
  }
  return `${trimmed}/submissions?base64_encoded=false&wait=true`;
}

async function submitJudge0(payload, options = {}) {
  const configuredBaseUrl = options.baseUrl === undefined ? process.env.JUDGE0_BASE_URL : options.baseUrl;
  const selfHostedUrl = buildSubmissionUrl(configuredBaseUrl);
  const configuredAuthToken = options.authToken === undefined ? process.env.JUDGE0_AUTH_TOKEN : options.authToken;
  const authToken = String(configuredAuthToken || '').trim();
  const configuredKey = options.apiKey === undefined ? process.env.JUDGE0_API_KEY : options.apiKey;
  const rapidApiKey = String(configuredKey || '').trim();
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 30000;

  if (typeof fetchImpl !== 'function') {
    throw new Error('Code execution is unavailable because fetch is not supported by this server.');
  }

  const standardHeaders = { 'Content-Type': 'application/json' };
  const request = (url, headers) => fetchImpl(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (selfHostedUrl) {
    const selfHostedHeaders = authToken
      ? { ...standardHeaders, 'X-Auth-Token': authToken }
      : standardHeaders;
    const response = await request(selfHostedUrl, selfHostedHeaders);
    if (!response.ok) {
      const responseBody = await response.text();
      throw new Error(`Judge0 CE HTTP ${response.status}: ${responseBody}`);
    }
    return response.json();
  }

  let response = await request(
    rapidApiKey ? RAPID_API_URL : COMMUNITY_URL,
    rapidApiKey
      ? {
          ...standardHeaders,
          'X-RapidAPI-Key': rapidApiKey,
          'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
        }
      : standardHeaders,
  );

  if (rapidApiKey && response.status === 403) {
    const responseBody = await response.text();
    if (isSubscriptionDenied(response.status, responseBody)) {
      response = await request(COMMUNITY_URL, standardHeaders);
    } else {
      throw new Error(`Judge0 CE HTTP ${response.status}: ${responseBody}`);
    }
  }

  if (!response.ok) {
    const responseBody = await response.text();
    throw new Error(`Judge0 CE HTTP ${response.status}: ${responseBody}`);
  }

  return response.json();
}

module.exports = { submitJudge0 };