/**
 * backend/services/aiAssistantService.js
 * Modular server-to-server AI Learning Assistant gateway.
 * Supports: n8n Webhook -> Ollama -> OpenAI -> Groq -> Gemini -> Hugging Face Router
 * with an intelligent built-in academic fallback responder so students always receive
 * structured ChatGPT-style explanations.
 */
'use strict';

const db = require('../config/db');
const { stripInternalAuditFields } = require('../middleware/learningAuth');
const { buildBuiltInAssistantReply } = require('./assistantFallbackResponder');

const SYSTEM_PROMPT = `You are the GNITS AI Learning Assistant on the GNITS Learning & Examination Portal.

Core responsibilities:
1. Answer any technical, academic, or general AI/programming question clearly like a friendly ChatGPT-style tutor.
2. Explain C, C++, Java, Python, SQL, JavaScript, DSA, DBMS, OS, Computer Networks, ML/AI, and DevOps concepts with clear examples.
3. Perform step-by-step / line-by-line code walkthroughs with time & space complexity bounds.
4. Generate MCQs with answer keys, viva Q&As, side-by-side comparisons, Telugu-friendly explanations when requested, and 30-day learning roadmaps.
5. Never invent fake institutional branch/semester codes or regulations unless quoting a student's question.

Format responses cleanly using structured markdown headings, numbered lists, tables, and fenced code blocks where helpful.`;

const MODE_GUIDANCE = {
  general: 'Give a clear, thorough, ChatGPT-style explanation with an example.',
  code_explain: 'Walk through the code line by line cleanly, explaining variables, control flow, output, and complexity.',
  mcq: 'Provide 5 crisp multiple-choice questions with options A-D, correct answer, and brief explanation for each.',
  viva: 'Provide clear viva questions and concise oral-ready answers.',
  compare: 'Compare side by side (purpose, syntax/architecture, performance, pros/cons, and when to use each).',
  telugu: 'Explain in clear Simple English paired with helpful Telugu (తెలుగు) conceptual explanations and examples.',
  roadmap: 'Provide a structured 30-day Week 1 to Week 4 study plan with daily milestones and practice tasks.',
};

function buildEffectiveSystemPrompt(mode) {
  const guidance = MODE_GUIDANCE[String(mode || 'general').toLowerCase()] || MODE_GUIDANCE.general;
  return `${SYSTEM_PROMPT}\n\nActive Response Mode (${mode || 'general'}): ${guidance}`;
}

