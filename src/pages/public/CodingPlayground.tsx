import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trophy,
  XCircle,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { studentAPI } from '@/lib/api';
import {
  DAILY_CHALLENGES,
  getDailyChallengeForToday,
} from '@/data/interactivePracticeData';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';

type SupportedLang = 'python' | 'cpp' | 'java' | 'c' | 'js';

const FREE_TEMPLATES: Record<SupportedLang, string> = {
  python: `nums = [4, 7, 1, 9, 2]\nprint("Sorted:", sorted(nums))\nprint("Sum:", sum(nums))`,
  cpp: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    vector<int> v = {4, 7, 1, 9, 2};\n    sort(v.begin(), v.end());\n    for (int x : v) cout << x << " ";\n    cout << "\\n";\n    return 0;\n}`,
  java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        int[] a = {4, 7, 1, 9, 2};\n        Arrays.sort(a);\n        System.out.println(Arrays.toString(a));\n    }\n}`,
  c: `#include <stdio.h>\nint main(void) {\n    int a[] = {4, 7, 1, 9, 2}, sum = 0;\n    for (int i = 0; i < 5; i++) sum += a[i];\n    printf("Sum = %d\\n", sum);\n    return 0;\n}`,
  js: `const nums = [4, 7, 1, 9, 2];\nconsole.log("Sorted:", nums.slice().sort((a, b) => a - b));`,
};

