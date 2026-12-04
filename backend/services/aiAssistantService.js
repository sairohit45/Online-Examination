/**
 * backend/services/aiAssistantService.js
 * Modular server-to-server AI Learning Assistant gateway.
 * Architecture:
 *   Website Chatbot UI -> Backend /api/assistant/chat -> n8n Webhook -> Ollama -> Response
 * Keeps webhook URLs, secrets, and Ollama endpoints strictly on the server.
 */
'use strict';

const db = require('../config/db');
const { stripInternalAuditFields } = require('../middleware/learningAuth');

const SYSTEM_PROMPT = `You are the GNITS AI Learning Assistant for Computer Science and Engineering students on the GNITS Learning & Examination Portal.

Core responsibilities:
1. Explain programming concepts clearly for B.Tech students (C, C++, Java, Python, SQL, JavaScript, DevOps).
2. Explain C, C++, Java, Python, and DSA programs and perform clear line-by-line code walkthroughs with time/space complexity.
3. Explain Data Structures & Algorithms, DBMS, Operating Systems, Computer Networks, OOP, Machine Learning, AI, and DevOps concepts with examples.
4. Generate practical coding examples, sample outputs, MCQs with answer explanations, viva Q&As, 30-day learning roadmaps, and concise academic topic summaries in simple English.
5. Never invent fake institutional academic classifications (do not mention branch codes, subject codes, semester numbers, or regulations unless quoting a student's question).

Format responses cleanly using structured headings, numbered steps, and fenced code blocks where helpful.`;

function getAssistantConfig() {
  const n8nWebhookUrl = String(process.env.N8N_WEBHOOK_URL || '').trim();
  const n8nWebhookSecret = String(process.env.N8N_WEBHOOK_SECRET || '').trim();
  const ollamaBaseUrl = String(process.env.OLLAMA_BASE_URL || '').trim().replace(/\/+$/, '');
  const ollamaModel = String(process.env.OLLAMA_MODEL || 'qwen2.5:7b').trim();
  const preferredProvider = String(process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const timeoutMs = Math.max(5000, parseInt(process.env.OLLAMA_TIMEOUT_MS || '90000', 10) || 90000);

  let activeProvider = 'unconfigured';
  if (preferredProvider === 'n8n' && n8nWebhookUrl) {
    activeProvider = 'n8n';
  } else if (preferredProvider === 'ollama' && ollamaBaseUrl) {
    activeProvider = 'ollama';
  } else if (preferredProvider === 'auto') {
    if (n8nWebhookUrl) activeProvider = 'n8n';
    else if (ollamaBaseUrl) activeProvider = 'ollama';
  }

  return {
    configured: activeProvider !== 'unconfigured',
    provider: activeProvider,
    preferredProvider,
    model: ollamaModel,
    timeoutMs,
    n8nWebhookUrl,
    n8nWebhookSecret,
    ollamaBaseUrl,
  };
}

/**
 * Look up relevant GNITS Learning Hub topics/subjects cleanly (never exposing internal audit fields).
 */
async function findRelatedLearningTopics(queryText) {
  const cleaned = String(queryText || '')
    .toLowerCase()
    .replace(/[^a-z0-9+\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !['what', 'is', 'the', 'for', 'me', 'with', 'from', 'and', 'this', 'explain', 'teach', 'create', 'prepare', 'line', 'by', 'how', 'questions', 'day', 'roadmap', 'program', 'viva'].includes(w))
    .slice(0, 4);

  if (!cleaned.length) return [];

  try {
    const likePattern = `%${cleaned[0]}%`;
    const [topics] = await db.query(
      `SELECT t.slug AS topic_slug, t.title AS topic_title, s.slug AS subject_slug, s.title AS subject_title
       FROM learning_topics t
       INNER JOIN learning_subjects s ON s.id = t.subject_id
       WHERE t.publish_status = 'published'
         AND s.is_public = 1
         AND (LOWER(t.title) LIKE ? OR LOWER(s.title) LIKE ?)
       ORDER BY t.has_full_content DESC, s.is_popular DESC, t.id ASC
       LIMIT 4`,
      [likePattern, likePattern]
    );
    return stripInternalAuditFields(
      topics.map((row) => ({
        title: row.topic_title,
        subjectTitle: row.subject_title,
        url: `/learning/topic/${row.topic_slug}`,
        subjectUrl: `/learning/subject/${row.subject_slug}`,
      }))
    );
  } catch {
    return [];
  }
}

function extractN8nReply(payload) {
  if (!payload) return '';
  if (typeof payload === 'string') return payload.trim();
  if (Array.isArray(payload)) {
    return extractN8nReply(payload[0]);
  }
  if (typeof payload === 'object') {
    const direct =
      payload.reply ||
      payload.output ||
      payload.response ||
      payload.answer ||
      payload.text ||
      payload.content ||
      payload.message?.content ||
      payload.data?.reply ||
      payload.data?.output;
    if (typeof direct === 'string') return direct.trim();
  }
  return '';
}

async function callN8nWebhook({ config, sessionId, message, history, mode, studentContext }) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (config.n8nWebhookSecret) {
    headers['X-Webhook-Secret'] = config.n8nWebhookSecret;
    headers.Authorization = `Bearer ${config.n8nWebhookSecret}`;
  }

  const response = await fetch(config.n8nWebhookUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sessionId,
      message,
      history,
      mode: mode || 'general',
      model: config.model,
      systemPrompt: SYSTEM_PROMPT,
      studentContext: studentContext || null,
    }),
    signal: AbortSignal.timeout(config.timeoutMs || 90000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`n8n webhook responded with HTTP ${response.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`);
  }

  const rawText = await response.text();
  let parsed = rawText;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Plain-text webhook response is valid
  }

  const reply = extractN8nReply(parsed);
  if (!reply) {
    throw new Error('n8n webhook returned an empty assistant response');
  }
  return {
    reply,
    provider: 'n8n',
    model: parsed?.model || config.model,
    suggestedFollowUps: Array.isArray(parsed?.suggestedFollowUps) ? parsed.suggestedFollowUps : undefined,
  };
}

