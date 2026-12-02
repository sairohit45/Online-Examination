import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  FlaskConical,
  HelpCircle,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import SubjectCard from '@/components/learning/SubjectCard';
import { LearningSubjectSummary, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useStudentAuth } from '@/context/StudentAuthContext';

const CATEGORY_TABS = [
  'All',
  'Programming',
  'Computer Science',
  'Mathematics & Engineering',
  'AI & Data Science',
  'Electronics & Engineering',
  'Laboratory Learning',
  'Humanities & Management',
  'Project & Seminar',
];

export default function LearningHubPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const navigate = useNavigate();
  const { isAuthenticated, student } = useStudentAuth();

  const [loading, setLoading] = useState(true);
  const [hubData, setHubData] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categorySubjects, setCategorySubjects] = useState<LearningSubjectSummary[]>([]);
  const [loadingCat, setLoadingCat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningAPI
      .getHub()
      .then((res) => {
        if (active && !res?.error) setHubData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    setLoadingCat(true);
    learningAPI
      .getSubjects({
        category: selectedCategory === 'All' ? undefined : selectedCategory,
        limit: 12,
        page: 1,
      })
      .then((res) => {
        if (active && !res?.error) setCategorySubjects(res.items || []);
      })
      .finally(() => {
        if (active) setLoadingCat(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, isAuthenticated]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/learning/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const totals = hubData?.totals || { totalSubjects: 143, totalUnits: 555, totalTopics: 0, totalLabs: 27, totalQuestions: 0, totalCodingProblems: 0 };
  const studentSec = hubData?.studentSections || {};

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title="GNITS Learning & Practice Hub"
        description="Structured unit-by-unit engineering tutorials, worked examples, diagrams, laboratory guides, MCQs, interview preparation, and interactive coding practice."
        path="/learning"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Learning & Practice Hub' }]} />

      {/* 1. Hero & Search Bar */}
      <Paper
        sx={{
          ...tokens.cardSx,
          p: { xs: 3, md: 4.5 },
          mb: 4,
          background: tokens.isDark
            ? 'linear-gradient(135deg, rgba(15,23,42,0.96) 0%, rgba(17,24,39,0.92) 100%)'
            : 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
          border: `1px solid ${tokens.isDark ? 'rgba(42,255,255,0.2)' : 'rgba(37,99,235,0.16)'}`,
        }}
      >
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} lg={8}>
            <Chip
              icon={<Sparkles size={14} />}
              label={`${totals.totalSubjects} Engineering Subjects • ${totals.totalLabs} Laboratories`}
              size="small"
              sx={{
                mb: 1.5,
                fontWeight: 800,
                bgcolor: tokens.isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                color: tokens.accent,
                '& .MuiChip-icon': { color: 'inherit' },
              }}
            />
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '1.85rem', md: '2.65rem' },
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: tokens.textPrimary,
                mb: 1.25,
              }}
            >
              GNITS Learning &amp; Practice Hub
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 2.5, maxWidth: 780 }}>
              Select any subject to learn every unit and topic with crystal-clear explanations, visual diagrams,
              worked numerical &amp; code examples, laboratory guides, MCQs, interview prep, and real sandbox coding challenges.
            </Typography>

            <Box component="form" onSubmit={handleSearchSubmit}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                <TextField
                  fullWidth
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subjects, units, topics, code examples, MCQs, or labs..."
                  aria-label="Search Learning Hub"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={18} color={tokens.textMuted} />
                      </InputAdornment>
                    ),
                    sx: {
                      borderRadius: '14px',
                      bgcolor: tokens.isDark ? 'rgba(11,18,32,0.85)' : '#ffffff',
                    },
                  }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  sx={{ borderRadius: '14px', px: 3.5, textTransform: 'none', fontWeight: 800, whiteSpace: 'nowrap' }}
                >
                  Search Hub
                </Button>
              </Stack>
            </Box>
          </Grid>

          {/* My Learning Progress / Guest CTA Card */}
          <Grid item xs={12} lg={4}>
            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: '18px',
                bgcolor: tokens.isDark ? 'rgba(11,18,32,0.7)' : 'rgba(255,255,255,0.9)',
                borderColor: tokens.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                <TrendingUp size={18} color={tokens.accent} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                  My Learning Progress
                </Typography>
              </Stack>

              {isAuthenticated && studentSec?.summary ? (
                <>
                  <Typography variant="caption" sx={{ color: tokens.textMuted, display: 'block', mb: 1.5 }}>
                    Signed in as {student?.fullName || student?.full_name || student?.rollNumber}
                  </Typography>
                  <Grid container spacing={1.25} sx={{ mb: 2 }}>
                    {[
                      { label: 'Read', val: studentSec.summary.topicsRead },
                      { label: 'Practiced', val: studentSec.summary.topicsPracticed },
                      { label: 'Mastered', val: studentSec.summary.topicsMastered },
                      { label: 'MCQ Acc', val: `${studentSec.summary.mcqAccuracyPct}%` },
                    ].map((s) => (
                      <Grid item xs={6} key={s.label}>
                        <Box sx={{ p: 1.25, borderRadius: '10px', bgcolor: tokens.surfaceSubtle }}>
                          <Typography variant="h6" sx={{ fontWeight: 900, color: tokens.accent, lineHeight: 1.1 }}>
                            {s.val}
                          </Typography>
                          <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                            {s.label}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                  <Button
                    component={Link}
                    to="/learning/dashboard"
                    fullWidth
                    variant="contained"
                    endIcon={<ArrowRight size={15} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                  >
                    Open Full Dashboard
                  </Button>
                </>
              ) : (
                <>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2, lineHeight: 1.6 }}>
                    Browse all tutorials openly or sign in as a student to save bookmarks, topic mastery, MCQ scores, and sandbox runs.
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Button
                      component={Link}
                      to="/student/login"
                      variant="contained"
                      size="small"
                      sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, flex: 1 }}
                    >
                      Student Login
                    </Button>
                    <Button
                      component={Link}
                      to="/learning/subjects"
                      variant="outlined"
                      size="small"
                      sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, flex: 1 }}
                    >
                      All {totals.totalSubjects} Subjects
                    </Button>
                  </Stack>
                </>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Paper>

      {/* Quick Practice Hub Cards: Labs, Coding Practice, MCQ Practice, Interview Prep */}
      <Grid container spacing={2} sx={{ mb: 5 }}>
        {[
          {
            title: 'Laboratory Learning',
            desc: `${totals.totalLabs} official labs with objectives, procedure steps, code, outputs & viva`,
            to: '/learning/labs',
            icon: FlaskConical,
            color: '#22c55e',
          },
          {
            title: 'Coding Practice',
            desc: 'Topic-linked C, C++, Java, Python & ML challenges via Judge0 & Python ML Sandbox',
            to: '/learning/coding',
            icon: Code2,
            color: '#3b82f6',
          },
          {
            title: 'MCQ & Exam Practice',
            desc: 'Server-graded MCQs, 2-Mark short, 5/10-Mark long answers & worked numericals',
            to: '/learning/practice',
            icon: HelpCircle,
            color: '#f59e0b',
          },
          {
            title: 'Interview Preparation',
            desc: 'Placement Q&A banks, complexity drills, CS core trivia & system concepts',
            to: '/interview-preparation',
            icon: Briefcase,
            color: '#a855f7',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Grid item xs={12} sm={6} lg={3} key={item.title}>
              <Card
                component={Link}
                to={item.to}
                sx={{
                  ...tokens.cardSx,
                  textDecoration: 'none',
                  height: '100%',
                  display: 'block',
                  '&:hover': { transform: 'translateY(-2px)', borderColor: item.color },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: `${item.color}18`,
                      color: item.color,
                      mb: 1.5,
                    }}
                  >
                    <Icon size={20} />
                  </Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary, mb: 0.5 }}>
                    {item.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.55 }}>
                    {item.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Continue Learning, Recently Studied & Recommended Learning */}
          {(studentSec.continueLearning || (studentSec.recommendedTopics || []).length > 0) && (
            <Paper sx={{ ...tokens.cardSx, p: 3, mb: 5 }}>
              <Grid container spacing={3}>
                {studentSec.continueLearning && (
                  <Grid item xs={12} md={4}>
                    <Typography variant="overline" sx={{ color: tokens.accent, fontWeight: 800, letterSpacing: 1 }}>
                      CONTINUE LEARNING
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 2, mt: 1, borderRadius: '14px', borderColor: tokens.accentBorder }}>
                      <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                        {studentSec.continueLearning.subject_title}
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 800, my: 0.5, color: tokens.textPrimary }}>
                        {studentSec.continueLearning.topic_title}
                      </Typography>
                      <Button
                        component={Link}
                        to={`/learning/topic/${studentSec.continueLearning.topic_slug}`}
                        size="small"
                        variant="contained"
                        endIcon={<ArrowRight size={14} />}
                        sx={{ mt: 1, textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                      >
                        Resume Topic
                      </Button>
                    </Paper>

                    {(studentSec.recentTopics || []).length > 1 && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
                          <Clock size={13} /> RECENTLY STUDIED
                        </Typography>
                        <Stack spacing={0.5}>
                          {studentSec.recentTopics.slice(1, 5).map((rt: any) => (
                            <Typography
                              key={rt.topic_slug}
                              component={Link}
                              to={`/learning/topic/${rt.topic_slug}`}
                              variant="caption"
                              sx={{ color: tokens.textSecondary, textDecoration: 'none', '&:hover': { color: tokens.accent } }}
                            >
                              • {rt.topic_title} ({rt.subject_title})
                            </Typography>
                          ))}
                        </Stack>
                      </Box>
                    )}
                  </Grid>
                )}

                <Grid item xs={12} md={studentSec.continueLearning ? 8 : 12}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Typography variant="overline" sx={{ color: tokens.accent, fontWeight: 800, letterSpacing: 1 }}>
                      RECOMMENDED TOPICS TO STUDY NEXT
                    </Typography>
                    <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 600 }}>
                      Complete interactive notes, examples &amp; checks
                    </Typography>
                  </Stack>
                  <Grid container spacing={1.5}>
                    {(studentSec.recommendedTopics || []).slice(0, 6).map((rec: any) => (
                      <Grid item xs={12} sm={6} key={rec.topic_slug}>
                        <Paper
                          component={Link}
                          to={`/learning/topic/${rec.topic_slug}`}
                          variant="outlined"
                          sx={{
                            p: 1.75,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1.5,
                            textDecoration: 'none',
                            borderRadius: '12px',
                            '&:hover': { borderColor: tokens.accent },
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="caption" noWrap sx={{ color: tokens.accent, fontWeight: 700, display: 'block' }}>
                              {rec.subject_title}
                            </Typography>
                            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                              {rec.topic_title}
                            </Typography>
                          </Box>
                          <Chip size="small" label={rec.difficulty} variant="outlined" />
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
              </Grid>
            </Paper>
          )}

          {/* Popular Subjects Showcase */}
          <Box sx={{ mb: 5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Award size={20} color={tokens.accent} />
                <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900, color: tokens.textPrimary }}>
                  Popular Engineering Subjects
                </Typography>
              </Stack>
              <Button
                component={Link}
                to="/learning/subjects"
                endIcon={<ArrowRight size={15} />}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                Explore All {totals.totalSubjects} Subjects
              </Button>
            </Stack>

            <Grid container spacing={2.25}>
              {(hubData?.popularSubjects || []).slice(0, 8).map((subj: LearningSubjectSummary) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={subj.slug}>
                  <SubjectCard subject={subj} />
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Dynamic Category Shelves over ALL 143 DB Subjects */}
          <Box sx={{ mb: 5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1.5 }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Compass size={20} color={tokens.accent} />
                <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900, color: tokens.textPrimary }}>
                  Browse All Subjects by Category
                </Typography>
              </Stack>
              <Button
                component={Link}
                to={`/learning/subjects${selectedCategory !== 'All' ? `?category=${encodeURIComponent(selectedCategory)}` : ''}`}
                variant="outlined"
                size="small"
                endIcon={<ArrowRight size={14} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                View Complete {selectedCategory === 'All' ? '' : selectedCategory} List
              </Button>
            </Stack>

            <Tabs
              value={selectedCategory}
              onChange={(_, v) => setSelectedCategory(v)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ mb: 2.5, borderBottom: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}
            >
              {CATEGORY_TABS.map((cat) => {
                const countObj = (hubData?.categories || []).find((c: any) => c.category === cat);
                const label = cat === 'All' ? `All (${totals.totalSubjects})` : `${cat} (${countObj?.count || 0})`;
                return <Tab key={cat} value={cat} label={label} sx={{ textTransform: 'none', fontWeight: 700 }} />;
              })}
            </Tabs>

            {loadingCat ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <Grid container spacing={2.25}>
                {categorySubjects.map((subj) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={subj.slug}>
                    <SubjectCard subject={subj} />
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>

          {/* Featured Laboratories Strip */}
          <Box sx={{ mb: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <FlaskConical size={20} color="#22c55e" />
                <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900, color: tokens.textPrimary }}>
                  Laboratory Learning Studio
                </Typography>
              </Stack>
              <Button component={Link} to="/learning/labs" endIcon={<ArrowRight size={15} />} sx={{ textTransform: 'none', fontWeight: 700 }}>
                All {totals.totalLabs} Labs
              </Button>
            </Stack>

            <Grid container spacing={2}>
              {(hubData?.featuredLabs || []).slice(0, 4).map((lab: any) => (
                <Grid item xs={12} sm={6} md={3} key={lab.slug}>
                  <Card
                    component={Link}
                    to={`/learning/labs/${lab.slug}`}
                    sx={{
                      ...tokens.cardSx,
                      textDecoration: 'none',
                      height: '100%',
                      display: 'block',
                      '&:hover': { borderColor: '#22c55e' },
                    }}
                  >
                    <CardContent sx={{ p: 2.25 }}>
                      <Chip size="small" label={`${lab.experiment_count || 0} Experiments`} color="success" variant="outlined" sx={{ mb: 1, fontWeight: 700 }} />
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary, mb: 0.75 }}>
                        {lab.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: tokens.textSecondary, display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 700 }}>
                        <CheckCircle2 size={13} color="#22c55e" /> Official Experiments &amp; Viva
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        </>
      )}
    </PublicPageLayout>
  );
}
