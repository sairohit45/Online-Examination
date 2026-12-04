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
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Code2,
  Download,
  FileText,
  FlaskConical,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import {
  LearningMaterialItem,
  LearningPracticeQuestion,
  LearningSubjectSummary,
  LEARNING_API_BASE,
  learningAPI,
} from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { useToast } from '@/hooks/use-toast';

type PracticeTab = 'questions' | 'quiz' | 'interview' | 'coding_labs' | 'papers' | 'assignments';

export default function TopicPracticePage() {
  const { topicSlug } = useParams<{ topicSlug: string }>();
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') || '';
  const initialTab = (searchParams.get('tab') as PracticeTab) || 'questions';

  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { refreshDbProgress } = useLearningProgress();
  const { isAuthenticated } = useStudentAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<PracticeTab>(
    ['questions', 'quiz', 'interview', 'coding_labs', 'papers', 'assignments'].includes(initialTab)
      ? initialTab
      : 'questions'
  );
  const [subjectSlug, setSubjectSlug] = useState(initialSubject);
  const [subjectsList, setSubjectsList] = useState<LearningSubjectSummary[]>([]);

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

  // Subject-Wise Quiz State
  const [quizSubject, setQuizSubject] = useState(initialSubject || 'operating-systems');
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<any>(null);

  // Previous Papers & Assignments State
  const [papers, setPapers] = useState<LearningMaterialItem[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [assignTexts, setAssignTexts] = useState<Record<number, string>>({});
  const [submittingAssignId, setSubmittingAssignId] = useState<number | null>(null);

  useEffect(() => {
    learningAPI.getSubjects({ limit: 200 }).then((r) => {
      if (!r?.error) setSubjectsList(r.items || []);
    });
  }, []);

  useEffect(() => {
    if (activeTab !== 'questions' && activeTab !== 'interview') return;
    let active = true;
    setLoading(true);
    setAssessmentSummary(null);
    learningAPI
      .getPracticeQuestions({
        topic: topicSlug || undefined,
        subject: subjectSlug || undefined,
        type: activeTab === 'interview' ? 'interview' : qType || undefined,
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
  }, [topicSlug, subjectSlug, qType, difficulty, activeTab]);

  useEffect(() => {
    if (activeTab === 'papers') {
      learningAPI.getMaterials({ type: 'previous_paper', subject: subjectSlug || undefined, limit: 50 }).then((res) => {
        if (!res?.error) setPapers(res.materials || []);
      });
    } else if (activeTab === 'assignments') {
      learningAPI.getAssignments({ subject: subjectSlug || undefined, topic: topicSlug || undefined, difficulty: difficulty || undefined }).then((res) => {
        if (!res?.error) setAssignments(res.assignments || []);
      });
    }
  }, [activeTab, subjectSlug, topicSlug, difficulty, isAuthenticated]);

  const handleLoadSubjectQuiz = async () => {
    if (!quizSubject) return;
    setQuizLoading(true);
    setQuizResult(null);
    setQuizAnswers({});
    try {
      const res = await learningAPI.getSubjectQuiz(quizSubject, { limit: 15, difficulty: difficulty || undefined });
      if (!res?.error) setQuizQuestions(res.questions || []);
    } finally {
      setQuizLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'quiz' && quizSubject) {
      handleLoadSubjectQuiz();
    }
  }, [activeTab, quizSubject]);

  const handleSubmitSubjectQuiz = async () => {
    const responses = quizQuestions
      .filter((q) => quizAnswers[q.id] !== undefined)
      .map((q) => ({ questionId: q.id, selectedOptionIndex: quizAnswers[q.id] }));
    if (responses.length === 0) return;
    const res = await learningAPI.submitSubjectQuiz({ subjectSlug: quizSubject, responses });
    if (!res?.error) {
      setQuizResult(res);
      refreshDbProgress();
    }
  };

  const handleSubmitAssignment = async (assignmentId: number) => {
    if (!isAuthenticated) {
      toast({ title: 'Sign in required', description: 'Please log in as a student to submit assignments.' });
      return;
    }
    const text = (assignTexts[assignmentId] || '').trim();
    if (!text) return;
    setSubmittingAssignId(assignmentId);
    try {
      const res = await learningAPI.submitAssignment(assignmentId, { submissionText: text });
      if (!res?.error) {
        toast({ title: 'Assignment Submitted', description: 'Your solution has been recorded.' });
        const refreshed = await learningAPI.getAssignments({ subject: subjectSlug || undefined });
        if (!refreshed?.error) setAssignments(refreshed.assignments || []);
      } else {
        toast({ title: 'Error', description: res.message, variant: 'destructive' });
      }
    } finally {
      setSubmittingAssignId(null);
    }
  };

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
        title="GNITS Practice Portal & Quizzes"
        description="Practice topic-wise MCQs, subject-wise quizzes, coding problems, interview prep, lab exercises, previous question papers, and assignments."
        path="/learning/practice"
        noIndex
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Portal', to: '/learning' },
          ...(topicSlug ? [{ label: 'Topic Notes', to: `/learning/topic/${topicSlug}` }] : []),
          { label: 'Practice Portal' },
        ]}
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 2.5 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.65rem', md: '2.2rem' }, fontWeight: 900, color: tokens.textPrimary }}>
            GNITS CS Practice Portal
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
            Topic MCQs, Subject Quizzes, Programming &amp; Coding, Interview Prep, Lab Manuals, Previous Papers &amp; Assignments.
          </Typography>
        </Box>
        {topicSlug && (
          <Button component={Link} to={`/learning/topic/${topicSlug}`} variant="outlined" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            Back to Topic Notes
          </Button>
        )}
      </Stack>

      {/* Category Tabs */}
      <Tabs
        value={activeTab}
        onChange={(_, v) => setActiveTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 3, borderBottom: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}
      >
        <Tab value="questions" label="Topic MCQs & Exam Qs" sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="quiz" label="Subject-Wise Quizzes" sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="interview" label="Interview Preparation" sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="coding_labs" label="Coding & Lab Exercises" sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="papers" label="Previous Question Papers" sx={{ textTransform: 'none', fontWeight: 700 }} />
        <Tab value="assignments" label="Assignments" sx={{ textTransform: 'none', fontWeight: 700 }} />
      </Tabs>

      {/* Shared Subject & Difficulty Filter Bar */}
      {activeTab !== 'coding_labs' && (
        <Paper sx={{ ...tokens.cardSx, p: 2.5, mb: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} justifyContent="space-between" flexWrap="wrap" useFlexGap>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              {!topicSlug && activeTab !== 'quiz' && (
                <FormControl size="small" sx={{ minWidth: 220 }}>
                  <InputLabel>Subject</InputLabel>
                  <Select value={subjectSlug} label="Subject" onChange={(e) => setSubjectSlug(e.target.value)}>
                    <MenuItem value="">All Subjects</MenuItem>
                    {subjectsList.map((s) => (
                      <MenuItem key={s.slug} value={s.slug}>{s.title}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

              {activeTab === 'questions' && (
                <FormControl size="small" sx={{ minWidth: 165 }}>
                  <InputLabel>Question Type</InputLabel>
                  <Select value={qType} label="Question Type" onChange={(e) => { setQType(e.target.value); setRetryIncorrectOnly(false); }}>
                    <MenuItem value="">All Question Types</MenuItem>
                    <MenuItem value="mcq">MCQs</MenuItem>
                    <MenuItem value="short_answer">Short Answer (2M)</MenuItem>
                    <MenuItem value="long_answer">Long Answer (5M-10M)</MenuItem>
                    <MenuItem value="numerical">Numerical Problems</MenuItem>
                  </Select>
                </FormControl>
              )}

              {activeTab !== 'papers' && (
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel>Difficulty</InputLabel>
                  <Select value={difficulty} label="Difficulty" onChange={(e) => setDifficulty(e.target.value)}>
                    <MenuItem value="">All Levels</MenuItem>
                    <MenuItem value="Beginner">Beginner</MenuItem>
                    <MenuItem value="Easy">Easy</MenuItem>
                    <MenuItem value="Medium">Medium</MenuItem>
                    <MenuItem value="Hard">Hard</MenuItem>
                    <MenuItem value="Advanced">Advanced</MenuItem>
                  </Select>
                </FormControl>
              )}
            </Stack>

            {activeTab === 'questions' && (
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
            )}
          </Stack>
        </Paper>
      )}

      {/* TAB: Subject-Wise Quiz */}
      {activeTab === 'quiz' && (
        <Box>
          <Paper sx={{ ...tokens.cardSx, p: 2.5, mb: 3 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <FormControl size="small" sx={{ minWidth: 260, flex: 1 }}>
                <InputLabel>Select Subject for Quiz</InputLabel>
                <Select value={quizSubject} label="Select Subject for Quiz" onChange={(e) => setQuizSubject(e.target.value)}>
                  {subjectsList.map((s) => (
                    <MenuItem key={s.slug} value={s.slug}>{s.title}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button variant="contained" startIcon={<Play size={15} />} onClick={handleLoadSubjectQuiz} sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
                Generate Fresh Quiz
              </Button>
            </Stack>
          </Paper>

          {quizResult && (
            <Alert severity={quizResult.scorePct >= 80 ? 'success' : 'info'} sx={{ mb: 3, borderRadius: '12px' }}>
              <strong>{quizResult.subjectTitle} Quiz Score:</strong> {quizResult.correct} / {quizResult.total} ({quizResult.scorePct}%).
            </Alert>
          )}

          {quizLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
          ) : quizQuestions.length === 0 ? (
            <Paper sx={{ ...tokens.cardSx, p: 4, textAlign: 'center' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>No published MCQs found for this subject yet.</Typography>
            </Paper>
          ) : (
            <Stack spacing={2}>
              {quizQuestions.map((q, idx) => {
                const res = quizResult?.breakdown?.find((b: any) => b.questionId === q.id);
                return (
                  <Paper key={q.id} sx={{ ...tokens.cardSx, p: 2.5 }}>
                    <Typography variant="caption" sx={{ color: tokens.accent, fontWeight: 800 }}>
                      Q{idx + 1} • {q.topicTitle} • {q.difficulty}
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 700, my: 1 }}>{q.questionText}</Typography>
                    <Stack spacing={0.75}>
                      {(q.options || []).map((opt: any) => {
                        const picked = quizAnswers[q.id] === opt.optionIndex;
                        const isRight = res && res.correctOptionIndex === opt.optionIndex;
                        const isWrong = res && picked && !res.isCorrect;
                        return (
                          <Box
                            key={opt.optionIndex}
                            onClick={() => !quizResult && setQuizAnswers((p) => ({ ...p, [q.id]: opt.optionIndex }))}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              p: 1,
                              borderRadius: '10px',
                              cursor: quizResult ? 'default' : 'pointer',
                              border: `1px solid ${isRight ? '#22c55e' : isWrong ? '#ef4444' : picked ? tokens.accent : 'rgba(148,163,184,0.25)'}`,
                            }}
                          >
                            <Radio checked={picked} size="small" disabled={Boolean(quizResult)} />
                            <Typography variant="body2">{opt.optionText}</Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                    {res?.explanation && (
                      <Typography variant="caption" sx={{ display: 'block', mt: 1, color: tokens.textSecondary }}>
                        Explanation: {res.explanation}
                      </Typography>
                    )}
                  </Paper>
                );
              })}

              {!quizResult && (
                <Button variant="contained" size="large" onClick={handleSubmitSubjectQuiz} sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 800 }}>
                  Submit Subject Quiz
                </Button>
              )}
            </Stack>
          )}
        </Box>
      )}

      {/* TAB: Coding & Lab Exercises */}
      {activeTab === 'coding_labs' && (
        <Grid container spacing={2.5}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%' }}>
              <Code2 size={28} color="#3b82f6" />
              <Typography variant="h6" sx={{ fontWeight: 900, mt: 1.5, mb: 0.75 }}>
                Programming &amp; Coding Exercises
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2.5, lineHeight: 1.65 }}>
                Write and test C, C++, Java, Python, and ML Sandbox programs with sample/hidden test cases and full submission history.
              </Typography>
              <Button component={Link} to={subjectSlug ? `/learning/coding?subject=${encodeURIComponent(subjectSlug)}` : '/learning/coding'} variant="contained" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
                Open Coding Workbench
              </Button>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%' }}>
              <FlaskConical size={28} color="#22c55e" />
              <Typography variant="h6" sx={{ fontWeight: 900, mt: 1.5, mb: 0.75 }}>
                Laboratory Exercises &amp; Viva
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2.5, lineHeight: 1.65 }}>
                Access official GNITS laboratory experiments, procedures, reference implementations, expected outputs, and viva Q&amp;As.
              </Typography>
              <Button component={Link} to="/learning/labs" variant="contained" color="success" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
                Open Laboratory Studio
              </Button>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* TAB: Previous Question Papers */}
      {activeTab === 'papers' && (
        <Box>
          {papers.length === 0 ? (
            <Paper sx={{ ...tokens.cardSx, p: 4, textAlign: 'center' }}>
              <FileText size={32} color={tokens.accent} />
              <Typography variant="h6" sx={{ fontWeight: 800, mt: 1 }}>No previous question papers uploaded yet</Typography>
              <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
                Faculty and Admins can upload previous university question papers from the Learning CMS.
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={1.5}>
              {papers.map((p) => {
                const href = p.externalUrl || `${LEARNING_API_BASE.replace(/\/api\/learning$/, '')}${p.downloadUrl}`;
                return (
                  <Paper key={p.id} sx={{ ...tokens.cardSx, p: 2.25, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                    <Box>
                      <Stack direction="row" spacing={1} sx={{ mb: 0.5 }}>
                        <Chip size="small" label={p.subjectTitle || 'Subject'} color="primary" variant="outlined" />
                        {p.examYear && <Chip size="small" label={p.examYear} />}
                      </Stack>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{p.title}</Typography>
                      {p.description && <Typography variant="body2" sx={{ color: tokens.textSecondary }}>{p.description}</Typography>}
                    </Box>
                    <Button component="a" href={href} target="_blank" rel="noreferrer" variant="contained" size="small" startIcon={<Download size={14} />} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                      Download Paper
                    </Button>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </Box>
      )}

      {/* TAB: Assignments */}
      {activeTab === 'assignments' && (
        <Box>
          {assignments.length === 0 ? (
            <Paper sx={{ ...tokens.cardSx, p: 4, textAlign: 'center' }}>
              <ClipboardList size={32} color={tokens.accent} />
              <Typography variant="h6" sx={{ fontWeight: 800, mt: 1 }}>No assignments published for this filter yet</Typography>
            </Paper>
          ) : (
            <Stack spacing={2}>
              {assignments.map((a) => (
                <Paper key={a.id} sx={{ ...tokens.cardSx, p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1 }}>
                    <Stack direction="row" spacing={1}>
                      <Chip size="small" label={a.subjectTitle} color="primary" variant="outlined" />
                      <Chip size="small" label={a.difficulty} />
                      <Chip size="small" label={`${a.maxMarks} Marks`} variant="outlined" />
                    </Stack>
                    {a.mySubmission && (
                      <Chip size="small" color="success" label={`Submitted (${a.mySubmission.status})`} />
                    )}
                  </Stack>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.75 }}>{a.title}</Typography>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2, whiteSpace: 'pre-line' }}>
                    {a.description}
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                    <TextField
                      fullWidth
                      size="small"
                      multiline
                      rows={2}
                      placeholder="Write your assignment answer or paste GitHub / Drive solution link..."
                      value={assignTexts[a.id] ?? a.mySubmission?.submission_text ?? ''}
                      onChange={(e) => setAssignTexts((prev) => ({ ...prev, [a.id]: e.target.value }))}
                    />
                    <Button
                      variant="contained"
                      disabled={submittingAssignId === a.id}
                      startIcon={<Send size={14} />}
                      onClick={() => handleSubmitAssignment(a.id)}
                      sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, alignSelf: 'flex-start', whiteSpace: 'nowrap' }}
                    >
                      Submit
                    </Button>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>
      )}

      {/* TAB: Topic MCQs / Exam Qs / Interview Prep */}
      {(activeTab === 'questions' || activeTab === 'interview') && (
        <>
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
              <Briefcase size={32} color={tokens.accent} />
              <Typography variant="h6" sx={{ fontWeight: 800, mt: 1 }}>
                No practice questions match this filter yet
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
                Try clearing the Subject or Difficulty filter, or launch a Subject-Wise Quiz.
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
        </>
      )}
    </PublicPageLayout>
  );
}
