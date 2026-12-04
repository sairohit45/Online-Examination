import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Bot, Check, Copy, Send, Sparkles, Trash2 } from 'lucide-react';
import { learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

interface LearningAiAssistantProps {
  department?: string;
  subjectSlug?: string;
  subjectTitle?: string;
  unitTitle?: string;
  topicSlug?: string;
  topicTitle?: string;
  codeSnippet?: string;
}

const PRESET_PROMPTS = [
  { action: 'simple_english', label: 'Simple English' },
  { action: 'with_example', label: 'With Example' },
  { action: 'telugu', label: 'Explain in Telugu' },
  { action: 'generate_mcqs', label: 'Generate MCQs' },
  { action: 'short_questions', label: 'Short Answer Qs' },
  { action: 'long_questions', label: 'Long Answer Qs' },
  { action: 'explain_code', label: 'Explain Code' },
  { action: 'interview_questions', label: 'Interview Qs' },
  { action: 'summarize', label: 'Summarize Chapter' },
  { action: 'compare', label: 'Compare Concepts' },
  { action: 'practice_exercises', label: 'Practice Exercises' },
];

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  title: string;
  text: string;
  isError?: boolean;
}

export default function LearningAiAssistant({
  department = 'CSE',
  subjectSlug,
  subjectTitle,
  unitTitle,
  topicSlug,
  topicTitle,
  codeSnippet,
}: LearningAiAssistantProps) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);

  const [aiStatus, setAiStatus] = useState<{ available: boolean; modelLabel?: string | null } | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [compareWith, setCompareWith] = useState('');
  const [showCompareInput, setShowCompareInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    learningAPI.getAiStatus().then((res) => {
      if (active && res) setAiStatus({ available: Boolean(res.available), modelLabel: res.modelLabel });
    });
    return () => {
      active = false;
    };
  }, []);

  const runPrompt = async (action: string, label: string, overrideCustom?: string) => {
    setLoading(true);
    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      title: label,
      text: overrideCustom || `${label}${topicTitle ? ` — ${topicTitle}` : ''}`,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await learningAPI.askAiAssistant({
        action,
        department,
        subjectSlug,
        subjectTitle,
        unitTitle,
        topicSlug,
        topicTitle,
        codeSnippet,
        compareWith: action === 'compare' ? compareWith.trim() : undefined,
        customPrompt: overrideCustom,
      });

      if (res?.error || !res?.answer) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            title: 'Assistant Notice',
            text: res?.message || 'AI Learning Assistant (Ollama) is currently unavailable. Please try again later.',
            isError: true,
          },
        ]);
      } else {
        setAiStatus({ available: true, modelLabel: res.modelLabel });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            title: res.modelLabel ? `GNITS AI Tutor (${res.modelLabel})` : 'GNITS AI Tutor',
            text: res.answer,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = customPrompt.trim();
    if (!q || loading) return;
    setCustomPrompt('');
    runPrompt('custom', 'Custom Question', q);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: '16px',
        bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.85)' : '#ffffff',
        borderColor: tokens.isDark ? 'rgba(42,255,255,0.18)' : 'rgba(37,99,235,0.16)',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Bot size={18} color={tokens.accent} />
          <Typography variant="subtitle2" sx={{ fontWeight: 900, color: tokens.textPrimary }}>
            AI Learning Assistant
          </Typography>
        </Stack>
        <Chip
          size="small"
          icon={<Sparkles size={12} />}
          label={aiStatus === null ? 'Checking...' : aiStatus.available ? 'Ollama Ready' : 'Offline'}
          color={aiStatus?.available ? 'success' : 'default'}
          variant="outlined"
          sx={{ fontSize: '0.68rem', fontWeight: 700 }}
        />
      </Stack>

      <Typography variant="caption" sx={{ color: tokens.textMuted, display: 'block', mb: 1.25 }}>
        Context: {department} {subjectTitle ? `• ${subjectTitle}` : ''} {topicTitle ? `• ${topicTitle}` : ''}
      </Typography>

      {aiStatus && !aiStatus.available && (
        <Alert severity="info" sx={{ mb: 1.5, borderRadius: '10px', py: 0.5, fontSize: '0.78rem' }}>
          Ollama AI is currently offline on the server. Notes, practice MCQs, labs, and coding continue to work normally.
        </Alert>
      )}

      {/* Quick Academic Prompt Chips */}
      <Stack direction="row" spacing={0.65} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
        {PRESET_PROMPTS.map((p) => (
          <Chip
            key={p.action}
            label={p.label}
            size="small"
            clickable
            disabled={loading}
            onClick={() => {
              if (p.action === 'compare') {
                setShowCompareInput((v) => !v);
              } else {
                runPrompt(p.action, p.label);
              }
            }}
            sx={{
              fontSize: '0.72rem',
              fontWeight: 700,
              bgcolor: tokens.surfaceSubtle,
              '&:hover': { borderColor: tokens.accent, color: tokens.accent },
            }}
            variant="outlined"
          />
        ))}
      </Stack>

      {showCompareInput && (
        <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Compare with concept (optional)..."
            value={compareWith}
            onChange={(e) => setCompareWith(e.target.value)}
          />
          <Button
            size="small"
            variant="contained"
            disabled={loading}
            onClick={() => {
              setShowCompareInput(false);
              runPrompt('compare', compareWith ? `Compare with ${compareWith}` : 'Compare Concepts');
            }}
            sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            Compare
          </Button>
        </Stack>
      )}

      {/* Messages Output */}
      {messages.length > 0 && (
        <Box sx={{ mb: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>
              ASSISTANT RESPONSES
            </Typography>
            <Button
              size="small"
              color="inherit"
              startIcon={<Trash2 size={12} />}
              onClick={() => setMessages([])}
              sx={{ textTransform: 'none', fontSize: '0.7rem', minWidth: 0 }}
            >
              Clear
            </Button>
          </Stack>
          <Stack spacing={1} sx={{ maxHeight: 340, overflowY: 'auto', pr: 0.5 }}>
            {messages.map((m) => (
              <Paper
                key={m.id}
                variant="outlined"
                sx={{
                  p: 1.25,
                  borderRadius: '10px',
                  bgcolor: m.role === 'user'
                    ? tokens.isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.06)'
                    : m.isError
                    ? tokens.isDark ? 'rgba(245,158,11,0.08)' : '#fffbeb'
                    : tokens.surfaceSubtle,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: m.role === 'user' ? tokens.accent : tokens.textPrimary }}>
                    {m.title}
                  </Typography>
                  {m.role === 'assistant' && !m.isError && (
                    <Button
                      size="small"
                      onClick={() => handleCopy(m.id, m.text)}
                      sx={{ minWidth: 0, p: 0.25 }}
                      aria-label="Copy AI explanation"
                    >
                      {copiedId === m.id ? <Check size={13} /> : <Copy size={13} />}
                    </Button>
                  )}
                </Stack>
                <Typography variant="body2" sx={{ fontSize: '0.82rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', color: tokens.textPrimary }}>
                  {m.text}
                </Typography>
              </Paper>
            ))}
            {loading && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}>
                <CircularProgress size={14} />
                <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                  Thinking...
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>
      )}

      {/* Custom Prompt Form */}
      <Box component="form" onSubmit={handleCustomSubmit}>
        <Stack direction="row" spacing={1}>
          <TextField
            size="small"
            fullWidth
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Ask a doubt about this topic..."
            disabled={loading}
            sx={{ '& .MuiInputBase-root': { borderRadius: '10px', fontSize: '0.84rem' } }}
          />
          <Button
            type="submit"
            variant="contained"
            size="small"
            disabled={loading || !customPrompt.trim()}
            sx={{ borderRadius: '10px', minWidth: 40, px: 1.5 }}
            aria-label="Ask AI Assistant"
          >
            <Send size={15} />
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}
