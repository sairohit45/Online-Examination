import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  alpha,
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { Bot, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import LearningAiAssistant from './LearningAiAssistant';
import { learningAPI } from '../../lib/learning-api';

export interface OpenAiChatbotDetail {
  department?: string;
  subjectTitle?: string;
  topicTitle?: string;
}

export interface FloatingAiChatbotProps {
  department?: string;
  subjectTitle?: string;
  topicTitle?: string;
  contextLabel?: string;
}

const OPEN_EVENT_NAME = 'gnits:open-ai-chatbot';
const DEPARTMENTS = [
  { value: '', label: 'All CS Branches' },
  { value: 'CSE', label: 'CSE' },
  { value: 'CSD', label: 'CSD (Data Science)' },
  { value: 'CSM', label: 'CSM (AI & ML)' },
];

export function openAiChatbot(detail?: OpenAiChatbotDetail): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<OpenAiChatbotDetail>(OPEN_EVENT_NAME, { detail }));
  }
}

const EXCLUDED_PATH_PREFIXES = [
  '/exam',
  '/direct-exam',
  '/result',
  '/student/coding-exams',
  '/learning/topic/',
  '/it-admin',
];

export default function FloatingAiChatbot({
  department = '',
  subjectTitle = '',
  topicTitle = '',
  contextLabel,
}: FloatingAiChatbotProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [activeDepartment, setActiveDepartment] = useState(department);
  const [activeSubject, setActiveSubject] = useState(subjectTitle);
  const [activeTopic, setActiveTopic] = useState(topicTitle);
  const [aiStatus, setAiStatus] = useState<{
    checked: boolean;
    available: boolean;
    modelLabel?: string | null;
  }>({ checked: false, available: false });

  useEffect(() => {
    setActiveDepartment(department);
  }, [department]);

  useEffect(() => {
    setActiveSubject(subjectTitle);
  }, [subjectTitle]);

  useEffect(() => {
    setActiveTopic(topicTitle);
  }, [topicTitle]);

  useEffect(() => {
    let active = true;
    learningAPI
      .getAiStatus()
      .then((res) => {
        if (active) {
          setAiStatus({
            checked: true,
            available: Boolean(res?.available),
            modelLabel: res?.modelLabel,
          });
        }
      })
      .catch(() => {
        if (active) {
          setAiStatus({ checked: true, available: false, modelLabel: null });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('ai') === '1') {
      setOpen(true);
      params.delete('ai');
      const nextSearch = params.toString();
      navigate(
        {
          pathname: location.pathname,
          search: nextSearch ? `?${nextSearch}` : '',
          hash: location.hash,
        },
        { replace: true }
      );
    }
  }, [location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const custom = event as CustomEvent<OpenAiChatbotDetail | undefined>;
      if (custom.detail?.department !== undefined) {
        setActiveDepartment(custom.detail.department);
      }
      if (custom.detail?.subjectTitle !== undefined) {
        setActiveSubject(custom.detail.subjectTitle);
      }
      if (custom.detail?.topicTitle !== undefined) {
        setActiveTopic(custom.detail.topicTitle);
      }
      setOpen(true);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener(OPEN_EVENT_NAME, handleOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener(OPEN_EVENT_NAME, handleOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isExcluded = EXCLUDED_PATH_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );
  if (isExcluded) {
    return null;
  }

  const accent = isDark ? '#2affff' : '#2563eb';
  const surfaceBg = isDark ? '#0f172a' : '#ffffff';
  const borderColor = isDark ? 'rgba(42, 255, 255, 0.24)' : 'rgba(37, 99, 235, 0.2)';

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: { xs: 14, sm: 22 },
        right: { xs: 14, sm: 22 },
        zIndex: 1250,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        pointerEvents: 'none',
      }}
    >
      {open && (
        <Paper
          elevation={16}
          sx={{
            pointerEvents: 'auto',
            width: { xs: 'calc(100vw - 28px)', sm: 430, md: 460 },
            maxHeight: { xs: '82vh', sm: '78vh' },
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '20px',
            overflow: 'hidden',
            bgcolor: surfaceBg,
            border: `1px solid ${borderColor}`,
            boxShadow: isDark
              ? '0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(42, 255, 255, 0.08)'
              : '0 24px 60px rgba(15, 23, 42, 0.18)',
            mb: 1.25,
          }}
        >
          {/* Header */}
          <Box
            sx={{
              px: 2,
              py: 1.35,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              background: isDark
                ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(12, 74, 110, 0.45) 100%)'
                : 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
            }}
          >
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ minWidth: 0 }}>
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: alpha(accent, isDark ? 0.16 : 0.12),
                  color: accent,
                  flexShrink: 0,
                }}
              >
                <Sparkles size={18} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 800, lineHeight: 1.2, color: 'text.primary' }}
                  noWrap
                >
                  GNITS AI Study Chatbot
                </Typography>
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.25 }}>
                  <Chip
                    size="small"
                    label={
                      aiStatus.available
                        ? aiStatus.modelLabel || 'Ollama Ready'
                        : aiStatus.checked
                        ? 'Standby Mode'
                        : 'Checking AI...'
                    }
                    color={aiStatus.available ? 'success' : 'default'}
                    variant="outlined"
                    sx={{ height: 18, fontSize: '0.68rem', fontWeight: 700 }}
                  />
                  {contextLabel && (
                    <Typography
                      variant="caption"
                      sx={{ color: 'text.secondary', fontSize: '0.7rem' }}
                      noWrap
                    >
                      {contextLabel}
                    </Typography>
                  )}
                </Stack>
              </Box>
            </Stack>

            <Stack direction="row" spacing={0.5} alignItems="center">
              <Tooltip title="Set branch / subject context">
                <IconButton
                  size="small"
                  onClick={() => setShowContext((prev) => !prev)}
                  aria-label="Toggle study context"
                  sx={{
                    color: showContext ? accent : 'text.secondary',
                    bgcolor: showContext ? alpha(accent, 0.12) : 'transparent',
                  }}
                >
                  <SlidersHorizontal size={16} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Close chatbot">
                <IconButton
                  size="small"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI chatbot"
                  sx={{ color: 'text.secondary' }}
                >
                  <X size={18} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          {/* Optional Study Context Filter */}
          <Collapse in={showContext}>
            <Box
              sx={{
                px: 2,
                py: 1.25,
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)',
                borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)'}`,
              }}
            >
              <Stack spacing={1}>
                <TextField
                  select
                  size="small"
                  label="Department"
                  value={activeDepartment}
                  onChange={(e) => setActiveDepartment(e.target.value)}
                  fullWidth
                >
                  {DEPARTMENTS.map((dept) => (
                    <MenuItem key={dept.value || 'all'} value={dept.value}>
                      {dept.label}
                    </MenuItem>
                  ))}
                </TextField>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <TextField
                    size="small"
                    label="Subject (optional)"
                    placeholder="e.g., Operating Systems"
                    value={activeSubject}
                    onChange={(e) => setActiveSubject(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    size="small"
                    label="Topic (optional)"
                    placeholder="e.g., Deadlocks"
                    value={activeTopic}
                    onChange={(e) => setActiveTopic(e.target.value)}
                    fullWidth
                  />
                </Stack>
              </Stack>
            </Box>
          </Collapse>

          {/* Main Learning AI Assistant Body */}
          <Box
            sx={{
              overflowY: 'auto',
              p: 1.5,
              flex: 1,
              '& > .MuiPaper-root': {
                boxShadow: 'none',
                border: 'none',
                p: 0.5,
                bgcolor: 'transparent',
              },
            }}
          >
            <LearningAiAssistant
              department={activeDepartment || undefined}
              subjectTitle={activeSubject.trim() || undefined}
              topicTitle={activeTopic.trim() || undefined}
            />
          </Box>
        </Paper>
      )}

      {/* Floating Launcher Pill */}
      <Tooltip title={open ? 'Minimize AI Chatbot' : 'Open GNITS AI Study Chatbot'} placement="left">
        <Button
          onClick={() => setOpen((prev) => !prev)}
          variant="contained"
          aria-label="Toggle GNITS AI Study Chatbot"
          startIcon={
            <Box sx={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              {open ? <X size={18} /> : <Bot size={19} />}
              <Box
                sx={{
                  position: 'absolute',
                  top: -2,
                  right: -3,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: aiStatus.available ? '#10b981' : '#f59e0b',
                  border: '1.5px solid #0f172a',
                }}
              />
            </Box>
          }
          sx={{
            pointerEvents: 'auto',
            borderRadius: '999px',
            px: { xs: 2, sm: 2.4 },
            py: 1.15,
            fontWeight: 800,
            fontSize: '0.84rem',
            letterSpacing: '0.01em',
            textTransform: 'none',
            color: isDark ? '#041418' : '#ffffff',
            background: isDark
              ? 'linear-gradient(135deg, #2affff 0%, #06b6d4 100%)'
              : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            boxShadow: isDark
              ? '0 10px 30px rgba(42, 255, 255, 0.32)'
              : '0 10px 28px rgba(37, 99, 235, 0.35)',
            '&:hover': {
              transform: 'translateY(-2px)',
              background: isDark
                ? 'linear-gradient(135deg, #5efefe 0%, #0891b2 100%)'
                : 'linear-gradient(135deg, #3b82f6 0%, #1e40af 100%)',
              boxShadow: isDark
                ? '0 14px 36px rgba(42, 255, 255, 0.42)'
                : '0 14px 36px rgba(37, 99, 235, 0.45)',
            },
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {open ? 'Hide AI Tutor' : 'Ask AI Chatbot'}
        </Button>
      </Tooltip>
    </Box>
  );
}
