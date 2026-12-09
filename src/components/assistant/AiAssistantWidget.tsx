import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Drawer,
  Fab,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  assistantAPI,
  AssistantChatMessage,
  AssistantStatusResponse,
} from '@/lib/assistant-api';
import { useThemeContext } from '@/context/ThemeContext';
import { COLORS, getSurfaceTokens } from '@/theme/designTokens';

const WELCOME_MESSAGE = "Hello! I'm your AI Learning Assistant. What would you like to learn today?";

const SUGGESTED_QUESTIONS: string[] = [
  'Explain Data Structures with examples.',
  'What is DBMS?',
  'Explain Operating Systems.',
  'Teach me C programming from basics.',
  'Explain Machine Learning.',
  'Prepare 20 viva questions for Python.',
  'Explain this program line by line.',
  'Create a 30-day Java learning roadmap.',
];

const CHAT_MODES = [
  { id: 'general', label: 'Concept Help' },
  { id: 'code_explain', label: 'Explain Code' },
  { id: 'mcq', label: 'MCQs' },
  { id: 'viva', label: 'Viva Q&A' },
  { id: 'compare', label: 'Compare' },
  { id: 'telugu', label: 'Telugu' },
  { id: 'roadmap', label: 'Roadmap' },
] as const;

const STORAGE_MESSAGES_KEY = 'gnits_ai_chat_messages_v1';
const STORAGE_SESSION_KEY = 'gnits_ai_chat_session_v1';

const EXAM_ROUTE_PREFIXES = ['/exam', '/direct-exam', '/student/coding-exams'] as const;

