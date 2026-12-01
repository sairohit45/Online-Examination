import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Cpu,
  FileText,
  HelpCircle,
  Layers,
  Mail,
  Phone,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { PortalLoginCard } from '@/pages/student/Login.mUI';
import { useThemeContext } from '@/context/ThemeContext';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { CS_SUBJECTS, CODING_PRACTICE_SAMPLES, RESOURCE_GUIDES } from '@/data/subjectsData';
import { LEARNING_ARTICLES } from '@/data/learningContent';
import {
  CANONICAL_ORIGIN,
  SITE_NAME,
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
} from '@/config/siteConfig';

const EXPLORE_CARDS = [
  {
    title: 'Learning Hub & Articles',
    description: 'Deep-dive guides with code walkthroughs, sample outputs, and exam takeaways.',
    to: '/learn',
    icon: BookOpen,
  },
  {
    title: 'Programming Tutorials',
    description: 'Structured tutorials in C, C++, Java, and Python for lab and exam mastery.',
    to: '/programming',
    icon: Code2,
  },
  {
    title: 'Computer Science Subjects',
    description: 'Core concepts across DSA, DBMS, OS, Networks, OOP, ML, AI, and Web.',
    to: '/computer-science',
    icon: Cpu,
  },
  {
    title: 'Coding Practice & Prep',
    description: 'Modules 1–8 sample problems, complexity analysis, and interview checklists.',
    to: '/coding-practice',
    icon: Terminal,
  },
];

const HOME_FAQS = [
  {
    question: 'Are the learning tutorials and CS subject articles free to read without login?',
    answer:
      'Yes. All public guides under Learn, Programming, Computer Science, Coding Practice, and Study Resources are open without requiring an account.',
  },
  {
    question: 'How do students sign in for scheduled quizzes and coding assessments?',
    answer:
      'Students use their registered roll number and password in the portal login card on this page (or on /student/login). Administrators can switch to the Admin Login tab.',
  },
  {
    question: 'What happens if a student forgets their portal password?',
    answer:
      'Select "Forgot password?" inside the Student Login card, verify your registered email address with the OTP code, and set a new password.',
  },
  {
    question: 'Which programming languages are supported in coding labs and exams?',
    answer:
      'The interactive coding workspace supports Python, Java, C, C++, and JavaScript with automated test-case evaluation.',
  },
];

