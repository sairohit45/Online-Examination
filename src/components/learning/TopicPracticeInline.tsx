import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Collapse,
  Paper,
  Radio,
  Stack,
  Typography,
} from '@mui/material';
import { CheckCircle2, ChevronDown, HelpCircle, XCircle } from 'lucide-react';
import { LearningPracticeQuestion, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useLearningProgress } from '@/context/LearningProgressContext';

interface McqResultState {
  selectedOptionIndex: number;
  isCorrect: boolean;
  correctOptionIndex: number | null;
  explanation?: string | null;
}

export default function TopicPracticeInline({ questions }: { questions: LearningPracticeQuestion[] }) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { refreshDbProgress } = useLearningProgress();

  const [selectedMap, setSelectedMap] = useState<Record<number, number>>({});
  const [resultMap, setResultMap] = useState<Record<number, McqResultState>>({});
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);

  const mcqs = questions.filter((q) => q.question_type === 'mcq');
  const descriptive = questions.filter((q) => q.question_type !== 'mcq' && q.question_type !== 'interview');
  const interviews = questions.filter((q) => q.question_type === 'interview');

  const handleCheckMcq = async (q: LearningPracticeQuestion) => {
    const choice = selectedMap[q.id];
    if (choice === undefined) return;
    setSubmittingId(q.id);
    try {
      const res = await learningAPI.submitPracticeAttempt({
        questionId: q.id,
        attemptMode: 'mcq',
        selectedOptionIndex: choice,
      });
      if (!res?.error) {
        setResultMap((prev) => ({
          ...prev,
          [q.id]: {
            selectedOptionIndex: choice,
            isCorrect: Boolean(res.isCorrect),
            correctOptionIndex: res.correctOptionIndex ?? null,
            explanation: res.explanation || null,
          },
        }));
        refreshDbProgress();
      }
    } finally {
      setSubmittingId(null);
    }
  };

  const handleToggleReveal = async (q: LearningPracticeQuestion) => {
    const next = !revealedMap[q.id];
    setRevealedMap((prev) => ({ ...prev, [q.id]: next }));
    if (next && localStorage.getItem('studentToken')) {
      learningAPI.submitPracticeAttempt({
        questionId: q.id,
        attemptMode: q.question_type,
      }).then(() => refreshDbProgress());
    }
  };

  if (questions.length === 0) return null;

  return (
    <Stack spacing={3}>
      {mcqs.length > 0 && (
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, color: tokens.textPrimary }}>
            Quick Check MCQs ({mcqs.length})
          </Typography>
          <Stack spacing={2}>
            {mcqs.map((q, idx) => {
              const res = resultMap[q.id];
              return (
                <Paper key={q.id} variant="outlined" sx={{ p: 2.25, borderRadius: '14px', ...tokens.cardSx }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent }}>
                      Q{idx + 1} • {q.difficulty}
                    </Typography>
                    <Chip size="small" label={`${q.marks} Mark`} variant="outlined" />
                  </Stack>
                  <Typography variant="body1" sx={{ fontWeight: 600, mb: 1.5, color: tokens.textPrimary }}>
                    {q.question_text}
                  </Typography>

                  <Stack spacing={0.75} sx={{ mb: 1.5 }}>
                    {q.options.map((opt) => {
                      const picked = selectedMap[q.id] === opt.optionIndex;
                      const isCorrectOpt = res && res.correctOptionIndex === opt.optionIndex;
                      const isWrongPicked = res && picked && !res.isCorrect;
                      return (
                        <Box
                          key={opt.optionIndex}
                          onClick={() => !res && setSelectedMap((prev) => ({ ...prev, [q.id]: opt.optionIndex }))}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            p: 1,
                            borderRadius: '10px',
                            cursor: res ? 'default' : 'pointer',
                            border: `1px solid ${
                              isCorrectOpt
                                ? '#22c55e'
                                : isWrongPicked
                                ? '#ef4444'
                                : picked
                                ? tokens.accent
                                : tokens.isDark
                                ? 'rgba(255,255,255,0.1)'
                                : 'rgba(15,23,42,0.12)'
                            }`,
                            bgcolor: isCorrectOpt
                              ? 'rgba(34,197,94,0.1)'
                              : isWrongPicked
                              ? 'rgba(239,68,68,0.1)'
                              : 'transparent',
                          }}
                        >
                          <Radio checked={picked} size="small" disabled={Boolean(res)} />
                          <Typography variant="body2" sx={{ color: tokens.textPrimary, fontWeight: picked ? 700 : 500 }}>
                            {opt.optionText}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Stack>

                  {!res ? (
                    <Button
                      size="small"
                      variant="contained"
                      disabled={selectedMap[q.id] === undefined || submittingId === q.id}
                      onClick={() => handleCheckMcq(q)}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                    >
                      Check Answer
                    </Button>
                  ) : (
                    <Alert
                      icon={res.isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                      severity={res.isCorrect ? 'success' : 'error'}
                      sx={{ borderRadius: '10px' }}
                    >
                      <strong>{res.isCorrect ? 'Correct! ' : 'Not quite. '}</strong>
                      {res.explanation || 'Review the explanation in the topic notes above.'}
                    </Alert>
                  )}
                </Paper>
              );
            })}
          </Stack>
        </Box>
      )}

      {descriptive.length > 0 && (
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, color: tokens.textPrimary }}>
            University Exam & Numerical Practice ({descriptive.length})
          </Typography>
          <Stack spacing={1.5}>
            {descriptive.map((q) => {
              const open = Boolean(revealedMap[q.id]);
              return (
                <Paper key={q.id} variant="outlined" sx={{ p: 2.25, borderRadius: '14px', ...tokens.cardSx }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                    <Chip size="small" label={q.question_type.replace('_', ' ').toUpperCase()} color="primary" variant="outlined" />
                    <Chip size="small" label={`${q.marks} Marks`} />
                  </Stack>
                  <Typography variant="body1" sx={{ fontWeight: 700, mb: 1.25, color: tokens.textPrimary }}>
                    {q.question_text}
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    endIcon={<ChevronDown size={15} />}
                    onClick={() => handleToggleReveal(q)}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                  >
                    {open ? 'Hide Solution' : 'View Model Solution'}
                  </Button>
                  <Collapse in={open}>
                    <Box
                      sx={{
                        mt: 1.5,
                        p: 1.75,
                        borderRadius: '10px',
                        bgcolor: tokens.isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                        whiteSpace: 'pre-line',
                        fontSize: '0.9rem',
                        lineHeight: 1.65,
                        color: tokens.textPrimary,
                      }}
                    >
                      {q.step_by_step_solution || q.model_answer}
                      {q.step_by_step_solution && q.model_answer ? `\n\nFinal Answer: ${q.model_answer}` : ''}
                    </Box>
                  </Collapse>
                </Paper>
              );
            })}
          </Stack>
        </Box>
      )}

      {interviews.length > 0 && (
        <Box id="interview-questions">
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, color: tokens.textPrimary }}>
            Placement Interview Q&A ({interviews.length})
          </Typography>
          <Stack spacing={1.5}>
            {interviews.map((q) => (
              <Paper key={q.id} variant="outlined" sx={{ p: 2.25, borderRadius: '14px', ...tokens.cardSx }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.75 }}>
                  <HelpCircle size={16} color={tokens.accent} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: tokens.textPrimary }}>
                    {q.question_text}
                  </Typography>
                </Stack>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65, whiteSpace: 'pre-line' }}>
                  {q.model_answer || q.step_by_step_solution}
                </Typography>
              </Paper>
            ))}
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