function getAssistantConfig() {
  const n8nWebhookUrl = String(process.env.N8N_WEBHOOK_URL || '').trim();
  const n8nWebhookSecret = String(process.env.N8N_WEBHOOK_SECRET || '').trim();
  const ollamaBaseUrl = String(process.env.OLLAMA_BASE_URL || '').trim().replace(/\/+$/, '');
  const ollamaModel = String(process.env.OLLAMA_MODEL || 'qwen2.5:7b').trim();

  const openaiApiKey = String(process.env.OPENAI_API_KEY || '').trim();
  const openaiBaseUrl = String(process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
  const openaiModel = String(process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();

  const groqApiKey = String(process.env.GROQ_API_KEY || '').trim();
  const groqModel = String(process.env.GROQ_MODEL || 'openai/gpt-oss-120b').trim();

  const geminiApiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const geminiModel = String(process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim();

  const hfToken = String(process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || '').trim();
  const hfModel = String(process.env.HF_MODEL || 'Qwen/Qwen2.5-7B-Instruct').trim();

  const preferredProvider = String(process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const timeoutMs = Math.max(5000, parseInt(process.env.OLLAMA_TIMEOUT_MS || '90000', 10) || 90000);
  const isLocalUrl = (url) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url || '');

  const autoOrder = [];
  if (n8nWebhookUrl && !isLocalUrl(n8nWebhookUrl)) autoOrder.push('n8n');
  if (ollamaBaseUrl && !isLocalUrl(ollamaBaseUrl)) autoOrder.push('ollama');
  if (openaiApiKey) autoOrder.push('openai');
  if (groqApiKey) autoOrder.push('groq');
  if (geminiApiKey) autoOrder.push('gemini');
  if (hfToken) autoOrder.push('huggingface');
  if (n8nWebhookUrl && isLocalUrl(n8nWebhookUrl) && process.env.NODE_ENV !== 'production') autoOrder.push('n8n');
  if (ollamaBaseUrl && isLocalUrl(ollamaBaseUrl) && process.env.NODE_ENV !== 'production') autoOrder.push('ollama');

  let activeProvider = 'unconfigured';
  if (preferredProvider === 'n8n' && n8nWebhookUrl) activeProvider = 'n8n';
  else if (preferredProvider === 'ollama' && ollamaBaseUrl) activeProvider = 'ollama';
  else if (preferredProvider === 'openai' && openaiApiKey) activeProvider = 'openai';
  else if (preferredProvider === 'groq' && groqApiKey) activeProvider = 'groq';
  else if (preferredProvider === 'gemini' && geminiApiKey) activeProvider = 'gemini';
  else if (preferredProvider === 'huggingface' && hfToken) activeProvider = 'huggingface';
  else if (preferredProvider === 'auto' && autoOrder.length > 0) {
    activeProvider = autoOrder[0];
  }

  const activeModelMap = {
    n8n: ollamaModel,
    ollama: ollamaModel,
    openai: openaiModel,
    groq: groqModel,
    gemini: geminiModel,
    huggingface: hfModel,
    unconfigured: ollamaModel,
  };

  return {
    configured: activeProvider !== 'unconfigured',
    provider: activeProvider,
    preferredProvider,
    fallbackOrder: autoOrder,
    model: activeModelMap[activeProvider] || ollamaModel,
    timeoutMs,
    n8nWebhookUrl,
    n8nWebhookSecret,
    ollamaBaseUrl,
    ollamaModel,
    openaiApiKey,
    openaiBaseUrl,
    openaiModel,
    groqApiKey,
    groqModel,
    geminiApiKey,
    geminiModel,
    hfToken,
    hfModel,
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
    .filter((w) => w.length >= 2 && !['what', 'is', 'the', 'for', 'me', 'with', 'from', 'and', 'this', 'explain', 'teach', 'create', 'prepare', 'line', 'by', 'how', 'questions', 'day', 'roadmap', 'program', 'viva', 'introduce', 'yourself'].includes(w))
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

function buildChatMessages({ systemPrompt, history, message }) {
  return [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '').slice(0, 4000),
    })),
    { role: 'user', content: message },
  ];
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
      model: config.ollamaModel,
      systemPrompt: buildEffectiveSystemPrompt(mode),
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
    model: parsed?.model || config.ollamaModel,
    suggestedFollowUps: Array.isArray(parsed?.suggestedFollowUps) ? parsed.suggestedFollowUps : undefined,
  };
}

async function callDirectOllama({ config, message, history, mode }) {
  const messages = buildChatMessages({
    systemPrompt: buildEffectiveSystemPrompt(mode),
    history,
    message,
  });

  const response = await fetch(`${config.ollamaBaseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.ollamaModel,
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
    model: data?.model || config.ollamaModel,
  };
}

async function callOpenAiCompatibleChat({ endpoint, apiKey, model, systemPrompt, message, history, timeoutMs, provider }) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: buildChatMessages({ systemPrompt, history, message }),
      temperature: 0.5,
      max_tokens: 4096,
    }),
    signal: AbortSignal.timeout(timeoutMs || 60000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`${provider} API responded with HTTP ${response.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`);
  }

  const data = await response.json();
  const reply = String(data?.choices?.[0]?.message?.content || '').trim();
  if (!reply) {
    throw new Error(`${provider} returned an empty message payload`);
  }
  return {
    reply,
    provider,
    model: data?.model || model,
  };
}

async function callGeminiChat({ config, message, history, mode }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
  const contents = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '').slice(0, 4000) }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: buildEffectiveSystemPrompt(mode) }] },
      contents,
      generationConfig: { temperature: 0.5, maxOutputTokens: 1400 },
    }),
    signal: AbortSignal.timeout(config.timeoutMs || 60000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API responded with HTTP ${response.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`);
  }

  const data = await response.json();
  const reply = String(data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '').trim();
  if (!reply) {
    throw new Error('Gemini returned an empty message payload');
  }
  return {
    reply,
    provider: 'gemini',
    model: config.geminiModel,
  };
}

