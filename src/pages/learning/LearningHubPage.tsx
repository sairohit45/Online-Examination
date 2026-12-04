import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  InputAdornment,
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
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Download,
  FileText,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import SubjectCard from '@/components/learning/SubjectCard';
import {
  LearningMaterialItem,
  LearningSubjectSummary,
  LEARNING_API_BASE,
  learningAPI,
} from '@/lib/learning-api';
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

function formatStudyTime(sec?: number) {
  const s = Number(sec || 0);
  if (s < 60) return `${s}s`;
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function LearningHubPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const navigate = useNavigate();
  const { isAuthenticated, student } = useStudentAuth();

  const [loading, setLoading] = useState(true);
  const [hubData, setHubData] = useState<any>(null);

  // Department -> Year -> Semester Curriculum Navigator
  const [meta, setMeta] = useState<{ departments: any[]; academicYears: any[]; semesters: any[] }>({
    departments: [],
    academicYears: [],
    semesters: [],
  });
  const [selectedDept, setSelectedDept] = useState<string>(() => {
    const d = String(student?.department || '').toUpperCase();
    return ['CSE', 'CSD', 'CSM'].includes(d) ? d : 'CSE';
  });
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedSem, setSelectedSem] = useState<string>('');
  const [electiveFilter, setElectiveFilter] = useState<'all' | 'core' | 'elective'>('all');
  const [curriculumSubjects, setCurriculumSubjects] = useState<LearningSubjectSummary[]>([]);
  const [loadingCurriculum, setLoadingCurriculum] = useState(false);

  // Category shelf fallback & global search
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categorySubjects, setCategorySubjects] = useState<LearningSubjectSummary[]>([]);
  const [loadingCat, setLoadingCat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (student?.department) {
      const d = String(student.department).toUpperCase();
      if (['CSE', 'CSD', 'CSM'].includes(d)) setSelectedDept(d);
    }
  }, [student?.department]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([learningAPI.getHub(), learningAPI.getCurriculumMeta()])
      .then(([hubRes, metaRes]) => {
        if (!active) return;
        if (hubRes && !hubRes.error) setHubData(hubRes);
        if (metaRes && !metaRes.error) {
          setMeta({
            departments: metaRes.departments || [],
            academicYears: metaRes.academicYears || [],
            semesters: metaRes.semesters || [],
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const filteredSemesters = useMemo(() => {
    if (!selectedYear) return meta.semesters;
    return meta.semesters.filter((s) => String(s.yearNumber) === selectedYear);
  }, [meta.semesters, selectedYear]);

  useEffect(() => {
    let active = true;
    setLoadingCurriculum(true);
    learningAPI
      .getCurriculumSubjects({
        department: selectedDept,
        year: selectedYear || undefined,
        semester: selectedSem || undefined,
        elective: electiveFilter,
        limit: 48,
      })
      .then((res) => {
        if (active && !res?.error) setCurriculumSubjects(res.items || []);
      })
      .finally(() => {
        if (active) setLoadingCurriculum(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDept, selectedYear, selectedSem, electiveFilter, isAuthenticated]);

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

  const totals = hubData?.totals || {
    totalSubjects: 143,
    totalUnits: 555,
    totalTopics: 0,
    totalLabs: 27,
    totalQuestions: 0,
    totalCodingProblems: 0,
  };
  const studentSec = hubData?.studentSections || {};
  const recentMaterials: LearningMaterialItem[] = hubData?.recentMaterials || [];

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title="GNITS Computer Science Learning Portal"
        description="Official GNITS CSE, CSD, and CSM year-wise and semester-wise tutorials, notes, PPTs, labs, MCQs, coding practice, and AI learning assistant."
        path="/learning"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'CS Learning Portal' }]} />

      {/* 1. Welcome Hero & Search */}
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
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
              <Chip
                icon={<Sparkles size={14} />}
                label="GNITS Academic CS Portal • CSE • CSD • CSM"
                size="small"
                sx={{
                  fontWeight: 800,
                  bgcolor: tokens.isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                  color: tokens.accent,
                  '& .MuiChip-icon': { color: 'inherit' },
                }}
              />
              <Chip
                size="small"
                label={`${totals.totalSubjects} Subjects • ${totals.totalLabs} Labs • 4 Years / 8 Semesters`}
                variant="outlined"
                sx={{ fontWeight: 700 }}
              />
            </Stack>

            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '1.85rem', md: '2.55rem' },
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: tokens.textPrimary,
                mb: 1,
              }}
            >
              {isAuthenticated
                ? `Welcome back, ${student?.fullName || student?.full_name || 'Scholar'}`
                : 'GNITS Computer Science Learning Portal'}
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.7, mb: 2.5, maxWidth: 780 }}>
              Master your semester syllabus unit by unit with structured tutorials, diagrams, downloadable notes &amp; PPTs,
              interactive coding challenges, MCQs, interview preparation, and an integrated Ollama AI tutor.
            </Typography>

            <Box component="form" onSubmit={handleSearchSubmit}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                <TextField
                  fullWidth
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subjects, units, topics, code examples, MCQs, or labs..."
                  aria-label="Search Learning Portal"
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
                  Search Portal
                </Button>
              </Stack>
            </Box>
          </Grid>

          {/* Student Learning Progress Card */}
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
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <TrendingUp size={18} color={tokens.accent} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                    My Learning Progress
                  </Typography>
                </Stack>
                {isAuthenticated && student?.department && (
                  <Chip size="small" label={student.department} color="primary" variant="outlined" />
                )}
              </Stack>

              {isAuthenticated && studentSec?.summary ? (
                <>
                  <Grid container spacing={1.1} sx={{ mb: 2 }}>
                    {[
                      { label: 'Topics Read', val: studentSec.summary.topicsRead },
                      { label: 'Mastered', val: studentSec.summary.topicsMastered },
                      { label: 'MCQ Acc', val: `${studentSec.summary.mcqAccuracyPct}%` },
                      { label: 'Study Time', val: formatStudyTime(studentSec.summary.totalTimeSpentSec) },
                    ].map((s) => (
                      <Grid item xs={6} key={s.label}>
                        <Box sx={{ p: 1.15, borderRadius: '10px', bgcolor: tokens.surfaceSubtle }}>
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
                    Open Analytics Dashboard
                  </Button>
                </>
              ) : (
                <>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2, lineHeight: 1.6 }}>
                    Sign in with your GNITS student account to track topic mastery, quiz scores, study time, and bookmarks.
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

      {/* 2. Department -> Academic Year -> Semester Navigator */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 2.5, md: 3.5 }, mb: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2} sx={{ mb: 2.5 }}>
          <Box>
            <Typography variant="h2" sx={{ fontSize: '1.4rem', fontWeight: 900, color: tokens.textPrimary, display: 'flex', alignItems: 'center', gap: 1 }}>
              <GraduationCap size={22} color={tokens.accent} /> Browse by Department, Year &amp; Semester
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.4 }}>
              Official GNITS R22 syllabus subjects mapped across CSE, CSD, and CSM (Core &amp; Elective offerings).
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {(['CSE', 'CSD', 'CSM'] as const).map((dept) => {
              const active = selectedDept === dept;
              return (
                <Button
                  key={dept}
                  variant={active ? 'contained' : 'outlined'}
                  size="small"
                  onClick={() => setSelectedDept(dept)}
                  sx={{ borderRadius: '10px', fontWeight: 800, px: 2 }}
                >
                  {dept}
                </Button>
              );
            })}
          </Stack>
        </Stack>

        <Grid container spacing={1.5} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={4} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Academic Year</InputLabel>
              <Select
                value={selectedYear}
                label="Academic Year"
                onChange={(e) => {
                  setSelectedYear(e.target.value);
                  setSelectedSem('');
                }}
              >
                <MenuItem value="">All 4 Years</MenuItem>
                {meta.academicYears.map((y) => (
                  <MenuItem key={y.yearNumber} value={String(y.yearNumber)}>
                    {y.romanLabel} ({y.title})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Semester</InputLabel>
              <Select
                value={selectedSem}
                label="Semester"
                onChange={(e) => setSelectedSem(e.target.value)}
              >
                <MenuItem value="">All Semesters</MenuItem>
                {filteredSemesters.map((s) => (
                  <MenuItem key={s.semesterNumber} value={String(s.semesterNumber)}>
                    {s.label} ({s.yearSemCode})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Subject Type</InputLabel>
              <Select
                value={electiveFilter}
                label="Subject Type"
                onChange={(e) => setElectiveFilter(e.target.value as 'all' | 'core' | 'elective')}
              >
                <MenuItem value="all">Core &amp; Electives</MenuItem>
                <MenuItem value="core">Compulsory Core (PC/BS/ES)</MenuItem>
                <MenuItem value="elective">Professional &amp; Open Electives</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={2} sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 800 }}>
              Showing {curriculumSubjects.length} subjects
            </Typography>
          </Grid>
        </Grid>

        {loadingCurriculum ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress size={28} />
          </Box>
        ) : curriculumSubjects.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: '14px' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: tokens.textSecondary }}>
              No subjects matched the selected Department / Year / Semester filter.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2.25}>
            {curriculumSubjects.map((subj) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={`${subj.id}-${subj.courseCode}-${subj.semesterCode}`}>
                <SubjectCard subject={subj} />
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>

      {/* 3. Quick Practice Portal Strip */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {[
          {
            title: 'Practice Portal & Quizzes',
            desc: 'Topic MCQs, Subject Quizzes, Previous Question Papers, Assignments & Exam Qs',
            to: '/learning/practice',
            icon: HelpCircle,
            color: '#f59e0b',
          },
          {
            title: 'Coding Practice & History',
            desc: 'C, C++, Java, Python & ML challenges via isolated Judge0 & Python ML Sandbox',
            to: '/learning/coding',
            icon: Code2,
            color: '#3b82f6',
          },
          {
            title: 'Laboratory Learning',
            desc: `${totals.totalLabs} official labs with objectives, procedures, code & viva Q&A`,
            to: '/learning/labs',
            icon: FlaskConical,
            color: '#22c55e',
          },
          {
            title: 'Interview Preparation',
            desc: 'Placement Q&A banks, complexity drills, CS core trivia & system design',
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
          {/* 4. Continue Learning, Recently Viewed Subjects & Recommended Topics */}
          {(studentSec.continueLearning || (studentSec.recentlyViewedSubjects || []).length > 0 || (studentSec.recommendedTopics || []).length > 0) && (
            <Paper sx={{ ...tokens.cardSx, p: 3, mb: 4 }}>
              <Grid container spacing={3}>
                {(studentSec.continueLearning || (studentSec.recentlyViewedSubjects || []).length > 0) && (
                  <Grid item xs={12} md={4}>
                    {studentSec.continueLearning && (
                      <Box sx={{ mb: 2.5 }}>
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
                            Resume Lesson
                          </Button>
                        </Paper>
                      </Box>
                    )}

                    {(studentSec.recentlyViewedSubjects || []).length > 0 && (
                      <Box>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
                          <Clock size={13} /> RECENTLY VIEWED SUBJECTS
                        </Typography>
                        <Stack spacing={0.75}>
                          {studentSec.recentlyViewedSubjects.slice(0, 4).map((rs: any) => (
                            <Paper
                              key={rs.slug}
                              component={Link}
                              to={`/learning/subject/${rs.slug}`}
                              variant="outlined"
                              sx={{ p: 1, borderRadius: '10px', textDecoration: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', '&:hover': { borderColor: tokens.accent } }}
                            >
                              <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textPrimary }}>
                                {rs.title}
                              </Typography>
                              <ArrowRight size={13} color={tokens.accent} />
                            </Paper>
                          ))}
                        </Stack>
                      </Box>
                    )}
                  </Grid>
                )}

                <Grid item xs={12} md={studentSec.continueLearning || (studentSec.recentlyViewedSubjects || []).length > 0 ? 8 : 12}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Typography variant="overline" sx={{ color: tokens.accent, fontWeight: 800, letterSpacing: 1 }}>
                      RECOMMENDED TOPICS TO STUDY NEXT
                    </Typography>
                    <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 600 }}>
                      Interactive tutorials, diagrams &amp; practice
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

          {/* 5. Recently Added Study Materials */}
          {recentMaterials.length > 0 && (
            <Paper sx={{ ...tokens.cardSx, p: 3, mb: 4 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, color: tokens.textPrimary, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <FileText size={20} color={tokens.accent} /> Recently Added Study Materials
                </Typography>
                <Button component={Link} to="/learning/practice?tab=papers" endIcon={<ArrowRight size={15} />} sx={{ textTransform: 'none', fontWeight: 700 }}>
                  All Papers &amp; Materials
                </Button>
              </Stack>
              <Grid container spacing={1.5}>
                {recentMaterials.slice(0, 6).map((mat) => {
                  const href = mat.externalUrl || `${LEARNING_API_BASE.replace(/\/api\/learning$/, '')}${mat.downloadUrl}`;
                  return (
                    <Grid item xs={12} sm={6} md={4} key={mat.id}>
                      <Paper variant="outlined" sx={{ p: 1.75, borderRadius: '12px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <Box sx={{ mb: 1.25 }}>
                          <Stack direction="row" spacing={0.75} sx={{ mb: 0.75 }}>
                            <Chip size="small" label={mat.materialType.replace('_', ' ').toUpperCase()} color="primary" variant="outlined" sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                            {mat.subjectTitle && (
                              <Typography variant="caption" noWrap sx={{ color: tokens.textMuted, fontWeight: 700, alignSelf: 'center' }}>
                                {mat.subjectTitle}
                              </Typography>
                            )}
                          </Stack>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                            {mat.title}
                          </Typography>
                        </Box>
                        <Button
                          component="a"
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          size="small"
                          variant="outlined"
                          startIcon={<Download size={14} />}
                          sx={{ alignSelf: 'flex-start', borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
                        >
                          {mat.materialType === 'video' ? 'Watch Video' : 'Download'}
                        </Button>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Paper>
          )}

          {/* 6. Popular Subjects Showcase */}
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

          {/* 7. Dynamic Category Shelves */}
          <Box sx={{ mb: 5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1.5 }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Compass size={20} color={tokens.accent} />
                <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900, color: tokens.textPrimary }}>
                  Browse All Subjects by Domain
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

          {/* 8. Featured Laboratories Strip */}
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
