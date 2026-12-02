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
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { AlertTriangle, Award, Bookmark, BookOpen, CheckCircle2, Clock, Code2, Target } from 'lucide-react';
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
  };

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
        <Button component={Link} to="/learning" variant="contained" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
          Continue Studying
        </Button>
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
              { label: 'Topics Practiced', val: metrics.topicsPracticed, icon: Target, color: '#f59e0b' },
              { label: 'Topics Assessed', val: metrics.topicsAssessed, icon: Clock, color: '#8b5cf6' },
              { label: 'Topics Mastered', val: metrics.topicsMastered, icon: Award, color: '#22c55e' },
              { label: 'MCQ Accuracy', val: `${metrics.mcqAccuracyPct}%`, icon: Code2, color: '#ec4899' },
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