async function callDirectOllama({ config, message, history }) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '').slice(0, 4000),
    })),
    { role: 'user', content: message },
  ];

  const response = await fetch(`${config.ollamaBaseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model,
      messages,
      stream: false,
    }),
    signal: AbortSignal.timeout(config.timeoutMs || 90000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Ollama API responded with HTTP ${response.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`);
  }

  const data = await response.json();
  const reply = String(data?.message?.content || data?.response || '').trim();
  if (!reply) {
    throw new Error('Ollama returned an empty message payload');
  }
  return {
    reply,
    provider: 'ollama',
    model: data?.model || config.model,
  };
}

async function generateAssistantReply({ sessionId, message, history = [], mode = 'general', studentContext = null }) {
  const config = getAssistantConfig();
  const relatedTopics = await findRelatedLearningTopics(message);

  if (!config.configured) {
    return {
      configured: false,
      provider: 'unconfigured',
      model: config.model,
      reply:
        'The **GNITS AI Learning Assistant** UI is active, and the backend gateway (`/api/assistant/chat`) is ready for your **n8n Webhook + Ollama** connection (`N8N_WEBHOOK_URL` or `OLLAMA_BASE_URL` in `backend/.env`). Once configured on the server, full interactive code walkthroughs, custom MCQs, viva prep, and personalized 30-day study plans will generate live here.' +
        (relatedTopics.length > 0
          ? '\n\nMeanwhile, here are matching official syllabus study pages you can explore right now:'
          : '\n\nYou can continue exploring any tutorial track, 143 syllabus subjects, coding playground, or lab manual across the portal.'),
      relatedTopics,
    };
  }

  if (config.provider === 'n8n') {
    try {
      const out = await callN8nWebhook({ config, sessionId, message, history, mode, studentContext });
      return { configured: true, ...out, relatedTopics };
    } catch (n8nErr) {
      if (config.preferredProvider === 'auto' && config.ollamaBaseUrl) {
        console.warn('[aiAssistantService] n8n webhook failed, falling back to OLLAMA_BASE_URL:', n8nErr.message);
        const fallbackOut = await callDirectOllama({ config, message, history });
        return { configured: true, ...fallbackOut, relatedTopics };
      }
      throw n8nErr;
    }
  }

  const out = await callDirectOllama({ config, message, history });
  return { configured: true, ...out, relatedTopics };
}

module.exports = {
  SYSTEM_PROMPT,
  getAssistantConfig,
  findRelatedLearningTopics,
  generateAssistantReply,
};