function isExamPathname(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return EXAM_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

function hasActiveExamSession(): boolean {
  try {
    const now = Date.now();
    const quizStarted = localStorage.getItem('examStarted') === 'true';
    const quizEnd = Number(localStorage.getItem('examEndTime') || 0);
    if (quizStarted && quizEnd > now) return true;

    const codingSelected = Boolean(localStorage.getItem('codingExamSelected'));
    const codingEnd = Number(localStorage.getItem('codingExamEndTime') || 0);
    if (codingSelected && codingEnd > now) return true;
  } catch {
    // Ignore storage read errors
  }
  return false;
}

function createSessionId(): string {
  return `gnits_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function createWelcomeMessage(): AssistantChatMessage {
  return {
    id: `welcome_${Date.now()}`,
    role: 'assistant',
    content: WELCOME_MESSAGE,
    timestamp: new Date().toISOString(),
  };
}

function renderFormattedContent(text: string, isDark: boolean) {
  const segments = text.split(/(```[\s\S]*?```)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('```') && seg.endsWith('```')) {
      const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9+#-]+\n/, '');
      return (
        <Box
          key={idx}
          component="pre"
          sx={{
            my: 1,
            p: 1.5,
            borderRadius: '10px',
            overflowX: 'auto',
            bgcolor: '#0b1220',
            color: '#e2e8f0',
            fontFamily: '"JetBrains Mono", "Fira Code", ui-monospace, monospace',
            fontSize: '0.78rem',
            lineHeight: 1.55,
            border: '1px solid rgba(56, 189, 248, 0.25)',
          }}
        >
          {inner.trim()}
        </Box>
      );
    }

    const lines = seg.split('\n');
    return (
      <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', gap: 0.45 }}>
        {lines.map((line, lIdx) => {
          if (!line.trim()) return <Box key={lIdx} sx={{ height: 4 }} />;
          const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
          return (
            <Typography key={lIdx} variant="body2" sx={{ lineHeight: 1.6, fontSize: '0.86rem', color: 'inherit' }}>
              {parts.map((part, pIdx) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                  return <strong key={pIdx}>{part.slice(2, -2)}</strong>;
                }
                if (part.startsWith('`') && part.endsWith('`')) {
                  return (
                    <Box
                      key={pIdx}
                      component="code"
                      sx={{
                        px: 0.6,
                        py: 0.15,
                        borderRadius: '5px',
                        fontSize: '0.8em',
                        fontFamily: '"JetBrains Mono", monospace',
                        bgcolor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
                      }}
                    >
                      {part.slice(1, -1)}
                    </Box>
                  );
                }
                return <React.Fragment key={pIdx}>{part}</React.Fragment>;
              })}
            </Typography>
          );
        })}
      </Box>
    );
  });
}

export default function AiAssistantWidget() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const isDark = tokens.isDark;
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_SESSION_KEY);
    if (saved) return saved;
    const fresh = createSessionId();
    localStorage.setItem(STORAGE_SESSION_KEY, fresh);
    return fresh;
  });

  const [messages, setMessages] = useState<AssistantChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [createWelcomeMessage()];
  });

  const [input, setInput] = useState('');
  const [chatMode, setChatMode] = useState<string>('general');
  const [typing, setTyping] = useState(false);
  const [status, setStatus] = useState<AssistantStatusResponse | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);
  const hideForExam = isExamPathname(location.pathname) || hasActiveExamSession();

  useEffect(() => {
    if (hideForExam && open) {
      setOpen(false);
    }
  }, [hideForExam, open]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (!open || status || hideForExam) return;
    assistantAPI.getStatus().then(setStatus);
  }, [open, status, hideForExam]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('ai') === '1' && !hideForExam) {
      setOpen(true);
    }
  }, [location.search, hideForExam]);

  useEffect(() => {
    const handler = (ev: Event) => {
      if (isExamPathname(window.location.pathname) || hasActiveExamSession()) {
        return;
      }
      const custom = ev as CustomEvent<{ prompt?: string; mode?: string }>;
      setOpen(true);
      if (custom.detail?.mode) setChatMode(custom.detail.mode);
      if (custom.detail?.prompt) setInput(custom.detail.prompt);
    };
    window.addEventListener('gnits:open-assistant', handler);
    return () => window.removeEventListener('gnits:open-assistant', handler);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => listEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }, [messages, typing, open]);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || typing) return;

    const userMsg: AssistantChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setTyping(true);

    const historyPayload = nextMessages
      .filter((m) => !m.id.startsWith('welcome_') && !m.isError)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content }));

    const res = await assistantAPI.sendMessage({
      sessionId,
      message: clean,
      history: historyPayload,
      mode: chatMode,
    });

    setTyping(false);

    if (res.error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: res.message || 'Unable to generate a response right now. Please try again.',
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        content: res.reply || 'No response received.',
        timestamp: new Date().toISOString(),
        relatedTopics: res.relatedTopics || [],
      },
    ]);
  };

  const handleNewChat = () => {
    const nextSid = createSessionId();
    localStorage.setItem(STORAGE_SESSION_KEY, nextSid);
    setSessionId(nextSid);
    setMessages([createWelcomeMessage()]);
    setInput('');
  };

  const handleClearChat = async () => {
    await assistantAPI.clearSession(sessionId);
    setMessages([createWelcomeMessage()]);
    setInput('');
  };

  const handleCopyMessage = async (msg: AssistantChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  if (hideForExam) {
    return null;
  }

  return (
    <>
      {/* Floating Bottom-Right Trigger */}
      <Box
        className="no-print"
        sx={{
          position: 'fixed',
          bottom: { xs: 18, md: 26 },
          right: { xs: 18, md: 26 },
          zIndex: 1350,
        }}
      >
        <Tooltip title="GNITS AI Learning Assistant" placement="left">
          <Fab
            color="primary"
            aria-label="Open GNITS AI Learning Assistant"
            onClick={() => setOpen(true)}
            sx={{
              width: { xs: 54, md: 60 },
              height: { xs: 54, md: 60 },
              background: isDark
                ? 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)'
                : 'linear-gradient(135deg, #0f2952 0%, #2563eb 100%)',
              color: '#ffffff',
              boxShadow: isDark
                ? '0 10px 28px rgba(14, 165, 233, 0.35)'
                : '0 12px 30px rgba(15, 41, 82, 0.35)',
              transition: 'transform 0.22s ease, box-shadow 0.22s ease',
              '&:hover': {
                transform: 'translateY(-3px) scale(1.05)',
                background: isDark
                  ? 'linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%)'
                  : 'linear-gradient(135deg, #0a1d3d 0%, #1d4ed8 100%)',
                boxShadow: isDark
                  ? '0 16px 34px rgba(14, 165, 233, 0.48)'
                  : '0 18px 36px rgba(37, 99, 235, 0.42)',
              },
            }}
          >
            <Bot size={25} />
          </Fab>
        </Tooltip>
      </Box>

      {/* Right-Side Slide-Over AI Chat Drawer */}
      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        PaperProps={{
          sx: {
            width: { xs: '100vw', sm: 430, md: 470 },
            maxWidth: '100vw',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: isDark ? '#0B1220' : '#f8fafc',
            color: tokens.textPrimary,
            borderLeft: `1px solid ${isDark ? 'rgba(42,255,255,0.18)' : 'rgba(15,41,82,0.12)'}`,
          },
        }}
      >
        {/* Drawer Header */}
        <Box
          sx={{
            px: 2.25,
            py: 1.75,
            background: isDark
              ? 'linear-gradient(135deg, #0f172a 0%, #172554 100%)'
              : 'linear-gradient(135deg, #0f2952 0%, #1d4ed8 100%)',
            color: '#ffffff',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '12px',
                  bgcolor: 'rgba(255,255,255,0.14)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Sparkles size={19} color="#7dd3fc" />
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.15 }}>
                  GNITS AI Learning Assistant
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(224,242,254,0.85)', fontWeight: 600 }}>
                  {status?.configured
                    ? `Live AI • ${status.provider.toUpperCase()} (${status.model})`
                    : 'Smart Academic Assistant'}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={0.5} alignItems="center">
              <Tooltip title="New Chat">
                <IconButton
                  size="small"
                  onClick={handleNewChat}
                  aria-label="New chat"
                  sx={{ color: '#e0f2fe', '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' } }}
                >
                  <MessageSquarePlus size={18} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Clear Chat">
                <IconButton
                  size="small"
                  onClick={handleClearChat}
                  aria-label="Clear chat"
                  sx={{ color: '#e0f2fe', '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' } }}
                >
                  <Trash2 size={18} />
                </IconButton>
              </Tooltip>
              <IconButton
                size="small"
                onClick={() => setOpen(false)}
                aria-label="Close AI assistant"
                sx={{ color: '#ffffff', '&:hover': { bgcolor: 'rgba(255,255,255,0.14)' } }}
              >
                <X size={20} />
              </IconButton>
            </Stack>
          </Stack>

          {/* Top Action Chips */}
          <Stack direction="row" spacing={1} sx={{ mt: 1.25 }} flexWrap="wrap" useFlexGap>
            <Button
              size="small"
              startIcon={<MessageSquarePlus size={14} />}
              onClick={handleNewChat}
              sx={{
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.72rem',
                px: 1.25,
                py: 0.35,
                bgcolor: 'rgba(255,255,255,0.14)',
                color: '#ffffff',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' },
              }}
            >
              New Chat
            </Button>
            <Button
              size="small"
              startIcon={<Trash2 size={14} />}
              onClick={handleClearChat}
              sx={{
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.72rem',
                px: 1.25,
                py: 0.35,
                bgcolor: 'rgba(255,255,255,0.08)',
                color: '#e0f2fe',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.16)' },
              }}
            >
              Clear Chat
            </Button>
          </Stack>
        </Box>

        {/* Scrollable Chat History & Suggested Questions */}
        <Box sx={{ flex: 1, overflowY: 'auto', px: 2, py: 2 }}>
          <Stack spacing={1.75}>
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <Box
                  key={msg.id}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                  }}
                >
                  <Paper
                    elevation={0}
                    sx={{
                      maxWidth: '90%',
                      px: 1.85,
                      py: 1.35,
                      borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      bgcolor: isUser
                        ? (isDark ? COLORS.brand.bluePrimary : '#0f2952')
                        : msg.isError
                        ? (isDark ? 'rgba(239,68,68,0.16)' : '#fef2f2')
                        : (isDark ? '#111827' : '#ffffff'),
                      color: isUser ? '#ffffff' : tokens.textPrimary,
                      border: isUser
                        ? 'none'
                        : `1px solid ${msg.isError ? 'rgba(239,68,68,0.4)' : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,41,82,0.1)'}`,
                      boxShadow: isUser ? 'none' : '0 4px 14px rgba(15,23,42,0.05)',
                    }}
                  >
                    {renderFormattedContent(msg.content, isDark)}

                    {/* Matching GNITS Syllabus Pages */}
                    {!isUser && msg.relatedTopics && msg.relatedTopics.length > 0 && (
                      <Box sx={{ mt: 1.25, pt: 1, borderTop: `1px dashed ${isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,41,82,0.14)'}` }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.7, color: tokens.accent }}>
                          Related GNITS Syllabus Pages:
                        </Typography>
                        <Stack direction="row" flexWrap="wrap" gap={0.75}>
                          {msg.relatedTopics.map((rt) => (
                            <Chip
                              key={rt.url}
                              onClick={() => {
                                navigate(rt.url);
                                setOpen(false);
                              }}
                              clickable
                              size="small"
                              icon={<BookOpen size={12} />}
                              label={rt.title}
                              sx={{ fontSize: '0.7rem', fontWeight: 700 }}
                            />
                          ))}
                        </Stack>
                      </Box>
                    )}

                    {!isUser && !msg.id.startsWith('welcome_') && (
                      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 0.5 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleCopyMessage(msg)}
                          aria-label="Copy response"
                          sx={{ p: 0.4, color: tokens.textMuted }}
                        >
                          {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                        </IconButton>
                      </Stack>
                    )}
                  </Paper>
                </Box>
              );
            })}

            {/* Suggested Questions when chat starts */}
            {messages.length <= 2 && !typing && (
              <Box sx={{ pt: 0.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'block', mb: 1 }}>
                  Suggested Questions
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={0.85}>
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <Chip
                      key={q}
                      label={q}
                      clickable
                      size="small"
                      variant="outlined"
                      onClick={() => sendPrompt(q)}
                      sx={{
                        height: 'auto',
                        py: 0.5,
                        px: 0.4,
                        borderRadius: '10px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        borderColor: isDark ? 'rgba(42,255,255,0.28)' : 'rgba(37,99,235,0.28)',
                        color: tokens.textPrimary,
                        '& .MuiChip-label': { whiteSpace: 'normal', lineHeight: 1.3 },
                        '&:hover': {
                          bgcolor: isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.08)',
                          borderColor: tokens.accent,
                        },
                      }}
                    />
                  ))}
                </Stack>
              </Box>
            )}

            {/* Animated Typing Indicator */}
            {typing && (
              <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                <Paper
                  elevation={0}
                  sx={{
                    px: 2,
                    py: 1.25,
                    borderRadius: '16px 16px 16px 4px',
                    bgcolor: isDark ? '#111827' : '#ffffff',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,41,82,0.1)'}`,
                  }}
                >
                  <Stack direction="row" spacing={0.65} alignItems="center">
                    {[0, 1, 2].map((dot) => (
                      <Box
                        key={dot}
                        sx={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          bgcolor: tokens.accent,
                          animation: `aiBounce 1.1s infinite ease-in-out ${dot * 0.16}s`,
                          '@keyframes aiBounce': {
                            '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: 0.45 },
                            '40%': { transform: 'scale(1.1)', opacity: 1 },
                          },
                        }}
                      />
                    ))}
                    <Typography variant="caption" sx={{ ml: 0.75, color: tokens.textMuted, fontWeight: 700 }}>
                      Thinking...
                    </Typography>
                  </Stack>
                </Paper>
              </Box>
            )}

            <div ref={listEndRef} />
          </Stack>
        </Box>

        {/* Bottom Composer */}
        <Box
          sx={{
            p: 1.75,
            bgcolor: isDark ? '#0f172a' : '#ffffff',
            borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,41,82,0.1)'}`,
          }}
        >
          {/* Mode Focus Pills */}
          <Stack direction="row" spacing={0.65} sx={{ mb: 1.15, overflowX: 'auto', pb: 0.25 }}>
            {CHAT_MODES.map((m) => {
              const active = chatMode === m.id;
              return (
                <Chip
                  key={m.id}
                  label={m.label}
                  size="small"
                  clickable
                  onClick={() => setChatMode(m.id)}
                  sx={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    bgcolor: active ? tokens.accent : 'transparent',
                    color: active ? tokens.accentTextOnFill : tokens.textSecondary,
                    border: `1px solid ${active ? tokens.accent : isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,41,82,0.14)'}`,
                  }}
                />
              );
            })}
          </Stack>

          <Stack
            component="form"
            direction="row"
            spacing={1}
            alignItems="flex-end"
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
          >
            <TextField
              fullWidth
              multiline
              maxRows={4}
              size="small"
              placeholder="Ask about C, C++, Java, Python, DSA, DevOps, DBMS, or paste code..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt(input);
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  fontSize: '0.88rem',
                },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={typing || !input.trim()}
              aria-label="Send message"
              sx={{
                minWidth: 44,
                height: 40,
                px: 1.75,
                borderRadius: '12px',
                bgcolor: isDark ? COLORS.brand.cyan : '#0f2952',
                color: isDark ? '#0B1220' : '#ffffff',
                '&:hover': { bgcolor: isDark ? COLORS.brand.cyanHover : COLORS.brand.bluePrimary },
              }}
            >
              <Send size={17} />
            </Button>
          </Stack>
        </Box>
      </Drawer>
    </>
  );
}
