/**
 * backend/services/ollamaService.js
 * Secure server-side bridge to local/configured Ollama LLM instance.
 * Never exposes internal Ollama hostnames, URLs, or credentials to frontend clients.
 */
'use strict';

const OLLAMA_BASE_URL = String(process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const CONFIGURED_MODEL = String(process.env.OLLAMA_MODEL || '').trim();
const OLLAMA_TIMEOUT_MS = Math.max(5000, parseInt(process.env.OLLAMA_TIMEOUT_MS || '45000', 10) || 45000);

async function listAvailableModels() {
  const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
    method: 'GET',
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) {
    throw new Error(`Ollama status HTTP ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data?.models) ? data.models.map((m) => m.name).filter(Boolean) : [];
}

async function resolveActiveModel() {
  const models = await listAvailableModels();
  if (CONFIGURED_MODEL) {
    const exact = models.find((m) => m === CONFIGURED_MODEL || m.startsWith(`${CONFIGURED_MODEL}:`));
    if (exact) return exact;
    if (models.length === 0) return CONFIGURED_MODEL;
  }
  return models[0] || CONFIGURED_MODEL || 'llama3.2';
}

async function checkOllamaStatus() {
  try {
    const models = await listAvailableModels();
    const active = await resolveActiveModel();
    return {
      available: true,
      modelLabel: active,
      modelCount: models.length,
    };
  } catch {
    return {
      available: false,
      modelLabel: null,
      modelCount: 0,
    };
  }
}

function buildAcademicPrompt({
  action = 'simple_english',
  department = 'CSE',
  subject = 'Computer Science',
  unit = '',
  topic = '',
  syllabusContext = '',
  codeSnippet = '',
  compareWith = '',
  customPrompt = '',
}) {
  const contextHeader = [
    `Institution: GNITS (G. Narayanamma Institute of Technology and Science) — B.Tech ${department}`,
    `Subject: ${subject}`,
    unit ? `Unit: ${unit}` : null,
    topic ? `Topic: ${topic}` : null,
    syllabusContext ? `Context:\n${syllabusContext.slice(0, 2200)}` : null,
    codeSnippet ? `Code Snippet:\n\`\`\`\n${codeSnippet.slice(0, 2500)}\n\`\`\`` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const taskInstructions = {
    simple_english:
      'Explain this topic in clear, simple English suitable for an undergraduate B.Tech student. Use short paragraphs, intuition first, and bullet points for key ideas.',
    with_example:
      'Explain this topic using a concrete, relatable real-world analogy and a step-by-step worked technical example.',
    telugu:
      'Explain this topic clearly in Telugu (using Telugu script), keeping standard Computer Science technical keywords in English in parentheses so students understand both conceptually and for exams.',
    generate_mcqs:
      'Generate 5 high-quality multiple-choice questions (MCQs) on this topic. For each question include 4 options (A, B, C, D), the correct answer, and a concise 1-2 line explanation.',
    short_questions:
      'Prepare 5 university exam 2-mark / short-answer questions with crisp, accurate model answers.',
    long_questions:
      'Prepare 3 university exam 5-mark / 10-mark long-answer questions with structured model answer outlines (definition, diagram description, steps, applications).',
    explain_code:
      codeSnippet
        ? 'Explain the provided code snippet line by line, covering variables, control flow, time/space complexity, and expected output.'
        : 'Provide a clean, well-commented code example for this topic and explain it line by line with time and space complexity.',
    interview_questions:
      'Give 6 technical placement interview questions on this topic (ranging from foundational to tricky follow-ups) with strong sample answers.',
    summarize:
      'Summarize this unit/topic into a quick revision cheat-sheet with key definitions, formulas/rules, and exam takeaways.',
    compare: compareWith
      ? `Compare "${topic}" with "${compareWith}" clearly using a structured comparison table (Definition, Working Principle, Pros, Cons, Use Cases).`
      : `Identify the closest related or contrasting concept to "${topic}" and compare them side-by-side in a clear table (Definition, Key Differences, Advantages, When to Use).`,
    practice_exercises:
      'Generate 4 progressive practice exercises (Beginner, Easy, Medium, Hard) on this topic with hints and expected outcomes.',
    custom: customPrompt
      ? `Answer the student's question accurately and concisely:\n"${customPrompt.slice(0, 1200)}"`
      : 'Provide a clear academic overview of this topic.',
  };

  const task = taskInstructions[action] || taskInstructions.custom;

  return (
    `You are an expert Computer Science professor and academic mentor for GNITS students.\n` +
    `Stay accurate, pedagogical, and concise. Do not fabricate syllabus facts outside standard CS fundamentals.\n\n` +
    `--- ACADEMIC CONTEXT ---\n${contextHeader}\n\n` +
    `--- TASK ---\n${task}`
  );
}

async function generateLearningAssistance(params) {
  let model;
  try {
    model = await resolveActiveModel();
  } catch {
    return {
      available: false,
      error: true,
      statusCode: 503,
      message: 'AI Learning Assistant (Ollama) is currently offline. All notes, labs, MCQs, and coding practice remain fully available.',
    };
  }

  const prompt = buildAcademicPrompt(params);

  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: {
          temperature: 0.35,
          num_predict: 900,
        },
      }),
      signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
    });

    if (!res.ok) {
      return {
        available: false,
        error: true,
        statusCode: 503,
        message: 'AI Learning Assistant could not generate a response right now. Please try again shortly.',
      };
    }

    const data = await res.json();
    return {
      available: true,
      error: false,
      modelLabel: model,
      answer: String(data?.response || '').trim(),
    };
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      available: false,
      error: true,
      statusCode: 503,
      message: isTimeout
        ? 'AI Learning Assistant timed out while generating a response. Please try a shorter prompt.'
        : 'AI Learning Assistant (Ollama) is currently unavailable on the server. Other learning features continue to work normally.',
    };
  }
}

module.exports = {
  checkOllamaStatus,
  generateLearningAssistance,
  buildAcademicPrompt,
};