function normalizeOut(s: string) {
  return String(s || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

export default function CodingPlayground() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [searchParams] = useSearchParams();
  const { progress, markChallengeSolved } = useLearningProgress();

  const initialChallengeId = searchParams.get('challenge');
  const todayChallenge = useMemo(() => getDailyChallengeForToday(), []);
  const matchedChallenge = DAILY_CHALLENGES.find((c) => c.id === initialChallengeId) || todayChallenge;

  const initialLangParam = (searchParams.get('lang') || 'python').toLowerCase();
  const safeInitialLang: SupportedLang = (['python', 'cpp', 'java', 'c', 'js'] as const).includes(
    initialLangParam as SupportedLang
  )
    ? (initialLangParam as SupportedLang)
    : 'python';

  const [tabMode, setTabMode] = useState<'playground' | 'daily'>(
    initialChallengeId || searchParams.get('mode') === 'daily' ? 'daily' : 'playground'
  );
  const [activeChallengeId, setActiveChallengeId] = useState<string>(matchedChallenge.id);
  const activeChallenge = DAILY_CHALLENGES.find((c) => c.id === activeChallengeId) || todayChallenge;

  const [language, setLanguage] = useState<SupportedLang>(safeInitialLang);
  const [code, setCode] = useState<string>(
    tabMode === 'daily' ? activeChallenge.starterCode[safeInitialLang] : FREE_TEMPLATES[safeInitialLang]
  );
  const [stdin, setStdin] = useState<string>(
    tabMode === 'daily' ? activeChallenge.sampleInput : ''
  );

  const [running, setRunning] = useState(false);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [execStatus, setExecStatus] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<
    { idx: number; input: string; expected: string; actual: string; passed: boolean; err?: string }[]
  >([]);
  const [showSolution, setShowSolution] = useState(false);

  const switchMode = (nextMode: 'playground' | 'daily') => {
    setTabMode(nextMode);
    setStdout('');
    setStderr('');
    setExecStatus(null);
    setTestResults([]);
    if (nextMode === 'daily') {
      setCode(activeChallenge.starterCode[language]);
      setStdin(activeChallenge.sampleInput);
    } else {
      setCode(FREE_TEMPLATES[language]);
      setStdin('');
    }
  };

  const handleLanguageChange = (nextLang: SupportedLang) => {
    setLanguage(nextLang);
    setCode(tabMode === 'daily' ? activeChallenge.starterCode[nextLang] : FREE_TEMPLATES[nextLang]);
    setStdout('');
    setStderr('');
    setExecStatus(null);
    setTestResults([]);
  };

  const handleChallengeChange = (chId: string) => {
    const ch = DAILY_CHALLENGES.find((c) => c.id === chId) || todayChallenge;
    setActiveChallengeId(ch.id);
    setCode(ch.starterCode[language]);
    setStdin(ch.sampleInput);
    setStdout('');
    setStderr('');
    setExecStatus(null);
    setTestResults([]);
    setShowSolution(false);
  };

  const handleRunCustom = async () => {
    setRunning(true);
    setStdout('');
    setStderr('');
    setExecStatus(null);
    setTestResults([]);

    try {
      const res = await studentAPI.runCode({ code, language, stdin });
      if (res?.error) {
        setExecStatus('Execution Error');
        setStderr(
          res.message ||
            (typeof res.error === 'string' ? res.error : 'Could not execute code.')
        );
      } else {
        setExecStatus(res.status || 'Completed');
        setStdout(res.stdout || '');
        setStderr([res.compileError, res.stderr].filter(Boolean).join('\n'));
      }
    } catch (err: unknown) {
      setExecStatus('Network Error');
      setStderr(err instanceof Error ? err.message : 'Unable to reach isolated execution sandbox.');
    } finally {
      setRunning(false);
    }
  };

  const handleRunDailyTests = async () => {
    setRunning(true);
    setStdout('');
    setStderr('');
    setExecStatus(null);
    const results: typeof testResults = [];

    try {
      for (let i = 0; i < activeChallenge.testCases.length; i++) {
        const tc = activeChallenge.testCases[i];
        const res = await studentAPI.runCode({ code, language, stdin: tc.input });
        if (res?.error) {
          results.push({
            idx: i + 1,
            input: tc.input,
            expected: tc.expectedOutput,
            actual: '',
            passed: false,
            err:
              res.message ||
              (typeof res.error === 'string' ? res.error : 'Sandbox execution error'),
          });
          break;
        }
        const errText = [res.compileError, res.stderr].filter(Boolean).join('\n');
        const actual = res.stdout || '';
        const passed = !errText && normalizeOut(actual) === normalizeOut(tc.expectedOutput);
        results.push({
          idx: i + 1,
          input: tc.input,
          expected: tc.expectedOutput,
          actual,
          passed,
          err: errText || undefined,
        });
      }

      setTestResults(results);
      if (results.length === activeChallenge.testCases.length && results.every((r) => r.passed)) {
        setExecStatus('All Test Cases Passed');
        markChallengeSolved(activeChallenge.id);
      } else {
        setExecStatus('Some Test Cases Failed');
      }
    } catch (err: unknown) {
      setExecStatus('Network Error');
      setStderr(err instanceof Error ? err.message : 'Unable to run tests against sandbox.');
    } finally {
      setRunning(false);
    }
  };

  const isSolved = progress.solvedChallenges.includes(activeChallenge.id);

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Coding Playground & Daily Coding Challenge (C, C++, Java, Python, JS)"
        description="Run C, C++, Java, Python, and JavaScript code in an isolated Judge0 execution sandbox and solve daily algorithmic challenges with test cases."
        path="/playground"
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Coding Practice', to: '/coding-practice' },
          { label: 'Coding Playground' },
        ]}
      />

      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2} sx={{ mb: 2 }}>
          <Box>
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1 }}>
              <Terminal size={26} color={tokens.accent} />
              <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.3rem' }, fontWeight: 900 }}>
                Coding Playground &amp; Daily Challenge
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <ShieldCheck size={16} color="#22c55e" />
              <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                Executes safely via isolated Judge0 sandbox containers (never directly on the web application host).
              </Typography>
            </Stack>
          </Box>
          <Button
            component={Link}
            to="/mcq-practice"
            variant="outlined"
            size="small"
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            Try MCQ Practice &rarr;
          </Button>
        </Stack>

        <Tabs
          value={tabMode}
          onChange={(_, val) => switchMode(val)}
          aria-label="Select playground mode"
        >
          <Tab value="playground" label="Free Coding Playground" sx={{ textTransform: 'none', fontWeight: 800 }} />
          <Tab value="daily" label="Daily Coding Challenges" sx={{ textTransform: 'none', fontWeight: 800 }} />
        </Tabs>
      </Paper>

      <Grid container spacing={3}>
        {tabMode === 'daily' && (
          <Grid item xs={12} md={5}>
            <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Chip
                  icon={<Trophy size={14} />}
                  label={activeChallenge.id === todayChallenge.id ? "Today's Challenge" : 'Practice Challenge'}
                  size="small"
                  sx={{ fontWeight: 800, color: tokens.accent }}
                />
                {isSolved && <Chip label="Solved" size="small" color="success" />}
              </Stack>

              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel id="challenge-select-label">Select Challenge</InputLabel>
                <Select
                  labelId="challenge-select-label"
                  value={activeChallenge.id}
                  label="Select Challenge"
                  onChange={(e) => handleChallengeChange(e.target.value)}
                >
                  {DAILY_CHALLENGES.map((ch) => (
                    <MenuItem key={ch.id} value={ch.id}>
                      {ch.title} ({ch.difficulty})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Typography variant="h5" sx={{ fontWeight: 900, mb: 1 }}>
                {activeChallenge.title}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <Chip label={activeChallenge.difficulty} size="small" color={activeChallenge.difficulty === 'Easy' ? 'success' : 'warning'} />
                <Chip label={activeChallenge.topic} size="small" variant="outlined" />
              </Stack>

              <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 2 }}>
                {activeChallenge.description}
              </Typography>

              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.8 }}>
                Constraints
              </Typography>
              <Stack component="ul" spacing={0.5} sx={{ pl: 2.2, mt: 0, mb: 2 }}>
                {activeChallenge.constraints.map((c) => (
                  <Typography key={c} component="li" variant="caption" sx={{ color: tokens.textSecondary }}>
                    {c}
                  </Typography>
                ))}
              </Stack>

              <Box sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, border: tokens.border, mb: 2 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.5 }}>
                  SAMPLE INPUT
                </Typography>
                <Box component="pre" sx={{ m: 0, mb: 1.2, fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  {activeChallenge.sampleInput}
                </Box>
                <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.5 }}>
                  EXPECTED OUTPUT
                </Typography>
                <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  {activeChallenge.sampleOutput}
                </Box>
              </Box>

              <Button
                size="small"
                onClick={() => setShowSolution((s) => !s)}
                startIcon={showSolution ? <EyeOff size={14} /> : <Eye size={14} />}
                sx={{ textTransform: 'none', fontWeight: 700, p: 0 }}
              >
                {showSolution ? 'Hide Solution Approach' : 'Reveal Solution Explanation'}
              </Button>
              {showSolution && (
                <Alert severity="info" sx={{ mt: 1.5, borderRadius: '12px' }}>
                  {activeChallenge.solutionExplanation}
                </Alert>
              )}
            </Paper>
          </Grid>
        )}

        <Grid item xs={12} md={tabMode === 'daily' ? 7 : 12}>
          <Paper sx={{ ...tokens.cardSx, p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Code2 size={20} color={tokens.accent} />
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel id="playground-lang-label">Language</InputLabel>
                  <Select
                    labelId="playground-lang-label"
                    value={language}
                    label="Language"
                    onChange={(e) => handleLanguageChange(e.target.value as SupportedLang)}
                  >
                    <MenuItem value="python">Python 3</MenuItem>
                    <MenuItem value="cpp">C++ (GCC)</MenuItem>
                    <MenuItem value="java">Java 13</MenuItem>
                    <MenuItem value="c">C (GCC)</MenuItem>
                    <MenuItem value="js">JavaScript (Node.js)</MenuItem>
                  </Select>
                </FormControl>
              </Stack>

              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<RotateCcw size={14} />}
                  onClick={() => handleLanguageChange(language)}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  Reset Template
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  disabled={running}
                  onClick={handleRunCustom}
                  startIcon={<Play size={14} />}
                  sx={{
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 800,
                    bgcolor: tokens.accent,
                    color: tokens.accentTextOnFill,
                  }}
                >
                  {running ? 'Running...' : 'Run Code'}
                </Button>
                {tabMode === 'daily' && (
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    disabled={running}
                    onClick={handleRunDailyTests}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 800 }}
                  >
                    Run Test Cases
                  </Button>
                )}
              </Stack>
            </Stack>

            <TextField
              fullWidth
              multiline
              minRows={12}
              maxRows={20}
              aria-label="Source code editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputProps={{
                spellCheck: false,
                style: {
                  fontFamily: "'JetBrains Mono', Consolas, monospace",
                  fontSize: '0.86rem',
                  lineHeight: 1.55,
                },
              }}
              sx={{
                mb: 2,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '14px',
                  bgcolor: '#060a14',
                  color: '#f8fafc',
                },
              }}
            />

            <TextField
              fullWidth
              multiline
              minRows={2}
              maxRows={5}
              label="Custom Standard Input (stdin)"
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Optional input lines passed to stdin..."
              inputProps={{
                style: { fontFamily: 'monospace', fontSize: '0.84rem' },
              }}
              sx={{ mb: 2 }}
            />

            {(execStatus || stdout || stderr) && (
              <Box sx={{ p: 2, borderRadius: '14px', bgcolor: '#080e1c', color: '#e2e8f0', border: '1px solid rgba(42,255,255,0.2)', mb: 2 }}>
                {execStatus && (
                  <Typography variant="caption" sx={{ display: 'block', fontWeight: 800, color: '#2affff', mb: 0.8 }}>
                    STATUS: {execStatus}
                  </Typography>
                )}
                {stdout && (
                  <Box sx={{ mb: stderr ? 1.5 : 0 }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#34d399', display: 'block' }}>
                      STDOUT
                    </Typography>
                    <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.83rem', whiteSpace: 'pre-wrap' }}>
                      {stdout}
                    </Box>
                  </Box>
                )}
                {stderr && (
                  <Box>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#f87171', display: 'block' }}>
                      STDERR / COMPILER OUTPUT
                    </Typography>
                    <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.83rem', whiteSpace: 'pre-wrap', color: '#fca5a5' }}>
                      {stderr}
                    </Box>
                  </Box>
                )}
              </Box>
            )}

            {testResults.length > 0 && (
              <Stack spacing={1.2}>
                {testResults.map((tr) => (
                  <Box
                    key={tr.idx}
                    sx={{
                      p: 2,
                      borderRadius: '12px',
                      border: `1px solid ${tr.passed ? '#22c55e' : '#ef4444'}`,
                      bgcolor: tr.passed ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                        Test Case #{tr.idx}
                      </Typography>
                      <Chip
                        icon={tr.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                        label={tr.passed ? 'Passed' : 'Failed'}
                        size="small"
                        color={tr.passed ? 'success' : 'error'}
                      />
                    </Stack>
                    <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace' }}>
                      Expected: {tr.expected} | Got: {tr.err || tr.actual || '(empty)'}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
