
/**
 * backend/services/aiAssistantService.js
 * GNITS AI Assistant
 * Supports n8n, Ollama, OpenAI, Groq, Gemini and Hugging Face.
 * Academic Learning Hub retrieval is used only for relevant academic questions.
 */

'use strict';

const db = require('../config/db');
const { stripInternalAuditFields } = require('../middleware/learningAuth');
const { buildBuiltInAssistantReply } = require('./assistantFallbackResponder');

const SYSTEM_PROMPT = `You are GNITS AI Assistant, an intelligent general-purpose AI assistant with specialized knowledge of GNITS academics.

YOUR PRIMARY RULE:
Answer all reasonable user questions, whether related to GNITS or completely outside GNITS.

INTENT DETECTION:
Identify the user's actual intent before answering.

Supported categories:
1. Academic and syllabus questions
2. Programming and debugging
3. Interview and career guidance
4. Resume and job preparation
5. Letter and email writing
6. General knowledge
7. Science and technology
8. Mathematics
9. Creative writing
10. Personal productivity
11. Travel and planning
12. Everyday questions
13. Casual conversation
14. Other general questions

RESPONSE RULES:
- Answer the actual question directly.
- Never force unrelated questions into a B.Tech syllabus.
- Never display GNITS syllabus recommendations unless relevant.
- Never generate Python examples unless useful.
- Do not assume every user is a student.
- Do not reject questions simply because they are outside GNITS.
- Use clear, friendly and natural language.
- Ask for clarification only when necessary.
- Use Telugu when requested.
- Admit when you do not know something.
- Do not invent live information or fake branch, semester or regulation codes.

ACADEMIC MODE:
For GNITS-related academic questions, provide definitions, explanations, examples and relevant syllabus connections.

GENERAL AI MODE:
For all other questions, respond naturally like a general-purpose AI assistant.`;

const MODE_GUIDANCE = {
  general: 'Identify whether the request needs General AI Mode or Academic Mode. Answer directly.',
  code_explain: 'Explain the requested program line by line, including logic, output and complexity.',
  mcq: 'Provide multiple-choice questions with options A-D, correct answers and brief explanations.',
  viva: 'Provide clear viva questions and concise oral-ready answers.',
  compare: 'Compare side by side, including purpose, differences, tradeoffs and use cases.',
  telugu: 'Explain clearly in simple Telugu with helpful English terms where natural.',
  roadmap: 'Provide a structured learning roadmap with weekly milestones.'
};

function buildEffectiveSystemPrompt(mode) {
  const guidance =
    MODE_GUIDANCE[String(mode || 'general').toLowerCase()] ||
    MODE_GUIDANCE.general;

  return `${SYSTEM_PROMPT}\n\nActive Response Mode (${mode || 'general'}): ${guidance}`;
}

