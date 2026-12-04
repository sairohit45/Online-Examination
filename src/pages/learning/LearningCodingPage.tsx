import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CheckCircle2, Code2, History, Play, Send, Terminal, XCircle } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { LearningCodingProblem, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { useStudentAuth } from '@/context/StudentAuthContext';

const DEFAULT_FALLBACK: Record<string, string> = {
  python: '# Write your Python solution here\n',
  c: '#include <stdio.h>\nint main(void) {\n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\nint main() {\n    return 0;\n}\n',
  java: 'public class Solution {\n    public static void main(String[] args) {\n    }\n}\n',
  js: 'const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\n',
};

export default function LearningCodingPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [searchParams] = useSearchParams();
  const { refreshDbProgress } = useLearningProgress();
  const { isAuthenticated } = useStudentAuth();

  const [loading, setLoading] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [problems, setProblems] = useState<LearningCodingProblem[]>([]);
  const [activeProblem, setActiveProblem] = useState<LearningCodingProblem | null>(null);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [customStdin, setCustomStdin] = useState('');
  const [useCustomInput, setUseCustomInput] = useState(false);

  const [running, setRunning] = useState(false);
  const [evalResult, setEvalResult] = useState<any>(null);
  const [customOut, setCustomOut] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = async (problemId: number) => {
    if (!isAuthenticated) {
      setHistory([]);
      return;
    }
    const res = await learningAPI.getCodingHistory(problemId);
    if (!res?.error) setHistory(res.submissions || []);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningAPI
      .getCodingProblems({
        subject: searchParams.get('subject') || undefined,
        topic: searchParams.get('topic') || undefined,
        difficulty: difficultyFilter || undefined,
      })
      .then((res) => {
        if (!active || res?.error) return;
        const list: LearningCodingProblem[] = res.problems || [];
        setProblems(list);
        const paramSlug = searchParams.get('problem');
        const chosen = list.find((p) => p.slug === paramSlug) || list[0] || null;
        if (chosen) selectProblem(chosen);
        else setActiveProblem(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams, difficultyFilter]);

  const selectProblem = (prob: LearningCodingProblem) => {
    setActiveProblem(prob);
    setEvalResult(null);
    setCustomOut(null);
    const langs = prob.supportedLanguages || prob.supported_languages || ['python'];
    const firstLang = langs[0] || 'python';
    setLanguage(firstLang);
    const starters = prob.starterCode || prob.starter_code_json || {};
    setCode(starters[firstLang] || DEFAULT_FALLBACK[firstLang] || '');
    setCustomStdin(prob.sample_input || '');
    loadHistory(prob.id);
  };

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    const starters = activeProblem?.starterCode || activeProblem?.starter_code_json || {};
    setCode(starters[nextLang] || DEFAULT_FALLBACK[nextLang] || '');
  };

  const handleRun = async (isSubmit: boolean) => {
    if (!activeProblem) return;
    setRunning(true);
    setEvalResult(null);
    setCustomOut(null);
    try {
      if (!isSubmit && useCustomInput) {
        const res = await learningAPI.runCustomCode({
          code,
          language,
          stdin: customStdin,
          engine: activeProblem.execution_engine,
          mlDomain: activeProblem.ml_domain || 'ML',
        });
        setCustomOut(res);
      } else {
        const res = await learningAPI.evaluateCodingProblem(activeProblem.id, {
          language,
          code,
          isSubmit,
        });
        setEvalResult(res);
        if (isSubmit) refreshDbProgress();
        loadHistory(activeProblem.id);
      }
    } finally {
      setRunning(false);
    }
  };

  const monacoLang = language === 'js' ? 'javascript' : language;
  const availableLangs = activeProblem?.supportedLanguages || activeProblem?.supported_languages || ['python', 'c', 'cpp', 'java'];

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title="Coding Practice Workbench (Judge0 & ML Sandbox)"
        description="Solve syllabus-linked programming problems across C, C++, Java, Python, and ML Sandbox."
        path="/learning/coding"
        noIndex
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          { label: 'Coding Practice' },
        ]}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : !activeProblem ? (
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Code2 size={36} color={tokens.accent} />
          <Typography variant="h5" sx={{ fontWeight: 900, mt: 1.5 }}>
            No coding challenges match this filter yet
          </Typography>
          <Button component={Link} to="/learning/coding" variant="contained" sx={{ mt: 2, borderRadius: '10px', textTransform: 'none' }}>
            View All Coding Problems
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2.5}>
          {/* Left Panel: Problem Picker + Problem Spec */}
          <Grid item xs={12} lg={5}>
            <Paper sx={{ ...tokens.cardSx, p: 2.5, mb: 2 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <FormControl fullWidth size="small">
                  <InputLabel>Select Coding Challenge</InputLabel>
                  <Select
                    value={activeProblem.slug}
                    label="Select Coding Challenge"
                    onChange={(e) => {
                      const next = problems.find((p) => p.slug === e.target.value);
                      if (next) selectProblem(next);
                    }}
                  >
                    {problems.map((p) => (
                      <MenuItem key={p.slug} value={p.slug}>
                        {p.title} ({p.difficulty})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl size="small" sx={{ minWidth: 135 }}>
                  <InputLabel>Difficulty</InputLabel>
                  <Select value={difficultyFilter} label="Difficulty" onChange={(e) => setDifficultyFilter(e.target.value)}>
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="Beginner">Beginner</MenuItem>
                    <MenuItem value="Easy">Easy</MenuItem>
                    <MenuItem value="Medium">Medium</MenuItem>
                    <MenuItem value="Hard">Hard</MenuItem>
                    <MenuItem value="Advanced">Advanced</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Paper>

            <Paper sx={{ ...tokens.cardSx, p: 3 }}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                <Chip size="small" label={activeProblem.difficulty} color="primary" />
                <Chip
                  size="small"
                  variant="outlined"
                  label={activeProblem.execution_engine === 'ml_sandbox' ? 'Python ML Sandbox' : 'Judge0 Engine'}
                />
                {activeProblem.topic_slug && (
                  <Chip
                    size="small"
                    component={Link}
                    clickable
                    to={`/learning/topic/${activeProblem.topic_slug}`}
                    label={`Topic: ${activeProblem.topic_title}`}
                    variant="outlined"
                  />
                )}
              </Stack>

              <Typography variant="h5" sx={{ fontWeight: 900, color: tokens.textPrimary, mb: 1.5 }}>
                {activeProblem.title}
              </Typography>

              <Typography variant="body1" sx={{ color: tokens.textPrimary, lineHeight: 1.7, mb: 2, whiteSpace: 'pre-line' }}>
                {activeProblem.problem_description}
              </Typography>

              {activeProblem.input_format && (
                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>INPUT FORMAT</Typography>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary }}>{activeProblem.input_format}</Typography>
                </Box>
              )}

              {activeProblem.output_format && (
                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>OUTPUT FORMAT</Typography>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary }}>{activeProblem.output_format}</Typography>
                </Box>
              )}

              {activeProblem.constraints_text && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>CONSTRAINTS</Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', color: tokens.textSecondary }}>
                    {activeProblem.constraints_text}
                  </Typography>
                </Box>
              )}

              <Paper variant="outlined" sx={{ p: 1.75, borderRadius: '12px', bgcolor: tokens.surfaceSubtle }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent, display: 'block', mb: 0.75 }}>
                  SAMPLE TEST CASE {activeProblem.hidden_test_count ? `(+ ${activeProblem.hidden_test_count} Hidden on Submit)` : ''}
                </Typography>
                {activeProblem.sample_input ? (
                  <Box sx={{ mb: 1 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>Input:</Typography>
                    <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.82rem' }}>{activeProblem.sample_input}</Box>
                  </Box>
                ) : null}
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>Expected Output:</Typography>
                  <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.82rem', color: '#22c55e' }}>{activeProblem.sample_output}</Box>
                </Box>
              </Paper>
            </Paper>
          </Grid>

          {/* Right Panel: Monaco Editor + Output Console */}
          <Grid item xs={12} lg={7}>
            <Paper sx={{ ...tokens.cardSx, p: 2.25 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ mb: 1.75 }}>
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Language</InputLabel>
                  <Select value={language} label="Language" onChange={(e) => handleLanguageChange(e.target.value)}>
                    {availableLangs.map((l) => (
                      <MenuItem key={l} value={l}>{l.toUpperCase()}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button
                    size="small"
                    variant={useCustomInput ? 'contained' : 'outlined'}
                    onClick={() => setUseCustomInput((v) => !v)}
                    sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                  >
                    {useCustomInput ? 'Using Custom Stdin' : 'Custom Input'}
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={running}
                    startIcon={<Play size={15} />}
                    onClick={() => handleRun(false)}
                    sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                  >
                    Run Code
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    disabled={running}
                    startIcon={<Send size={15} />}
                    onClick={() => handleRun(true)}
                    sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 800 }}
                  >
                    Submit Solution
                  </Button>
                </Stack>
              </Stack>

              <Box sx={{ borderRadius: '12px', overflow: 'hidden', border: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.15)'}`, mb: 2 }}>
                <Editor
                  height="380px"
                  language={monacoLang}
                  theme={tokens.isDark ? 'vs-dark' : 'light'}
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{ fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true }}
                />
              </Box>

              {useCustomInput && (
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  size="small"
                  label="Custom Standard Input (stdin)"
                  value={customStdin}
                  onChange={(e) => setCustomStdin(e.target.value)}
                  sx={{ mb: 2, fontFamily: 'monospace' }}
                />
              )}

              {/* Execution Result Console */}
              {running && (
                <Alert severity="info" icon={<CircularProgress size={16} />} sx={{ borderRadius: '10px' }}>
                  Executing inside isolated sandbox...
                </Alert>
              )}

              {customOut && !running && (
                <Paper variant="outlined" sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent, display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                    <Terminal size={14} /> CUSTOM EXECUTION ({customOut.statusDesc || (customOut.error ? 'Error' : 'Done')})
                  </Typography>
                  <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.84rem', whiteSpace: 'pre-wrap' }}>
                    {customOut.message || customOut.compileError || customOut.stderr || customOut.stdout || '(No stdout)'}
                  </Box>
                </Paper>
              )}

              {evalResult && !running && (
                <Box sx={{ mb: 2.5 }}>
                  {evalResult.error ? (
                    <Alert severity="error" sx={{ borderRadius: '10px' }}>{evalResult.message}</Alert>
                  ) : (
                    <>
                      <Alert
                        icon={evalResult.verdict === 'Accepted' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                        severity={evalResult.verdict === 'Accepted' ? 'success' : 'warning'}
                        sx={{ borderRadius: '10px', mb: 1.5 }}
                      >
                        <strong>{evalResult.verdict}</strong> — Passed {evalResult.passed} / {evalResult.total} test cases ({evalResult.scorePct}%).
                      </Alert>
                      <Stack spacing={1}>
                        {(evalResult.detailedResults || []).map((tc: any) => (
                          <Paper key={tc.testCase} variant="outlined" sx={{ p: 1.5, borderRadius: '10px' }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Typography variant="caption" sx={{ fontWeight: 800 }}>
                                Case #{tc.testCase} {tc.isHidden ? '(Hidden)' : '(Sample)'}
                              </Typography>
                              <Chip size="small" label={tc.status} color={tc.passed ? 'success' : 'error'} variant="outlined" />
                            </Stack>
                            {!tc.isHidden && (
                              <Box component="pre" sx={{ mt: 0.75, mb: 0, fontFamily: 'monospace', fontSize: '0.78rem', whiteSpace: 'pre-wrap', color: tokens.textSecondary }}>
                                {tc.compileError || tc.stderr || `Output: ${tc.actualOutput || '(empty)'}`}
                              </Box>
                            )}
                          </Paper>
                        ))}
                      </Stack>
                    </>
                  )}
                </Box>
              )}

              {/* Submission History */}
              <Box sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, display: 'flex', alignItems: 'center', gap: 0.75, color: tokens.textPrimary }}>
                  <History size={15} color={tokens.accent} /> Submission History
                </Typography>
                {!isAuthenticated ? (
                  <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                    Sign in as a student to save and view your past coding submissions.
                  </Typography>
                ) : history.length === 0 ? (
                  <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                    No submissions yet for this problem. Run or submit your solution to record history.
                  </Typography>
                ) : (
                  <Stack spacing={0.85} sx={{ maxHeight: 220, overflowY: 'auto' }}>
                    {history.map((sub) => (
                      <Paper key={sub.id} variant="outlined" sx={{ p: 1.25, borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Box>
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <Chip size="small" label={sub.verdict} color={sub.verdict === 'Accepted' ? 'success' : 'warning'} variant="outlined" />
                            <Chip size="small" label={String(sub.language).toUpperCase()} />
                            <Typography variant="caption" sx={{ fontWeight: 700 }}>
                              {sub.passedCases}/{sub.totalCases} ({sub.scorePct}%)
                            </Typography>
                          </Stack>
                          <Typography variant="caption" sx={{ color: tokens.textMuted, display: 'block', mt: 0.25 }}>
                            {new Date(sub.createdAt).toLocaleString()} {sub.isSubmit ? '• Official Submit' : '• Sample Run'}
                          </Typography>
                        </Box>
                        <Button
                          size="small"
                          variant="text"
                          onClick={() => {
                            setLanguage(sub.language);
                            setCode(sub.sourceCode);
                          }}
                          sx={{ textTransform: 'none', fontWeight: 700 }}
                        >
                          Load Code
                        </Button>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}
    </PublicPageLayout>
  );
}
