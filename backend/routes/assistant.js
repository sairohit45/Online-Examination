/**
 * backend/routes/assistant.js
 * Secure REST API for the GNITS AI Learning Assistant.
 * Website Chatbot UI -> /api/assistant/chat -> n8n Webhook -> Ollama -> UI
 */
'use strict';

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { optionalStudentAuth, stripInternalAuditFields } = require('../middleware/learningAuth');
const { getAssistantConfig, generateAssistantReply } = require('../services/aiAssistantService');

function sanitizeSessionId(raw) {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 80) || 'default-session';
}

/**
 * GET /api/assistant/status
 * Public readiness check (never exposes webhook URLs, secrets, or internal endpoints).
 */
router.get('/status', (_req, res) => {
  const cfg = getAssistantConfig();
  res.json({
    configured: cfg.configured,
    provider: cfg.provider,
    model: cfg.model,
    capabilities: [
      'Programming Concepts & Code Explanations',
      'C, C++, Java & Python Line-by-Line Walkthroughs',
      'DSA & DevOps Guidance',
      'Subject & Syllabus Topic Q&A',
      'MCQs, Viva Prep & 30-Day Roadmaps',
    ],
  });
});

/**
 * POST /api/assistant/chat
 * Processes prompt + conversation history through n8n/Ollama gateway and logs session history safely.
 */
router.post('/chat', optionalStudentAuth, async (req, res) => {
  try {
    const rawMsg = String(req.body?.message || '').trim();
    if (!rawMsg) {
      return res.status(400).json({ error: true, message: 'Message cannot be empty.' });
    }
    if (rawMsg.length > 4000) {
      return res.status(400).json({ error: true, message: 'Message exceeds 4,000 character limit.' });
    }

    const sessionId = sanitizeSessionId(req.body?.sessionId);
    const mode = String(req.body?.mode || 'general').trim().slice(0, 40);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-16) : [];
    const history = rawHistory
      .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
      .map((h) => ({
        role: h.role,
        content: h.content.slice(0, 4000),
      }));

    const studentContext = req.student?.rollNumber
      ? { authenticated: true, role: 'student' }
      : { authenticated: false, role: 'visitor' };

    const result = await generateAssistantReply({
      sessionId,
      message: rawMsg,
      history,
      mode,
      studentContext,
    });

    // Optional DB conversation history persistence (never fails chat if MySQL is offline)
    try {
      const studentRoll = req.student?.rollNumber || null;
      await db.query(
        `INSERT INTO learning_assistant_messages (session_id, student_roll, role, content, provider, model)
         VALUES (?, ?, 'user', ?, ?, ?), (?, ?, 'assistant', ?, ?, ?)`,
        [
          sessionId,
          studentRoll,
          rawMsg,
          result.provider,
          result.model,
          sessionId,
          studentRoll,
          result.reply,
          result.provider,
          result.model,
        ]
      );
    } catch {
      // History DB table optional if running UI before DB initialization
    }

    return res.json(
      stripInternalAuditFields({
        sessionId,
        configured: result.configured,
        provider: result.provider,
        model: result.model,
        reply: result.reply,
        relatedTopics: result.relatedTopics || [],
        suggestedFollowUps: result.suggestedFollowUps || [],
      })
    );
  } catch (err) {
    console.error('[assistant/chat]', err.message);
    return res.status(502).json({
      error: true,
      message: 'Unable to reach AI Learning Assistant service right now. Please try again shortly.',
    });
  }
});

/**
 * GET /api/assistant/history/:sessionId
 */
router.get('/history/:sessionId', optionalStudentAuth, async (req, res) => {
  try {
    const sessionId = sanitizeSessionId(req.params.sessionId);
    const roll = req.student?.rollNumber || null;
    const [rows] = roll
      ? await db.query(
          `SELECT id, role, content, provider, model, created_at
           FROM learning_assistant_messages
           WHERE session_id = ? AND (student_roll = ? OR student_roll IS NULL)
           ORDER BY id ASC LIMIT 60`,
          [sessionId, roll]
        )
      : await db.query(
          `SELECT id, role, content, provider, model, created_at
           FROM learning_assistant_messages
           WHERE session_id = ? AND student_roll IS NULL
           ORDER BY id ASC LIMIT 60`,
          [sessionId]
        );
    return res.json({ sessionId, messages: rows });
  } catch {
    return res.json({ sessionId: sanitizeSessionId(req.params.sessionId), messages: [] });
  }
});

/**
 * DELETE /api/assistant/history/:sessionId
 */
router.delete('/history/:sessionId', optionalStudentAuth, async (req, res) => {
  try {
    const sessionId = sanitizeSessionId(req.params.sessionId);
    const roll = req.student?.rollNumber || null;
    if (roll) {
      await db.query(
        'DELETE FROM learning_assistant_messages WHERE session_id = ? AND (student_roll = ? OR student_roll IS NULL)',
        [sessionId, roll]
      );
    } else {
      await db.query(
        'DELETE FROM learning_assistant_messages WHERE session_id = ? AND student_roll IS NULL',
        [sessionId]
      );
    }
    return res.json({ success: true });
  } catch {
    return res.json({ success: true });
  }
});

module.exports = router;