function getAssistantConfig() {
  const n8nWebhookUrl = String(process.env.N8N_WEBHOOK_URL || '').trim();
  const n8nWebhookSecret = String(process.env.N8N_WEBHOOK_SECRET || '').trim();

  const ollamaBaseUrl = String(process.env.OLLAMA_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');

  const ollamaModel = String(process.env.OLLAMA_MODEL || 'qwen2.5:7b').trim();

  const openaiApiKey = String(process.env.OPENAI_API_KEY || '').trim();
  const openaiBaseUrl = String(
    process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  ).trim().replace(/\/+$/, '');

  const openaiModel = String(
    process.env.OPENAI_MODEL || 'gpt-4o-mini'
  ).trim();

  const groqApiKey = String(process.env.GROQ_API_KEY || '').trim();
  const groqModel = String(
    process.env.GROQ_MODEL || 'openai/gpt-oss-20b'
  ).trim();

  const geminiApiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const geminiModel = String(
    process.env.GEMINI_MODEL || 'gemini-2.0-flash'
  ).trim();

  const hfToken = String(
    process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || ''
  ).trim();

  const hfModel = String(
    process.env.HF_MODEL || 'Qwen/Qwen2.5-7B-Instruct'
  ).trim();

  const preferredProvider = String(
    process.env.AI_PROVIDER || 'auto'
  ).trim().toLowerCase();

  const timeoutMs = Math.max(
    5000,
    parseInt(process.env.OLLAMA_TIMEOUT_MS || '90000', 10) || 90000
  );

  const isLocalUrl = (url) =>
    /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url || '');

  const autoOrder = [];

  if (n8nWebhookUrl && !isLocalUrl(n8nWebhookUrl)) autoOrder.push('n8n');
  if (ollamaBaseUrl && !isLocalUrl(ollamaBaseUrl)) autoOrder.push('ollama');
  if (openaiApiKey) autoOrder.push('openai');
  if (groqApiKey) autoOrder.push('groq');
  if (geminiApiKey) autoOrder.push('gemini');
  if (hfToken) autoOrder.push('huggingface');

  // Local services are allowed only outside production.
  if (
    n8nWebhookUrl &&
    isLocalUrl(n8nWebhookUrl) &&
    process.env.NODE_ENV !== 'production'
  ) {
    autoOrder.push('n8n');
  }

  if (
    ollamaBaseUrl &&
    isLocalUrl(ollamaBaseUrl) &&
    process.env.NODE_ENV !== 'production'
  ) {
    autoOrder.push('ollama');
  }

  let activeProvider = 'unconfigured';

  if (preferredProvider === 'n8n' && n8nWebhookUrl) {
    activeProvider = 'n8n';
  } else if (preferredProvider === 'ollama' && ollamaBaseUrl) {
    activeProvider = 'ollama';
  } else if (preferredProvider === 'openai' && openaiApiKey) {
    activeProvider = 'openai';
  } else if (preferredProvider === 'groq' && groqApiKey) {
    activeProvider = 'groq';
  } else if (preferredProvider === 'gemini' && geminiApiKey) {
    activeProvider = 'gemini';
  } else if (preferredProvider === 'huggingface' && hfToken) {
    activeProvider = 'huggingface';
  } else if (preferredProvider === 'auto' && autoOrder.length > 0) {
    activeProvider = autoOrder[0];
  }

  const activeModelMap = {
    n8n: ollamaModel,
    ollama: ollamaModel,
    openai: openaiModel,
    groq: groqModel,
    gemini: geminiModel,
    huggingface: hfModel,
    unconfigured: ollamaModel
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
    hfModel
  };
}

const NON_ACADEMIC_STOPWORDS = new Set([
  'what', 'is', 'the', 'for', 'me', 'with', 'from', 'and',
  'this', 'explain', 'teach', 'create', 'prepare', 'line',
  'by', 'how', 'questions', 'day', 'roadmap', 'program',
  'viva', 'introduce', 'yourself', 'write', 'draft', 'give',
  'make', 'please', 'can', 'you', 'letter', 'resignation',
  'leave', 'permission', 'application', 'email', 'resume',
  'interview', 'interviews', 'intervies', 'tips', 'mock',
  'hr', 'chatgpt', 'tell', 'about', 'myself', 'general',
  'hello', 'thanks', 'thank', 'crack', 'clear', 'job'
]);

function isNonAcademicIntent(queryText) {
  const low = String(queryText || '').trim().toLowerCase();

  if (!low) return true;

  if (
    /\b(resignation|leave\s+application|leave\s+letter|permission\s+letter|cover\s+letter|bonafide|write\s+(a|an)\s+(letter|email)|draft\s+(a|an)\s+(letter|email)|official\s+letter|sick\s+leave)\b/.test(low)
  ) {
    return true;
  }

  // Interview, career and job preparation.
  if (
    /\b(interviews?|intervies?|interveiw|intervews?|resume|cv|career|job\s+(search|preparation|prep)|placement|salary\s+negotiation|tell\s+me\s+about\s+yourself)\b/.test(low)
  ) {
    return true;
  }

  if (
    /\b(crack|clear|prepare\s+for|preparing\s+for|face|attend)\s+(an?\s+)?(hr\s+)?interv(?:iew|ies)s?\b/.test(low)
  ) {
    return true;
  }

  if (
    /\b(travel|trip|itinerary|vacation|hotel|flight|poem|story|essay|joke|recipe|workout|productivity|habit|schedule\s+my\s+day)\b/.test(low)
  ) {
    return true;
  }

  if (
    /^(hi|hello|hey|good\s+(morning|afternoon|evening)|thanks|thank\s+you)\b/.test(low)
  ) {
    return true;
  }

  if (
    /\b(introduce\s+your\s*self|who\s+are\s+you|what\s+is\s+chatgpt)\b/.test(low)
  ) {
    return true;
  }

  return false;
}

