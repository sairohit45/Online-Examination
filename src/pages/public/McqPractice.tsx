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
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  History,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { PUBLIC_MCQ_BANK, type DifficultyLevel } from '@/data/interactivePracticeData';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';

const DIFFICULTIES: readonly ('All' | DifficultyLevel)[] = ['All', 'Easy', 'Medium', 'Hard'];

export default function McqPractice() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [searchParams] = useSearchParams();
  const { progress, recordMcqAttempt } = useLearningProgress();

  const initialSubj = searchParams.get('subject') || 'ALL';
  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    PUBLIC_MCQ_BANK.forEach((q) => map.set(q.subjectId, q.subjectLabel));
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, []);

  const validInitial = subjectOptions.some((s) => s.id === initialSubj) ? initialSubj : 'ALL';

  const [subjectFilter, setSubjectFilter] = useState<string>(validInitial);
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [sessionCompleted, setSessionCompleted] = useState(false);

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    PUBLIC_MCQ_BANK.forEach((q) => {
      if (subjectFilter === 'ALL' || q.subjectId === subjectFilter) {
        set.add(q.topic);
      }
    });
    return Array.from(set).sort();
  }, [subjectFilter]);

  const filteredQuestions = useMemo(() => {
    return PUBLIC_MCQ_BANK.filter((q) => {
      if (subjectFilter !== 'ALL' && q.subjectId !== subjectFilter) return false;
      if (topicFilter !== 'ALL' && q.topic !== topicFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [subjectFilter, topicFilter, difficultyFilter]);

  const safeIdx = Math.min(currentIdx, Math.max(0, filteredQuestions.length - 1));
  const currentQ = filteredQuestions[safeIdx];

  const resetPractice = () => {
    setSelectedAnswers({});
    setCheckedQuestions({});
    setSessionCompleted(false);
    setCurrentIdx(0);
  };

  const handleSubjectChange = (val: string) => {
    setSubjectFilter(val);
    setTopicFilter('ALL');
    resetPractice();
  };

  const handleDifficultyChange = (val: 'All' | DifficultyLevel) => {
    setDifficultyFilter(val);
    resetPractice();
  };

  const handleSelectOption = (qId: string, optionIdx: number) => {
    if (sessionCompleted) return;
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const handleCheckCurrent = () => {
    if (!currentQ) return;
    setCheckedQuestions((prev) => ({ ...prev, [currentQ.id]: true }));
  };

  const handleFinishPractice = () => {
    if (filteredQuestions.length === 0) return;
    const revealedAll: Record<string, boolean> = {};
    let score = 0;
    filteredQuestions.forEach((q) => {
      revealedAll[q.id] = true;
      if (selectedAnswers[q.id] === q.correctIndex) {
        score += 1;
      }
    });
    setCheckedQuestions(revealedAll);
    setSessionCompleted(true);

    const subjLabel =
      subjectFilter === 'ALL'
        ? 'Mixed CS Practice'
        : (subjectOptions.find((s) => s.id === subjectFilter)?.label || subjectFilter);

    recordMcqAttempt({
      subject: subjLabel,
      difficulty: difficultyFilter,
      score,
      total: filteredQuestions.length,
    });
  };

  const correctCount = filteredQuestions.reduce(
    (acc, q) => acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Public MCQ Practice — C, C++, Java, Python & Core CS"
        description="Practice conceptual Computer Science multiple-choice questions by subject, topic, and difficulty with instant step-by-step explanations."
        path="/mcq-practice"
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Coding Practice', to: '/coding-practice' },
          { label: 'MCQ Practice' },
        ]}
      />

      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2} sx={{ mb: 3 }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <HelpCircle size={24} color={tokens.accent} />
              <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.3rem' }, fontWeight: 900 }}>
                Interactive CS MCQ Practice
              </Typography>
            </Stack>
            <Typography variant="body1" sx={{ color: tokens.textSecondary }}>
              Filter by subject, topic, or difficulty to practice conceptual fundamentals without login.
            </Typography>
          </Box>
          <Button
            component={Link}
            to="/progress"
            variant="outlined"
            size="small"
            startIcon={<History size={15} />}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            View My Progress
          </Button>
        </Stack>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="mcq-subject-label">Subject</InputLabel>
              <Select
                labelId="mcq-subject-label"
                value={subjectFilter}
                label="Subject"
                onChange={(e) => handleSubjectChange(e.target.value)}
              >
                <MenuItem value="ALL">All Subjects ({PUBLIC_MCQ_BANK.length})</MenuItem>
                {subjectOptions.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="mcq-topic-label">Topic</InputLabel>
              <Select
                labelId="mcq-topic-label"
                value={topicFilter}
                label="Topic"
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  resetPractice();
                }}
              >
                <MenuItem value="ALL">All Topics</MenuItem>
                {availableTopics.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="mcq-diff-label">Difficulty</InputLabel>
              <Select
                labelId="mcq-diff-label"
                value={difficultyFilter}
                label="Difficulty"
                onChange={(e) => handleDifficultyChange(e.target.value as 'All' | DifficultyLevel)}
              >
                {DIFFICULTIES.map((d) => (
                  <MenuItem key={d} value={d}>
                    {d === 'All' ? 'All Difficulties' : d}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {filteredQuestions.length === 0 ? (
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
            No Questions Match Selected Filters
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2 }}>
            Try selecting &ldquo;All Topics&rdquo; or &ldquo;All Difficulties&rdquo; to expand your practice set.
          </Typography>
          <Button
            variant="contained"
            onClick={() => {
              setSubjectFilter('ALL');
              setTopicFilter('ALL');
              setDifficultyFilter('All');
              resetPractice();
            }}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            Reset Filters
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {/* Question Area */}
          <Grid item xs={12} md={8}>
            {sessionCompleted && (
              <Alert
                severity={correctCount >= filteredQuestions.length / 2 ? 'success' : 'info'}
                sx={{ mb: 3, borderRadius: '14px' }}
                action={
                  <Button color="inherit" size="small" startIcon={<RotateCcw size={14} />} onClick={resetPractice}>
                    Retry Set
                  </Button>
                }
              >
                <strong>Practice Score:</strong> {correctCount} / {filteredQuestions.length} (
                {Math.round((correctCount / filteredQuestions.length) * 100)}%). Review any question below to read explanations.
              </Alert>
            )}

            <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
                <Stack direction="row" spacing={1}>
                  <Chip label={currentQ.subjectLabel} size="small" sx={{ fontWeight: 700 }} />
                  <Chip label={currentQ.topic} size="small" variant="outlined" />
                  <Chip
                    label={currentQ.difficulty}
                    size="small"
                    color={currentQ.difficulty === 'Easy' ? 'success' : currentQ.difficulty === 'Medium' ? 'warning' : 'error'}
                  />
                </Stack>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>
                  Question {safeIdx + 1} of {filteredQuestions.length}
                </Typography>
              </Stack>

              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.5, mb: 3 }}>
                {currentQ.question}
              </Typography>

              <Stack spacing={1.5} role="radiogroup" aria-label="Answer options" sx={{ mb: 3 }}>
                {currentQ.options.map((opt, idx) => {
                  const chosen = selectedAnswers[currentQ.id] === idx;
                  const revealed = Boolean(checkedQuestions[currentQ.id]);
                  const isCorrect = idx === currentQ.correctIndex;

                  let borderColor = tokens.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
                  let bgcolor = tokens.surfaceSubtle;

                  if (revealed) {
                    if (isCorrect) {
                      borderColor = '#22c55e';
                      bgcolor = 'rgba(34, 197, 94, 0.12)';
                    } else if (chosen && !isCorrect) {
                      borderColor = '#ef4444';
                      bgcolor = 'rgba(239, 68, 68, 0.12)';
                    }
                  } else if (chosen) {
                    borderColor = tokens.accent;
                    bgcolor = tokens.isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)';
                  }

                  return (
                    <Button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      onClick={() => handleSelectOption(currentQ.id, idx)}
                      sx={{
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        px: 2.25,
                        py: 1.5,
                        borderRadius: '12px',
                        textTransform: 'none',
                        border: `1.5px solid ${borderColor}`,
                        bgcolor,
                        color: tokens.textPrimary,
                        fontWeight: chosen ? 800 : 600,
                      }}
                    >
                      <span>
                        <strong>{['A', 'B', 'C', 'D'][idx]}.</strong> {opt}
                      </span>
                      {revealed && isCorrect && <CheckCircle2 size={18} color="#22c55e" />}
                      {revealed && chosen && !isCorrect && <XCircle size={18} color="#ef4444" />}
                    </Button>
                  );
                })}
              </Stack>

              {checkedQuestions[currentQ.id] && (
                <Alert
                  severity={selectedAnswers[currentQ.id] === currentQ.correctIndex ? 'success' : 'info'}
                  sx={{ mb: 3, borderRadius: '12px' }}
                >
                  <strong>Explanation:</strong> {currentQ.explanation}
                </Alert>
              )}

              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={safeIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    startIcon={<ArrowLeft size={15} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={safeIdx >= filteredQuestions.length - 1}
                    onClick={() => setCurrentIdx((i) => Math.min(filteredQuestions.length - 1, i + 1))}
                    endIcon={<ArrowRight size={15} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                  >
                    Next
                  </Button>
                </Stack>

                <Stack direction="row" spacing={1}>
                  {!checkedQuestions[currentQ.id] && (
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={selectedAnswers[currentQ.id] === undefined}
                      onClick={handleCheckCurrent}
                      sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                    >
                      Check Answer
                    </Button>
                  )}
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleFinishPractice}
                    sx={{
                      borderRadius: '10px',
                      textTransform: 'none',
                      fontWeight: 800,
                      bgcolor: tokens.accent,
                      color: tokens.accentTextOnFill,
                    }}
                  >
                    Finish &amp; Score Set
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          </Grid>

          {/* Question Navigator & Recent Practice History */}
          <Grid item xs={12} md={4}>
            <Stack spacing={3}>
              <Paper sx={{ ...tokens.cardSx, p: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 900, mb: 1.5 }}>
                  Question Navigator
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {filteredQuestions.map((q, idx) => {
                    const active = idx === safeIdx;
                    const answered = selectedAnswers[q.id] !== undefined;
                    const checked = Boolean(checkedQuestions[q.id]);
                    const correct = checked && selectedAnswers[q.id] === q.correctIndex;
                    return (
                      <Button
                        key={q.id}
                        size="small"
                        onClick={() => setCurrentIdx(idx)}
                        variant={active ? 'contained' : 'outlined'}
                        color={checked ? (correct ? 'success' : 'error') : answered ? 'primary' : 'inherit'}
                        sx={{ minWidth: 40, borderRadius: '10px', fontWeight: 800 }}
                      >
                        {idx + 1}
                      </Button>
                    );
                  })}
                </Stack>
              </Paper>

              <Paper sx={{ ...tokens.cardSx, p: 3 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 900, mb: 1.5 }}>
                  Recent Practice History
                </Typography>
                {progress.mcqHistory.length === 0 ? (
                  <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                    Complete a practice set to save your local attempt scores here.
                  </Typography>
                ) : (
                  <Stack spacing={1.2}>
                    {progress.mcqHistory.slice(0, 5).map((entry) => (
                      <Box
                        key={entry.id}
                        sx={{ p: 1.5, borderRadius: '10px', bgcolor: tokens.surfaceSubtle, border: tokens.border }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" sx={{ fontWeight: 800 }}>
                            {entry.subject}
                          </Typography>
                          <Chip label={`${entry.score}/${entry.total}`} size="small" color="primary" />
                        </Stack>
                        <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                          Difficulty: {entry.difficulty}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      )}
    </PublicPageLayout>
  );
}