async function invokeConfiguredProvider({ config, sessionId, message, history, mode, studentContext, providerOverride }) {
  const providerName = providerOverride || config.provider;
  const systemPrompt = buildEffectiveSystemPrompt(mode);
  if (providerName === 'n8n') {
    return callN8nWebhook({ config, sessionId, message, history, mode, studentContext });
  }
  if (providerName === 'ollama') {
    return callDirectOllama({ config, message, history, mode });
  }
  if (providerName === 'openai') {
    return callOpenAiCompatibleChat({
      endpoint: `${config.openaiBaseUrl}/chat/completions`,
      apiKey: config.openaiApiKey,
      model: config.openaiModel,
      systemPrompt,
      message,
      history,
      timeoutMs: config.timeoutMs,
      provider: 'openai',
    });
  }
  if (providerName === 'groq') {
    try {
      return await callOpenAiCompatibleChat({
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: config.groqApiKey,
        model: config.groqModel,
        systemPrompt,
        message,
        history,
        timeoutMs: config.timeoutMs,
        provider: 'groq',
      });
    } catch (err) {
      if (config.groqModel !== 'llama-3.3-70b-versatile') {
        return callOpenAiCompatibleChat({
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: config.groqApiKey,
          model: 'llama-3.3-70b-versatile',
          systemPrompt,
          message,
          history,
          timeoutMs: config.timeoutMs,
          provider: 'groq',
        });
      }
      throw err;
    }
  }
  if (providerName === 'gemini') {
    return callGeminiChat({ config, message, history, mode });
  }
  if (providerName === 'huggingface') {
    return callOpenAiCompatibleChat({
      endpoint: 'https://router.huggingface.co/v1/chat/completions',
      apiKey: config.hfToken,
      model: config.hfModel,
      systemPrompt,
      message,
      history,
      timeoutMs: config.timeoutMs,
      provider: 'huggingface',
    });
  }
  throw new Error('No external AI provider configured');
}

async function generateAssistantReply({ sessionId, message, history = [], mode = 'general', studentContext = null }) {
  const config = getAssistantConfig();
  const relatedTopics = await findRelatedLearningTopics(message);

  if (!config.configured) {
    return {
      configured: false,
      provider: 'assistant-kb',
      model: 'gnits-academic-kb',
      reply: buildBuiltInAssistantReply({ message, mode, relatedTopics }),
      relatedTopics,
    };
  }

  const providersToTry =
    config.preferredProvider === 'auto' && Array.isArray(config.fallbackOrder) && config.fallbackOrder.length
      ? config.fallbackOrder
      : [config.provider];

  let lastErr = null;
  for (const providerName of providersToTry) {
    try {
      const out = await invokeConfiguredProvider({
        config,
        sessionId,
        message,
        history,
        mode,
        studentContext,
        providerOverride: providerName,
      });
      return { configured: true, ...out, relatedTopics };
    } catch (err) {
      lastErr = err;
      console.warn(`[aiAssistantService] ${providerName} failed (${err.message})`);
    }
  }

  if (config.preferredProvider === 'auto') {
    return {
      configured: false,
      provider: 'assistant-kb',
      model: 'gnits-academic-kb',
      reply: buildBuiltInAssistantReply({ message, mode, relatedTopics }),
      relatedTopics,
    };
  }

  throw lastErr || new Error('Unable to generate assistant response');
}

module.exports = {
  SYSTEM_PROMPT,
  getAssistantConfig,
  generateAssistantReply,
};