function isAcademicSyllabusIntent(queryText) {
  if (isNonAcademicIntent(queryText)) return false;

  const low = String(queryText || '').toLowerCase();

  return /\b(gnits|syllabus|unit|subject|exam|viva|lab|algorithm|data structure|dsa|dbms|sql|normalization|operating system|semaphore|deadlock|paging|computer network|osi|tcp|subnet|compiler|automata|turing|discrete math|laplace|fourier|probability|digital logic|microprocessor|vlsi|machine learning|deep learning|neural|devops|docker|kubernetes|c programming|c\+\+|java|python|oop|pointer|recursion|linked list|binary tree|graph)\b/.test(low);
}

async function findRelatedLearningTopics(queryText) {
  if (!isAcademicSyllabusIntent(queryText)) return [];

  const cleaned = String(queryText || '')
    .toLowerCase()
    .replace(/[^a-z0-9+\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (word) =>
        word.length >= 2 &&
        !NON_ACADEMIC_STOPWORDS.has(word)
    )
    .slice(0, 4);

  if (!cleaned.length) return [];

  try {
    const likePattern = `%${cleaned[0]}%`;

    const [topics] = await db.query(
      `SELECT
         t.slug AS topic_slug,
         t.title AS topic_title,
         s.slug AS subject_slug,
         s.title AS subject_title
       FROM learning_topics t
       INNER JOIN learning_subjects s ON s.id = t.subject_id
       WHERE t.publish_status = 'published'
         AND s.is_public = 1
         AND (
           LOWER(t.title) LIKE ?
           OR LOWER(s.title) LIKE ?
         )
       ORDER BY
         t.has_full_content DESC,
         s.is_popular DESC,
         t.id ASC
       LIMIT 4`,
      [likePattern, likePattern]
    );

    return stripInternalAuditFields(
      topics.map((row) => ({
        title: row.topic_title,
        subjectTitle: row.subject_title,
        url: `/learning/topic/${row.topic_slug}`,
        subjectUrl: `/learning/subject/${row.subject_slug}`
      }))
    );
  } catch (error) {
    console.warn('[aiAssistantService] Learning Hub lookup failed:', error.message);
    return [];
  }
}

function extractN8nReply(payload) {
  if (!payload) return '';

  if (typeof payload === 'string') {
    return payload.trim();
  }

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

    if (typeof direct === 'string') {
      return direct.trim();
    }
  }

  return '';
}

function buildChatMessages({ systemPrompt, history, message }) {
  return [
    {
      role: 'system',
      content: systemPrompt
    },
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: String(item.content || '').slice(0, 4000)
    })),
    {
      role: 'user',
      content: message
    }
  ];
}

async function callN8nWebhook({
  config,
  sessionId,
  message,
  history,
  mode,
  studentContext
}) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json'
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
      studentContext: studentContext || null
    }),
    signal: AbortSignal.timeout(config.timeoutMs || 90000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `n8n webhook responded with HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 180)}` : ''
      }`
    );
  }

  const rawText = await response.text();
  let parsed = rawText;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Plain text response is also supported.
  }

  const reply = extractN8nReply(parsed);

  if (!reply) {
    throw new Error('n8n webhook returned an empty assistant response');
  }

  return {
    reply,
    provider: 'n8n',
    model: parsed?.model || config.ollamaModel,
    suggestedFollowUps: Array.isArray(parsed?.suggestedFollowUps)
      ? parsed.suggestedFollowUps
      : undefined
  };
}

async function callDirectOllama({
  config,
  message,
  history,
  mode
}) {
  const messages = buildChatMessages({
    systemPrompt: buildEffectiveSystemPrompt(mode),
    history,
    message
  });

  const response = await fetch(
    `${config.ollamaBaseUrl}/api/chat`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.ollamaModel,
        messages,
        stream: false
      }),
      signal: AbortSignal.timeout(config.timeoutMs || 90000)
    }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `Ollama API responded with HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 180)}` : ''
      }`
    );
  }

  const data = await response.json();

  const reply = String(
    data?.message?.content || data?.response || ''
  ).trim();

  if (!reply) {
    throw new Error('Ollama returned an empty message payload');
  }

  return {
    reply,
    provider: 'ollama',
    model: data?.model || config.ollamaModel
  };
}

