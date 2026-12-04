import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { AlertTriangle, Award, Bookmark, BookOpen, CheckCircle2, Clock, Code2, Play, Target } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useStudentAuth } from '@/context/StudentAuthContext';

export default function StudentLearningDashboard() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { student } = useStudentAuth();

  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState<any>(null);
  const [topicQuery, setTopicQuery] = useState('');
  const [topicSubject, setTopicSubject] = useState('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningAPI
      .getDashboard()
      .then((res) => {
        if (active && !res?.error) setDash(res);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const metrics = dash?.metrics || {
    subjectsStarted: 0,
    topicsRead: 0,
    topicsPracticed: 0,
    topicsAssessed: 0,
    topicsMastered: 0,
    mcqAttemptsCount: 0,
    mcqAccuracyPct: 0,
    codingSolvedCount: 0,
    totalTimeSpentSec: 0,
    quizzesTaken: 0,
    quizAvgPct: 0,
  };
  const weeklyActivity = dash?.weeklyActivity || [];
  const subjectProgress = dash?.subjectProgress || [];
  const recentlyViewedSubjects = dash?.recentlyViewedSubjects || [];
  const quizAttempts = dash?.quizAttempts || [];
  const lastTopic = dash?.recentTopics?.[0] || null;
  const totalMins = Math.round(Number(metrics.totalTimeSpentSec || 0) / 60);
  const topics = dash?.topics || [];
  const topicSubjects = [...new Set(topics.map((topic: any) => topic.subject_title).filter(Boolean))].sort();
  const filteredTopics = topics.filter((topic: any) => {
    const query = topicQuery.trim().toLocaleLowerCase();
    const matchesQuery = !query || `${topic.topic_title} ${topic.subject_title}`.toLocaleLowerCase().includes(query);
    const matchesSubject = topicSubject === 'all' || topic.subject_title === topicSubject;
    return matchesQuery && matchesSubject;
  });

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title="My Learning Progress Dashboard"
        description="Track real syllabus reading completion, practice accuracy, weak topics, bookmarks, and topic mastery."
        path="/learning/dashboard"
        noIndex
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          { label: 'My Dashboard' },
        ]}
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.35rem' }, fontWeight: 900, color: tokens.textPrimary }}>
            My Learning Dashboard
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
            {student?.fullName || 'Student'} — Live persisted metrics separating Reading, Practice, Assessment &amp; Mastery (&gt;=80%).
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {lastTopic && (
            <Button
              component={Link}
              to={`/learning/topic/${lastTopic.topic_slug}`}
              variant="contained"
              color="success"
              startIcon={<Play size={15} />}
              sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
            >
              Resume: {lastTopic.topic_title}
            </Button>
          )}
          <Button component={Link} to="/learning" variant="outlined" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            Explore Catalog
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 4 }}>
            {[
              { label: 'Subjects Started', val: metrics.subjectsStarted, icon: BookOpen, color: '#3b82f6' },
              { label: 'Topics Read', val: metrics.topicsRead, icon: CheckCircle2, color: '#0ea5e9' },
              { label: 'Topics Mastered', val: metrics.topicsMastered, icon: Award, color: '#22c55e' },
              { label: 'MCQ Accuracy', val: `${metrics.mcqAccuracyPct}%`, icon: Target, color: '#ec4899' },
              { label: 'Quiz Avg Score', val: `${metrics.quizAvgPct || 0}%`, icon: Code2, color: '#8b5cf6' },
              { label: 'Time Spent', val: totalMins >= 60 ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}m` : `${totalMins}m`, icon: Clock, color: '#f59e0b' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Grid item xs={6} sm={4} md={2} key={item.label}>
                  <Card sx={{ ...tokens.cardSx, height: '100%' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Box sx={{ color: item.color, mb: 0.75 }}><Icon size={18} /></Box>
                      <Typography variant="h4" sx={{ fontWeight: 900, color: tokens.textPrimary }}>{item.val}</Typography>
                      <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>{item.label}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          {/* Weekly Learning Activity Chart & Subject-Wise Progress */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ ...tokens.cardSx, p: 2.75, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
                  Weekly Learning Activity (Minutes)
                </Typography>
                <Typography variant="caption" sx={{ color: tokens.textMuted, display: 'block', mb: 2 }}>
                  Active reading &amp; study minutes across the last 7 days
                </Typography>
                <Box sx={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyActivity}>
                      <CartesianGrid strokeDasharray="3 3" stroke={tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} />
                      <XAxis dataKey="dayLabel" stroke={tokens.textMuted} fontSize={12} />
                      <YAxis stroke={tokens.textMuted} fontSize={12} />
                      <RechartsTooltip />
                      <Bar dataKey="minutesSpent" name="Minutes Studied" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ ...tokens.cardSx, p: 2.75, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
                  Subject-Wise Completion Progress
                </Typography>
                {subjectProgress.length === 0 ? (
                  <Alert severity="info" sx={{ borderRadius: '10px' }}>
                    Explore subjects in CSE, CSD, or CSM to see per-subject completion bars here.
                  </Alert>
                ) : (
                  <Stack spacing={1.5}>
                    {subjectProgress.slice(0, 5).map((sp: any) => (
                      <Box key={sp.subjectSlug}>
                        <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.4 }}>
                          <Typography
                            component={Link}
                            to={`/learning/subject/${sp.subjectSlug}`}
                            variant="body2"
                            sx={{ fontWeight: 700, color: tokens.textPrimary, textDecoration: 'none', '&:hover': { color: tokens.accent } }}
                          >
                            {sp.subjectTitle}
                          </Typography>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent }}>
                            {sp.readCount}/{sp.totalTopics} ({sp.progressPct}%)
                          </Typography>
                        </Stack>
                        <LinearProgress variant="determinate" value={sp.progressPct} sx={{ height: 7, borderRadius: 99 }} />
                      </Box>
                    ))}
                  </Stack>
                )}

                {recentlyViewedSubjects.length > 0 && (
                  <Box sx={{ mt: 2.5, pt: 1.5, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'block', mb: 1 }}>
                      RECENTLY VIEWED SUBJECTS
                    </Typography>
                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                      {recentlyViewedSubjects.map((rs: any) => (
                        <Chip key={rs.slug} component={Link} clickable to={`/learning/subject/${rs.slug}`} size="small" label={rs.title} variant="outlined" />
                      ))}
                    </Stack>
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            {/* Weak & Revision Topics */}
            <Grid item xs={12} md={6}>
              <Paper sx={{ ...tokens.cardSx, p: 2.75, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AlertTriangle size={18} color="#f59e0b" /> Suggested Revision &amp; Weak Topics
                </Typography>
                {(dash?.suggestedRevision || []).length === 0 ? (
                  <Alert severity="success" sx={{ borderRadius: '10px' }}>
                    Great job! Complete topic assessments or MCQs to identify targeted revision topics automatically.
                  </Alert>
                ) : (
                  <Stack spacing={1.25}>
                    {dash.suggestedRevision.map((t: any) => (
                      <Paper key={t.topic_slug} variant="outlined" sx={{ p: 1.5, borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{t.topic_title}</Typography>
                          <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                            {t.subject_title} {t.avg_pct !== undefined ? `• Avg Accuracy: ${t.avg_pct}%` : ''}
                          </Typography>
                        </Box>
                        <Button component={Link} to={`/learning/topic/${t.topic_slug}`} size="small" variant="outlined" sx={{ textTransform: 'none', borderRadius: '8px' }}>
                          Revise
                        </Button>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>
            </Grid>

            {/* Bookmarks */}
            <Grid item xs={12} md={6}>
              <Paper sx={{ ...tokens.cardSx, p: 2.75, height: '100%' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Bookmark size={18} color={tokens.accent} /> Bookmarked Topics ({(dash?.bookmarks || []).length})
                </Typography>
                {(dash?.bookmarks || []).length === 0 ? (
                  <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                    Use the Bookmark button on any topic learning page to build a quick revision list here.
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {dash.bookmarks.map((b: any) => (
                      <Paper key={b.topic_slug} component={Link} to={`/learning/topic/${b.topic_slug}`} variant="outlined" sx={{ p: 1.5, borderRadius: '10px', textDecoration: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.textPrimary }}>{b.topic_title}</Typography>
                          <Typography variant="caption" sx={{ color: tokens.textMuted }}>{b.subject_title}</Typography>
                        </Box>
                        <Chip size="small" label="Open" variant="outlined" />
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>
            </Grid>
          </Grid>

          {/* Topic-by-topic progress */}
          <Paper sx={{ ...tokens.cardSx, p: { xs: 2, md: 3 }, mb: 4 }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              justifyContent="space-between"
              alignItems={{ md: 'center' }}
              spacing={1.5}
              sx={{ mb: 2 }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Topic Progress
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                  Reading, practice, assessment scores, and activity for each topic you have started.
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                {filteredTopics.length} of {topics.length} topics
              </Typography>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
              <TextField
                size="small"
                label="Search topics"
                value={topicQuery}
                onChange={(event) => setTopicQuery(event.target.value)}
                sx={{ flex: 1 }}
              />
              <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 240 } }}>
                <InputLabel id="topic-subject-filter-label">Subject</InputLabel>
                <Select
                  labelId="topic-subject-filter-label"
                  value={topicSubject}
                  label="Subject"
                  onChange={(event) => setTopicSubject(event.target.value)}
                >
                  <MenuItem value="all">All subjects</MenuItem>
                  {topicSubjects.map((subject: string) => (
                    <MenuItem key={subject} value={subject}>{subject}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>

            {topics.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: '10px' }}>
                Start reading or practicing a topic to see your detailed progress here.
              </Alert>
            ) : filteredTopics.length === 0 ? (
              <Typography variant="body2" sx={{ color: tokens.textSecondary, py: 2 }}>
                No topics match those filters.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small" sx={{ minWidth: 920 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Topic</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Difficulty</TableCell>
                      <TableCell sx={{ fontWeight: 800, minWidth: 150 }}>Reading</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Practice</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Best assessment</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Mastery</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Last activity</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredTopics.map((topic: any) => {
                      const readPct = Math.max(0, Math.min(100, Number(topic.read_scroll_pct) || 0));
                      const assessmentPct = topic.assessment_best_pct == null
                        ? null
                        : Math.round(Number(topic.assessment_best_pct));
                      const lastActivity = topic.last_attempt_at || topic.last_studied_at;
                      return (
                        <TableRow key={topic.topic_id} hover>
                          <TableCell>
                            <Typography
                              component={Link}
                              to={`/learning/topic/${topic.topic_slug}`}
                              variant="subtitle2"
                              sx={{ display: 'block', fontWeight: 800, color: tokens.textPrimary, textDecoration: 'none' }}
                            >
                              {topic.topic_title}
                            </Typography>
                            <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                              {topic.subject_title}
                            </Typography>
                          </TableCell>
                          <TableCell>{topic.difficulty || '—'}</TableCell>
                          <TableCell>
                            <Stack spacing={0.5}>
                              <Typography variant="caption" sx={{ color: tokens.textSecondary }}>
                                {topic.is_read ? 'Completed' : `${readPct}% viewed`}
                              </Typography>
                              <LinearProgress
                                variant="determinate"
                                value={topic.is_read ? 100 : readPct}
                                sx={{ height: 6, borderRadius: 4, minWidth: 100 }}
                              />
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {Number(topic.attempt_count) || 0} attempts
                            </Typography>
                            <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                              Avg. {Math.round(Number(topic.avg_accuracy_pct) || 0)}%
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {assessmentPct === null ? 'Not assessed' : `${assessmentPct}%`}
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={topic.is_mastered ? 'Mastered' : topic.is_assessed ? 'In progress' : 'Started'}
                              color={topic.is_mastered ? 'success' : 'default'}
                              variant={topic.is_mastered ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell>
                            {lastActivity ? new Date(lastActivity).toLocaleDateString() : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>

          {/* Subject Quiz Attempts & Practice History */}
          {quizAttempts.length > 0 && (
            <Paper sx={{ ...tokens.cardSx, p: 3, mb: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                Subject Quiz History ({quizAttempts.length})
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Subject</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Score</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Percentage</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {quizAttempts.map((qa: any) => (
                      <TableRow key={qa.id} hover>
                        <TableCell>
                          <Link to={`/learning/subject/${qa.subjectSlug}`}>{qa.subjectTitle}</Link>
                        </TableCell>
                        <TableCell>{qa.correctCount} / {qa.totalQuestions}</TableCell>
                        <TableCell><Chip size="small" label={`${qa.scorePct}%`} color={Number(qa.scorePct) >= 80 ? 'success' : 'default'} variant="outlined" /></TableCell>
                        <TableCell>{new Date(qa.createdAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* Practice & Assessment History */}
          <Paper sx={{ ...tokens.cardSx, p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              Recent Practice &amp; Assessment History
            </Typography>
            {(dash?.recentAttempts || []).length === 0 ? (
              <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                No practice or coding attempts recorded yet. Try an MCQ check or Coding problem to see live history here.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Subject</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Topic</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Mode</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Score</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>When</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dash.recentAttempts.map((a: any) => (
                      <TableRow key={a.id} hover>
                        <TableCell>{a.subject_title}</TableCell>
                        <TableCell>
                          <Link to={`/learning/topic/${a.topic_slug}`}>{a.topic_title}</Link>
                        </TableCell>
                        <TableCell><Chip size="small" label={a.attempt_mode} variant="outlined" /></TableCell>
                        <TableCell>{a.score} / {a.max_score}</TableCell>
                        <TableCell>{new Date(a.attempted_at).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </>
      )}
    </PublicPageLayout>
  );
}