export default function Home() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const { isAuthenticated, student } = useStudentAuth();

  const cardSurface = {
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  const programmingArticles = LEARNING_ARTICLES.slice(0, 4);
  const javaArticle = LEARNING_ARTICLES.find((a) => a.slug === 'java-collections-and-oop-fundamentals');
  const pythonArticle = LEARNING_ARTICLES.find((a) => a.slug === 'python-data-structures-and-comprehensions');
  const interviewGuide = RESOURCE_GUIDES.find((g) => g.id === 'interview-prep');

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${CANONICAL_ORIGIN}/`,
      description:
        'Educational Computer Science learning hub, programming tutorials, coding practice guides, and online examination portal.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: SITE_NAME,
      url: `${CANONICAL_ORIGIN}/`,
      email: SUPPORT_EMAIL,
    },
  ];

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="GNITS Portal — Computer Science Learning Hub & Online Examinations"
        description="Free Computer Science tutorials in C, C++, Java, Python, DSA, DBMS, OS, Networks, ML, and Web Development alongside the GNITS Online Examination portal."
        path="/"
        structuredData={structuredData}
      />

      {/* 1. Hero Section + Clearly Identifiable Portal Login Entry */}
      <Grid container spacing={4} alignItems="center" sx={{ mb: 8 }}>
        <Grid item xs={12} md={6}>
          <Typography
            variant="overline"
            sx={{
              display: 'block',
              mb: 1.2,
              fontWeight: 800,
              letterSpacing: 2,
              color: isDark ? '#2affff' : '#2563eb',
            }}
          >
            Computer Science Education &amp; Assessment Hub
          </Typography>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              mb: 2.5,
              fontSize: { xs: '2rem', md: '2.85rem' },
              color: isDark ? '#ffffff' : '#0f172a',
            }}
          >
            Learn Core CS Concepts.{' '}
            <Box
              component="span"
              sx={{
                background: isDark
                  ? 'linear-gradient(135deg, #2affff 0%, #818cf8 100%)'
                  : 'linear-gradient(135deg, #2563eb 0%, #6366f1 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Succeed in Exams.
            </Box>
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: isDark ? 'rgba(255,255,255,0.74)' : 'rgba(15,23,42,0.74)',
              lineHeight: 1.75,
              mb: 3.5,
              fontSize: '1.03rem',
            }}
          >
            Explore original programming tutorials, Computer Science study guides, coding practice
            walkthroughs, and interview preparation resources—paired with scheduled quizzes and
            interactive lab assessments for students.
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 3 }}>
            {isAuthenticated && student ? (
              <Button
                component={Link}
                to={student.isMaster ? '/student/master-dashboard' : '/student/dashboard'}
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={17} />}
                sx={{
                  borderRadius: '14px',
                  px: 3,
                  py: 1.4,
                  fontWeight: 800,
                  textTransform: 'none',
                  background: isDark
                    ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
                    : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                  color: isDark ? '#0f172a' : '#fff',
                }}
              >
                Open Dashboard ({student.fullName || student.rollNumber})
              </Button>
            ) : (
              <Button
                component={Link}
                to="/learn"
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={17} />}
                sx={{
                  borderRadius: '14px',
                  px: 3,
                  py: 1.4,
                  fontWeight: 800,
                  textTransform: 'none',
                  background: isDark
                    ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
                    : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                  color: isDark ? '#0f172a' : '#fff',
                }}
              >
                Start Learning Free
              </Button>
            )}
          </Stack>

          <Stack direction="row" spacing={2.5} flexWrap="wrap" useFlexGap>
            {['12 Core CS Tracks', 'Code & Output Examples', 'Lab & Exam Prep'].map((item) => (
              <Stack key={item} direction="row" spacing={0.8} alignItems="center">
                <CheckCircle2 size={16} color={isDark ? '#2affff' : '#2563eb'} />
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    color: isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)',
                  }}
                >
                  {item}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Grid>

        <Grid item xs={12} md={6}>
          <Box sx={{ maxWidth: 500, mx: 'auto' }}>
            <PortalLoginCard />
          </Box>
        </Grid>
      </Grid>

      {/* 2. Introduction to GNITS Portal */}
      <Box component="section" sx={{ mb: 7 }}>
        <Paper sx={{ ...cardSurface, p: { xs: 3, md: 4 } }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1.5 }}>
            Welcome to {SITE_NAME}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: isDark ? 'rgba(255,255,255,0.74)' : 'rgba(15,23,42,0.74)',
              lineHeight: 1.8,
            }}
          >
            {SITE_NAME} combines an open Computer Science learning library with an institutional
            examination and coding assessment system. Anyone can study programming concepts, inspect
            worked examples, and practice algorithmic problems without signing in, while registered
            students and faculty can log in to attend timed quizzes, run coding lab tests, and
            review score analytics.
          </Typography>
        </Paper>
      </Box>

      {/* 3. Explore Learning Resources */}
      <Box component="section" sx={{ mb: 7 }}>
        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
          Explore Learning Resources
        </Typography>
        <Typography
          variant="body1"
          sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)', mb: 3 }}
        >
          Jump straight into the tutorials, CS theory guides, or coding practice modules you need.
        </Typography>
        <Grid container spacing={2.5}>
          {EXPLORE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Grid item xs={12} sm={6} md={3} key={card.to}>
                <Card
                  component={Link}
                  to={card.to}
                  sx={{
                    ...cardSurface,
                    height: '100%',
                    display: 'block',
                    textDecoration: 'none',
                    color: 'inherit',
                    transition: 'transform 0.2s ease, border-color 0.2s ease',
                    '&:hover': {
                      transform: 'translateY(-3px)',
                      borderColor: isDark ? 'rgba(42,255,255,0.4)' : 'rgba(37,99,235,0.35)',
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Icon size={22} color={isDark ? '#2affff' : '#2563eb'} style={{ marginBottom: 12 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.8 }}>
                      {card.title}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.78, lineHeight: 1.65 }}>
                      {card.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Eligible public ad container (renders only after AdSense approval + consent) */}
      <AdBanner />

      {/* 4. Programming Tutorials (C, C++, Java, Python) */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 0.5 }}>
              Programming Tutorials
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.72 }}>
              Original deep-dive articles with code snippets, output analysis, and common pitfalls.
            </Typography>
          </Box>
          <Button component={Link} to="/programming" endIcon={<ArrowRight size={16} />} sx={{ textTransform: 'none', fontWeight: 800 }}>
            All Programming Tracks
          </Button>
        </Stack>

        <Grid container spacing={2.5}>
          {programmingArticles.map((art) => (
            <Grid item xs={12} sm={6} key={art.slug}>
              <Paper sx={{ ...cardSurface, p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Chip
                  label={art.category}
                  size="small"
                  sx={{
                    alignSelf: 'flex-start',
                    mb: 1.2,
                    fontWeight: 700,
                    bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                />
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                  {art.title}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.78, lineHeight: 1.65, mb: 2, flex: 1 }}>
                  {art.meaningAndIntro}
                </Typography>
                <Button
                  component={Link}
                  to={`/learn/${art.slug}`}
                  endIcon={<ArrowRight size={15} />}
                  sx={{ alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#2affff' : '#2563eb' }}
                >
                  Read Tutorial
                </Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 5. Computer Science Subjects */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 0.5 }}>
              Computer Science Subjects
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.72 }}>
              All 12 foundational CS domains mapped to practical study articles.
            </Typography>
          </Box>
          <Button component={Link} to="/computer-science" endIcon={<ArrowRight size={16} />} sx={{ textTransform: 'none', fontWeight: 800 }}>
            View All 12 Subjects
          </Button>
        </Stack>

        <Grid container spacing={2}>
          {CS_SUBJECTS.map((subj) => (
            <Grid item xs={12} sm={6} md={4} key={subj.id}>
              <Paper
                component={Link}
                to={`/learn/${subj.featuredArticleSlug}`}
                sx={{
                  ...cardSurface,
                  p: 2.5,
                  height: '100%',
                  display: 'block',
                  textDecoration: 'none',
                  color: 'inherit',
                  '&:hover': { borderColor: isDark ? 'rgba(42,255,255,0.4)' : 'rgba(37,99,235,0.35)' },
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.6 }}>
                  {subj.title}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.75, lineHeight: 1.6 }}>
                  {subj.shortSummary}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 6. Java and Python Learning */}
      <Box component="section" sx={{ mb: 7 }}>
        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 3 }}>
          Java &amp; Python Learning Focus
        </Typography>
        <Grid container spacing={3}>
          {[
            {
              icon: Layers,
              title: 'Java for OOP & Assessments',
              article: javaArticle,
              bullets: [
                'StringBuilder vs. immutable String performance in coding loops',
                'ArrayList, HashMap, LinkedHashSet, and equals() contract',
                'Scanner input handling and clean class structure',
              ],
            },
            {
              icon: Terminal,
              title: 'Python for Problem Solving & ML',
              article: pythonArticle,
              bullets: [
                'O(1) hash lookups using sets and dictionaries',
                'List/dictionary comprehensions and clean slicing',
                'Evaluating accuracy, precision, and recall in ML labs',
              ],
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Grid item xs={12} md={6} key={item.title}>
                <Paper sx={{ ...cardSurface, p: 3.5, height: '100%' }}>
                  <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
                    <Icon size={22} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      {item.title}
                    </Typography>
                  </Stack>
                  <Stack spacing={1} sx={{ mb: 2.5 }}>
                    {item.bullets.map((b) => (
                      <Stack key={b} direction="row" spacing={1} alignItems="flex-start">
                        <CheckCircle2 size={15} color={isDark ? '#34d399' : '#16a34a'} style={{ marginTop: 4, flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ opacity: 0.82 }}>
                          {b}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                  {item.article && (
                    <Button
                      component={Link}
                      to={`/learn/${item.article.slug}`}
                      endIcon={<ArrowRight size={15} />}
                      sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#2affff' : '#2563eb' }}
                    >
                      Open Guide
                    </Button>
                  )}
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* 7. Interview Preparation & 8. Coding Practice */}
      <Grid container spacing={3} sx={{ mb: 7 }}>
        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...cardSurface, p: 3.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
              <Briefcase size={22} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
                Interview Preparation
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ opacity: 0.8, lineHeight: 1.7, mb: 2 }}>
              {interviewGuide?.description}
            </Typography>
            <Stack spacing={1} sx={{ mb: 2.5, flex: 1 }}>
              {interviewGuide?.checklist.map((step) => (
                <Typography key={step} variant="body2" sx={{ opacity: 0.82, lineHeight: 1.6 }}>
                  • {step}
                </Typography>
              ))}
            </Stack>
            <Button
              component={Link}
              to="/resources"
              endIcon={<ArrowRight size={15} />}
              sx={{ alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#2affff' : '#2563eb' }}
            >
              View Preparation Roadmaps
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...cardSurface, p: 3.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
              <Code2 size={22} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
                Coding Practice (Modules 1–8)
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ opacity: 0.8, lineHeight: 1.7, mb: 2 }}>
              Progressive problem-solving tracks with sample input/output, optimal approaches, and
              time-complexity walkthroughs:
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2.5, flex: 1 }}>
              {CODING_PRACTICE_SAMPLES.map((s) => (
                <Chip
                  key={s.module}
                  label={s.module}
                  size="small"
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    bgcolor: isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.08)',
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                />
              ))}
            </Stack>
            <Button
              component={Link}
              to="/coding-practice"
              endIcon={<ArrowRight size={15} />}
              sx={{ alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#2affff' : '#2563eb' }}
            >
              Explore Practice Problems
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* 9. Educational Resources & Exam Guidelines */}
      <Box component="section" sx={{ mb: 7 }}>
        <Paper sx={{ ...cardSurface, p: { xs: 3, md: 4 } }}>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2 }}>
            <FileText size={22} color={isDark ? '#2affff' : '#2563eb'} />
            <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
              Educational Resources &amp; Examination Guidelines
            </Typography>
          </Stack>
          <Grid container spacing={2.5} alignItems="center">
            <Grid item xs={12} md={8}>
              <Stack spacing={1}>
                {[
                  'Review public study guides and coding complexity notes before timed departmental quizzes.',
                  'Verify your registered roll number, department, and semester before starting an evaluation.',
                  'Keep your exam window in fullscreen mode without tab switching during proctored tests.',
                  'Use Previous Scores and Question Banks (after login) to strengthen weaker CS subjects.',
                ].map((tip) => (
                  <Stack key={tip} direction="row" spacing={1} alignItems="flex-start">
                    <ShieldCheck size={16} color={isDark ? '#2affff' : '#2563eb'} style={{ marginTop: 3, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ opacity: 0.82, lineHeight: 1.65 }}>
                      {tip}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Grid>
            <Grid item xs={12} md={4}>
              <Stack spacing={1.2}>
                <Button component={Link} to="/resources" variant="outlined" fullWidth sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700 }}>
                  Open Study Resources
                </Button>
                <Button component={Link} to="/student/question-bank" variant="text" fullWidth sx={{ textTransform: 'none', fontWeight: 700 }}>
                  Student PDF Question Banks →
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* 10. Frequently Asked Questions */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 3 }}>
          <HelpCircle size={24} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900 }}>
            Frequently Asked Questions
          </Typography>
        </Stack>
        <Grid container spacing={2.5}>
          {HOME_FAQS.map((faq) => (
            <Grid item xs={12} md={6} key={faq.question}>
              <Paper sx={{ ...cardSurface, p: 3, height: '100%' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.8 }}>
                  {faq.question}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.78, lineHeight: 1.7 }}>
                  {faq.answer}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 11. About the Platform & 12. Contact Information */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...cardSurface, p: 3.5, height: '100%' }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 1.2 }}>
              About the Platform
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.8, lineHeight: 1.75, mb: 2 }}>
              {SITE_NAME} supports Computer Science learners with structured technical articles,
              coding preparation modules, and secure institutional online exams. Read more about
              our educational goals and supported tools on our About page.
            </Typography>
            <Button component={Link} to="/about" endIcon={<ArrowRight size={15} />} sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#2affff' : '#2563eb' }}>
              About {SITE_NAME}
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...cardSurface, p: 3.5, height: '100%' }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 1.2 }}>
              Contact &amp; Support
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.8, lineHeight: 1.75, mb: 2 }}>
              Questions about tutorials, student accounts, exam schedules, or privacy inquiries?
            </Typography>
            <Stack spacing={1} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Mail size={16} color={isDark ? '#2affff' : '#2563eb'} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {SUPPORT_EMAIL}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <Phone size={16} color={isDark ? '#2affff' : '#2563eb'} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {SUPPORT_PHONE}
                </Typography>
              </Stack>
            </Stack>
            <Button component={Link} to="/contact" endIcon={<ArrowRight size={15} />} sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: isDark ? '#2affff' : '#2563eb' }}>
              Open Contact Form
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
