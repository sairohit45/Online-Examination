import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { Award, CheckCircle2, ChevronDown, RotateCcw, XCircle } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { LearningPracticeQuestion, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useLearningProgress } from '@/context/LearningProgressContext';

export default function TopicPracticePage() {
  const { topicSlug } = useParams<{ topicSlug: string }>();
  const [searchParams] = useSearchParams();
  const subjectParam = searchParams.get('subject') || '';
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { refreshDbProgress } = useLearningProgress();

  const [qType, setQType] = useState(searchParams.get('type') || '');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<LearningPracticeQuestion[]>([]);
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [results, setResults] = useState<Record<number, { isCorrect: boolean; correctOptionIndex: number | null; explanation?: string | null }>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [retryIncorrectOnly, setRetryIncorrectOnly] = useState(false);
  const [assessmentSummary, setAssessmentSummary] = useState<{ correct: number; total: number; scorePct: number } | null>(null);
  const [submittingBatch, setSubmittingBatch] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setAssessmentSummary(null);
    learningAPI
      .getPracticeQuestions({
        topic: topicSlug || undefined,
        subject: subjectParam || undefined,
        type: qType || undefined,
        difficulty: difficulty || undefined,
        limit: 40,
      })
      .then((res) => {
        if (active && !res?.error) {
          setQuestions(res.items || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topicSlug, subjectParam, qType, difficulty]);

  const handleCheckSingleMcq = async (q: LearningPracticeQuestion) => {
    const pick = selected[q.id];
    if (pick === undefined) return;
    const res = await learningAPI.submitPracticeAttempt({
      questionId: q.id,
      attemptMode: 'mcq',
      selectedOptionIndex: pick,
    });
    if (!res?.error) {
      setResults((prev) => ({
        ...prev,
        [q.id]: {
          isCorrect: Boolean(res.isCorrect),
          correctOptionIndex: res.correctOptionIndex ?? null,
          explanation: res.explanation,
        },
      }));
      refreshDbProgress();
    }
  };

  const mcqQuestions = questions.filter((q) => q.question_type === 'mcq');
  const firstTopicId = questions[0]?.topic_id;

  const handleSubmitAssessment = async () => {
    if (!firstTopicId || mcqQuestions.length === 0) return;
    const responses = mcqQuestions
      .filter((q) => selected[q.id] !== undefined)
      .map((q) => ({ questionId: q.id, selectedOptionIndex: selected[q.id] }));
    if (responses.length === 0) return;

    setSubmittingBatch(true);
    try {
      const res = await learningAPI.submitPracticeAttempt({
        topicId: firstTopicId,
        attemptMode: 'topic_assessment',
        assessmentResponses: responses,
      });
      if (!res?.error) {
        setAssessmentSummary({ correct: res.correct, total: res.total, scorePct: res.scorePct });
        const nextMap: Record<number, any> = {};
        (res.breakdown || []).forEach((b: any) => {
          nextMap[b.questionId] = {
            isCorrect: b.isCorrect,
            correctOptionIndex: b.correctOptionIndex,
            explanation: b.explanation,
          };
        });
        setResults((prev) => ({ ...prev, ...nextMap }));
        refreshDbProgress();
      }
    } finally {
      setSubmittingBatch(false);
    }
  };

  const handleRetryIncorrect = () => {
    const wrongIds = Object.entries(results)
      .filter(([, r]) => !r.isCorrect)
      .map(([id]) => Number(id));
    if (wrongIds.length === 0) return;
    setSelected((prev) => {
      const copy = { ...prev };
      wrongIds.forEach((id) => delete copy[id]);
      return copy;
    });
    setResults((prev) => {
      const copy = { ...prev };
      wrongIds.forEach((id) => delete copy[id]);
      return copy;
    });
    setRetryIncorrectOnly(true);
    setAssessmentSummary(null);
  };

  const displayedQuestions = retryIncorrectOnly
    ? questions.filter((q) => !results[q.id]?.isCorrect)
    : questions;

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Practice Questions & Topic Assessment"
        description="Practice server-graded MCQs, short 2-mark answers, long 5/10-mark exam questions, numericals, and interview Q&As."
        path="/learning/practice"
        noIndex
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          ...(topicSlug ? [{ label: 'Topic Notes', to: `/learning/topic/${topicSlug}` }] : []),
          { label: 'Practice & Assessment' },
        ]}
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.65rem', md: '2.2rem' }, fontWeight: 900, color: tokens.textPrimary }}>
            Interactive Practice &amp; Topic Assessment
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
            Score 80%+ on topic assessments after reading to achieve Verified Mastery.
          </Typography>
        </Box>
        {topicSlug && (
          <Button component={Link} to={`/learning/topic/${topicSlug}`} variant="outlined" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            Back to Topic Notes
          </Button>
        )}
      </Stack>

      {/* Filters */}
      <Paper sx={{ ...tokens.cardSx, p: 2.5, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <FormControl size="small" sx={{ minWidth: 165 }}>
              <InputLabel>Question Type</InputLabel>
              <Select value={qType} label="Question Type" onChange={(e) => { setQType(e.target.value); setRetryIncorrectOnly(false); }}>
                <MenuItem value="">All Question Types</MenuItem>
                <MenuItem value="mcq">MCQs</MenuItem>
                <MenuItem value="short_answer">Short Answer (2M)</MenuItem>
                <MenuItem value="long_answer">Long Answer (5M-10M)</MenuItem>
                <MenuItem value="numerical">Numerical Problems</MenuItem>
                <MenuItem value="interview">Interview Q&amp;A</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 145 }}>
              <InputLabel>Difficulty</InputLabel>
              <Select value={difficulty} label="Difficulty" onChange={(e) => setDifficulty(e.target.value)}>
                <MenuItem value="">All Levels</MenuItem>
                <MenuItem value="Easy">Easy</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="Hard">Hard</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          <Stack direction="row" spacing={1}>
            {Object.values(results).some((r) => !r.isCorrect) && (
              <Button size="small" variant="outlined" color="warning" startIcon={<RotateCcw size={15} />} onClick={handleRetryIncorrect} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                Retry Incorrect
              </Button>
            )}
            {topicSlug && mcqQuestions.length > 0 && (
              <Button
                size="small"
                variant="contained"
                disabled={submittingBatch}
                startIcon={<Award size={15} />}
                onClick={handleSubmitAssessment}
                sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
              >
                Grade All MCQs as Assessment
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>

      {assessmentSummary && (
        <Alert severity={assessmentSummary.scorePct >= 80 ? 'success' : 'info'} sx={{ mb: 3, borderRadius: '12px' }}>
          <strong>Topic Assessment Result:</strong> {assessmentSummary.correct} / {assessmentSummary.total} correct ({assessmentSummary.scorePct}%).
          {assessmentSummary.scorePct >= 80 ? ' Mastery benchmark (>= 80%) met!' : ' Score 80%+ after reading the topic to earn Mastery.'}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : displayedQuestions.length === 0 ? (
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            No practice questions match this filter yet
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
            Try selecting All Question Types or explore another subject in the Learning Hub.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={2}>
          {displayedQuestions.map((q, idx) => {
            const r = results[q.id];
            const isMcq = q.question_type === 'mcq';
            return (
              <Paper key={q.id} sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={`Q${idx + 1}`} color="primary" />
                    <Chip size="small" label={q.question_type.replace('_', ' ').toUpperCase()} variant="outlined" />
                    <Chip size="small" label={q.difficulty} variant="outlined" />
                    {q.subject_title && (
                      <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                        {q.subject_title} {q.topic_title ? `• ${q.topic_title}` : ''}
                      </Typography>
                    )}
                  </Stack>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>
                    {q.marks} Marks
                  </Typography>
                </Stack>

                <Typography variant="body1" sx={{ fontWeight: 700, mb: 1.75, color: tokens.textPrimary }}>
                  {q.question_text}
                </Typography>

                {isMcq ? (
                  <>
                    <Stack spacing={0.75} sx={{ mb: 1.5 }}>
                      {q.options.map((opt) => {
                        const picked = selected[q.id] === opt.optionIndex;
                        const isRight = r && r.correctOptionIndex === opt.optionIndex;
                        const isWrong = r && picked && !r.isCorrect;
                        return (
                          <Box
                            key={opt.optionIndex}
                            onClick={() => !r && setSelected((prev) => ({ ...prev, [q.id]: opt.optionIndex }))}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              p: 1,
                              borderRadius: '10px',
                              cursor: r ? 'default' : 'pointer',
                              border: `1px solid ${
                                isRight ? '#22c55e' : isWrong ? '#ef4444' : picked ? tokens.accent : tokens.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)'
                              }`,
                              bgcolor: isRight ? 'rgba(34,197,94,0.1)' : isWrong ? 'rgba(239,68,68,0.1)' : 'transparent',
                            }}
                          >
                            <Radio checked={picked} size="small" disabled={Boolean(r)} />
                            <Typography variant="body2" sx={{ color: tokens.textPrimary }}>{opt.optionText}</Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                    {!r ? (
                      <Button
                        size="small"
                        variant="contained"
                        disabled={selected[q.id] === undefined}
                        onClick={() => handleCheckSingleMcq(q)}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                      >
                        Check Answer
                      </Button>
                    ) : (
                      <Alert icon={r.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />} severity={r.isCorrect ? 'success' : 'error'} sx={{ borderRadius: '10px' }}>
                        <strong>{r.isCorrect ? 'Correct! ' : 'Incorrect. '}</strong>
                        {r.explanation || ''}
                      </Alert>
                    )}
                  </>
                ) : (
                  <>
                    <Button
                      size="small"
                      variant="outlined"
                      endIcon={<ChevronDown size={15} />}
                      onClick={() => {
                        const open = !revealed[q.id];
                        setRevealed((prev) => ({ ...prev, [q.id]: open }));
                        if (open && localStorage.getItem('studentToken')) {
                          learningAPI.submitPracticeAttempt({ questionId: q.id, attemptMode: q.question_type }).then(() => refreshDbProgress());
                        }
                      }}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                    >
                      {revealed[q.id] ? 'Hide Solution' : 'Reveal Step-by-Step Solution'}
                    </Button>
                    <Collapse in={Boolean(revealed[q.id])}>
                      <Box sx={{ mt: 1.5, p: 2, borderRadius: '10px', bgcolor: tokens.surfaceSubtle, whiteSpace: 'pre-line', fontSize: '0.9rem', lineHeight: 1.7 }}>
                        {q.step_by_step_solution || q.model_answer}
                        {q.step_by_step_solution && q.model_answer ? `\n\nFinal Answer: ${q.model_answer}` : ''}
                      </Box>
                    </Collapse>
                  </>
                )}
              </Paper>
            );
          })}
        </Stack>
      )}
    </PublicPageLayout>
  );
}
