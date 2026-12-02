import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Box, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { Check, Code2, Copy, ExternalLink, Play, Terminal } from 'lucide-react';
import { learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

export interface LearningExampleItem {
  id?: number;
  example_type: string;
  title: string;
  problem_statement: string;
  solution_steps?: string | null;
  code_language?: string | null;
  code_snippet?: string | null;
  expected_output?: string | null;
  code_explanation?: string | null;
}

const EXECUTABLE_LANGS = new Set(['c', 'cpp', 'java', 'python', 'js']);

export default function CodeExampleRunner({ example }: { example: LearningExampleItem }) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [liveOutput, setLiveOutput] = useState<{ stdout: string; stderr: string; status: string } | null>(null);

  const lang = String(example.code_language || '').toLowerCase();
  const canRunLive = Boolean(example.code_snippet && EXECUTABLE_LANGS.has(lang));

  const handleCopy = () => {
    if (!example.code_snippet) return;
    navigator.clipboard.writeText(example.code_snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRunSample = async () => {
    if (!example.code_snippet) return;
    setRunning(true);
    setLiveOutput(null);
    try {
      const res = await learningAPI.runCustomCode({
        code: example.code_snippet,
        language: lang,
        stdin: '',
        engine: 'judge0',
      });
      if (res?.error) {
        setLiveOutput({ stdout: '', stderr: res.message || 'Execution unavailable', status: 'Error' });
      } else {
        setLiveOutput({
          stdout: res.stdout || '',
          stderr: res.compileError || res.stderr || '',
          status: res.statusDesc || 'Accepted',
        });
      }
    } finally {
      setRunning(false);
    }
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: '14px',
        bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.75)' : '#ffffff',
        borderColor: tokens.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)',
      }}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1} sx={{ mb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Code2 size={18} color={tokens.accent} />
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
            {example.title}
          </Typography>
        </Stack>
        <Chip
          size="small"
          label={example.code_language ? example.code_language.toUpperCase() : example.example_type.toUpperCase()}
          sx={{ fontWeight: 700, fontSize: '0.7rem' }}
        />
      </Stack>

      <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 1.5, lineHeight: 1.65 }}>
        {example.problem_statement}
      </Typography>

      {example.solution_steps && (
        <Box
          sx={{
            p: 2,
            mb: 1.5,
            borderRadius: '10px',
            bgcolor: tokens.isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
            border: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
            whiteSpace: 'pre-line',
            fontSize: '0.9rem',
            lineHeight: 1.7,
            color: tokens.textPrimary,
          }}
        >
          {example.solution_steps}
        </Box>
      )}

      {example.code_snippet && (
        <Box sx={{ mb: 1.5 }}>
          <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mb: 0.75 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={copied ? <Check size={14} /> : <Copy size={14} />}
              onClick={handleCopy}
              sx={{ textTransform: 'none', borderRadius: '8px', fontWeight: 600 }}
            >
              {copied ? 'Copied' : 'Copy Code'}
            </Button>
            {canRunLive && (
              <>
                <Button
                  size="small"
                  variant="contained"
                  disabled={running}
                  startIcon={running ? <CircularProgress size={14} color="inherit" /> : <Play size={14} />}
                  onClick={handleRunSample}
                  sx={{ textTransform: 'none', borderRadius: '8px', fontWeight: 700 }}
                >
                  {running ? 'Running...' : 'Run Code'}
                </Button>
                <Button
                  size="small"
                  component={Link}
                  to={`/playground?lang=${encodeURIComponent(lang)}`}
                  variant="text"
                  endIcon={<ExternalLink size={13} />}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Playground
                </Button>
              </>
            )}
          </Stack>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 2,
              borderRadius: '12px',
              overflowX: 'auto',
              fontFamily: '"JetBrains Mono", "Fira Code", ui-monospace, monospace',
              fontSize: '0.84rem',
              lineHeight: 1.6,
              bgcolor: '#0B1220',
              color: '#e2e8f0',
              border: '1px solid rgba(42,255,255,0.18)',
            }}
          >
            <code>{example.code_snippet}</code>
          </Box>
        </Box>
      )}

      {example.expected_output && (
        <Box sx={{ mb: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
            <Terminal size={13} /> EXPECTED OUTPUT
          </Typography>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 1.5,
              borderRadius: '8px',
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.82rem',
              bgcolor: tokens.isDark ? '#111827' : '#f1f5f9',
              color: tokens.isDark ? '#86efac' : '#065f46',
              overflowX: 'auto',
            }}
          >
            {example.expected_output}
          </Box>
        </Box>
      )}

      {liveOutput && (
        <Alert severity={liveOutput.stderr ? 'warning' : 'success'} sx={{ mb: 1.5, borderRadius: '10px' }}>
          <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.4 }}>
            Sandbox Execution ({liveOutput.status})
          </Typography>
          <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
            {liveOutput.stderr || liveOutput.stdout || '(No output printed)'}
          </Box>
        </Alert>
      )}

      {example.code_explanation && (
        <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65 }}>
          <strong>Explanation: </strong>
          {example.code_explanation}
        </Typography>
      )}
    </Paper>
  );
}