async function callOpenAiCompatibleChat({
  endpoint,
  apiKey,
  model,
  systemPrompt,
  message,
  history,
  timeoutMs,
  provider
}) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: buildChatMessages({
        systemPrompt,
        history,
        message
      }),
      temperature: 0.5,
      max_tokens: 4096
    }),
    signal: AbortSignal.timeout(timeoutMs || 60000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `${provider} API responded with HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 180)}` : ''
      }`
    );
  }

  const data = await response.json();

  const reply = String(
    data?.choices?.[0]?.message?.content || ''
  ).trim();

  if (!reply) {
    throw new Error(`${provider} returned an empty message payload`);
  }

  return {
    reply,
    provider,
    model: data?.model || model
  };
}

async function callGeminiChat({
  config,
  message,
  history,
  mode
}) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(config.geminiModel)}:generateContent` +
    `?key=${encodeURIComponent(config.geminiApiKey)}`;

  const contents = [
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [
        {
          text: String(item.content || '').slice(0, 4000)
        }
      ]
    })),
    {
      role: 'user',
      parts: [{ text: message }]
    }
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [
          {
            text: buildEffectiveSystemPrompt(mode)
          }
        ]
      },
      contents,
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 1400
      }
    }),
    signal: AbortSignal.timeout(config.timeoutMs || 60000)
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `Gemini API responded with HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 180)}` : ''
      }`
    );
  }

  const data = await response.json();

  const reply = String(
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text)
      .join('') || ''
  ).trim();

  if (!reply) {
    throw new Error('Gemini returned an empty message payload');
  }

  return {
    reply,
    provider: 'gemini',
    model: config.geminiModel
  };
}

async function invokeConfiguredProvider({
  config,
  sessionId,
  message,
  history,
  mode,
  studentContext,
  providerOverride
}) {
  const providerName = providerOverride || config.provider;
  const systemPrompt = buildEffectiveSystemPrompt(mode);

  if (providerName === 'n8n') {
    return callN8nWebhook({
      config,
      sessionId,
      message,
      history,
      mode,
      studentContext
    });
  }

  if (providerName === 'ollama') {
    return callDirectOllama({
      config,
      message,
      history,
      mode
    });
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
      provider: 'openai'
    });
  }

  if (providerName === 'groq') {
    // Use only the configured Groq model.
    return callOpenAiCompatibleChat({
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: config.groqApiKey,
      model: config.groqModel,
      systemPrompt,
      message,
      history,
      timeoutMs: config.timeoutMs,
      provider: 'groq'
    });
  }

  if (providerName === 'gemini') {
    return callGeminiChat({
      config,
      message,
      history,
      mode
    });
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
      provider: 'huggingface'
    });
  }

  throw new Error('No external AI provider configured');
}

async function generateAssistantReply({
  sessionId,
  message,
  history = [],
  mode = 'general',
  studentContext = null
}) {
  const config = getAssistantConfig();

  // Learning Hub lookup happens only for academic questions.
  const relatedTopics = await findRelatedLearningTopics(message);

  if (!config.configured) {
    if (config.preferredProvider !== 'auto') {
      throw new Error(
        `AI_PROVIDER is set to "${config.preferredProvider}" but that provider is not configured. Check its required environment variables.`
      );
    }

    return {
      configured: false,
      provider: 'assistant-kb',
      model: 'gnits-academic-kb',
      reply: buildBuiltInAssistantReply({
        message,
        mode,
        relatedTopics
      }),
      relatedTopics
    };
  }

  const providersToTry =
    config.preferredProvider === 'auto' &&
      Array.isArray(config.fallbackOrder) &&
      config.fallbackOrder.length
      ? config.fallbackOrder
      : [config.provider];

  let lastError = null;

  for (const providerName of providersToTry) {
    try {
      const output = await invokeConfiguredProvider({
        config,
        sessionId,
        message,
        history,
        mode,
        studentContext,
        providerOverride: providerName
      });

      return {
        configured: true,
        ...output,
        relatedTopics
      };
    } catch (error) {
      lastError = error;

      console.warn(
        `[aiAssistantService] ${providerName} failed: ${error.message}`
      );
    }
  }

  if (config.preferredProvider === 'auto') {
    return {
      configured: false,
      provider: 'assistant-kb',
      model: 'gnits-academic-kb',
      reply: buildBuiltInAssistantReply({
        message,
        mode,
        relatedTopics
      }),
      relatedTopics
    };
  }

  throw lastError || new Error('Unable to generate assistant response');
}

module.exports = {
  SYSTEM_PROMPT,
  getAssistantConfig,
  generateAssistantReply
};
