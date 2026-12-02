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
  Compass,
  Cpu,
  FileText,
  GraduationCap,
  HelpCircle,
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
import { getSurfaceTokens } from '@/theme/designTokens';
import { PROGRAMMING_TRACKS } from '@/data/programmingCurriculum';
import { SUBJECT_PAGES } from '@/data/subjectCatalog';
import { CODING_PRACTICE_SAMPLES, RESOURCE_GUIDES } from '@/data/subjectsData';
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
    description: 'Deep-dive guides with code walkthroughs, sample outputs, and key takeaways.',
    to: '/learn',
    icon: BookOpen,
  },
  {
    title: 'Programming Tutorials',
    description: '60 structured lessons across C, C++, Java, and Python for labs and interviews.',
    to: '/programming',
    icon: Code2,
  },
  {
    title: 'Computer Science Subjects',
    description: '12 dedicated subject pages: DSA, DBMS, OS, Networks, OOP, ML, AI & Web.',
    to: '/computer-science',
    icon: Cpu,
  },
  {
    title: 'Interview Preparation',
    description: 'Technical Q&A explanations, coding patterns, and campus placement checklists.',
    to: '/interview-preparation',
    icon: Briefcase,
  },
];

const ROADMAPS = [
  {
    stage: 'Stage 1: Programming & Memory',
    topics: ['C Programming & Pointers', 'C++ OOP & STL Containers', 'Complexity Fundamentals'],
    to: '/subjects/c-programming',
    cta: 'Start Stage 1',
  },
  {
    stage: 'Stage 2: Core Computer Science',
    topics: ['Java Collections & OOP', 'Data Structures & Algorithms', 'DBMS, SQL & Normalization'],
    to: '/subjects/dsa',
    cta: 'Explore Stage 2',
  },
  {
    stage: 'Stage 3: Systems, AI & Career',
    topics: ['Operating Systems & Networks', 'Python, ML & AI Foundations', 'Full-Stack Web & Interviews'],
    to: '/subjects/operating-systems',
    cta: 'Master Stage 3',
  },
];

const HOME_FAQS = [
  {
    question: 'Are the learning tutorials and 12 CS subject pages free without login?',
    answer:
      'Yes. All public guides across Learn, Programming, Computer Science, Coding Practice, Interview Preparation, and Study Resources work cleanly without creating an account.',
  },
  {
    question: 'How do registered students attend scheduled quizzes and coding assessments?',
    answer:
      'Use your registered roll number and password in the Portal Login card on this homepage or at /student/login. Faculty coordinators can switch to the Admin Login tab.',
  },
  {
    question: 'What if a student forgets their portal password?',
    answer:
      'Select "Forgot password?" inside the Student Login card, verify your registered email address with the OTP code, and reset your password.',
  },
  {
    question: 'Which languages are supported across tutorials and coding exams?',
    answer:
      'The interactive workspace and language curricula cover Python, Java, C++, C, and JavaScript with automated output validation.',
  },
];

export default function Home() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { isAuthenticated, student } = useStudentAuth();

  const popularArticles = LEARNING_ARTICLES.slice(0, 4);
  const interviewGuide = RESOURCE_GUIDES.find((g) => g.id === 'interview-prep');

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${CANONICAL_ORIGIN}/`,
      description:
        'Educational Computer Science learning ecosystem, programming tutorials, coding practice, interview prep, and online examination system.',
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
        title="GNITS Portal — Master Computer Science & Online Examinations"
        description="Explore high-quality programming tutorials, Computer Science concepts, coding exercises, interview preparation and practical learning resources in one platform."
        path="/"
        structuredData={structuredData}
      />

      {/* 1. Hero Section + Identifiable Portal Login Entry */}
      <Grid container spacing={4} alignItems="center" sx={{ mb: 8 }}>
        <Grid item xs={12} md={6}>
          <Chip
            label="Computer Science Education & Examination Ecosystem"
            size="small"
            sx={{
              mb: 1.75,
              fontWeight: 800,
              bgcolor: tokens.isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
              color: tokens.accent,
            }}
          />

          <Typography
            variant="h1"
            sx={{
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              mb: 2.25,
              fontSize: { xs: '1.95rem', md: '2.75rem' },
              color: tokens.textPrimary,
            }}
          >
            Master Computer Science. Build Real Skills. Excel in Your Career.
          </Typography>

          <Typography
            variant="body1"
            sx={{
              color: tokens.textSecondary,
              lineHeight: 1.75,
              mb: 3.25,
              fontSize: '1.03rem',
            }}
          >
            Explore high-quality programming tutorials, Computer Science concepts, coding exercises,
            interview preparation and practical learning resources in one platform.
          </Typography>

          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mb: 3 }}>
            <Button
              component={Link}
              to="/learning"
              variant="contained"
              size="large"
              endIcon={<ArrowRight size={17} />}
              sx={{
                borderRadius: '14px',
                px: 3,
                py: 1.35,
                fontWeight: 800,
                textTransform: 'none',
                bgcolor: tokens.accent,
                color: tokens.accentTextOnFill,
                '&:hover': { bgcolor: tokens.isDark ? '#00e5e5' : '#1d4ed8' },
              }}
            >
              Open Learning &amp; Practice Hub
            </Button>

            <Button
              component={Link}
              to="/learn"
              variant="outlined"
              size="large"
              sx={{
                borderRadius: '14px',
                px: 2.75,
                py: 1.35,
                fontWeight: 700,
                textTransform: 'none',
                borderColor: tokens.accent,
                color: tokens.accent,
              }}
            >
              Quick Guides
            </Button>

            <Button
              component={Link}
              to={
                isAuthenticated && student
                  ? (student.isMaster ? '/student/master-dashboard' : '/student/dashboard')
                  : '/student/login'
              }
              variant="text"
              size="large"
              startIcon={<GraduationCap size={18} />}
              sx={{
                borderRadius: '14px',
                px: 2,
                py: 1.35,
                fontWeight: 700,
                textTransform: 'none',
                color: tokens.textPrimary,
              }}
            >
              Student Portal
            </Button>
          </Stack>

          <Stack direction="row" spacing={2.5} flexWrap="wrap" useFlexGap>
            {['12 Subject Guides', '60 Programming Lessons', 'Verified Code & Outputs'].map((item) => (
              <Stack key={item} direction="row" spacing={0.8} alignItems="center">
                <CheckCircle2 size={16} color={tokens.accent} />
                <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textSecondary }}>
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

      {/* 2. Educational Introduction */}
      <Box component="section" sx={{ mb: 7 }}>
        <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 } }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1.25 }}>
            An Open Educational Hub + Reliable Examination Portal
          </Typography>
          <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.8 }}>
            {SITE_NAME} pairs freely accessible Computer Science tutorials, 12 dedicated subject study tracks,
            and structured coding examples with an authenticated institutional platform where students attend
            timed online quizzes, code evaluations, and performance reviews.
          </Typography>
        </Paper>
      </Box>

      {/* 3. Explore Learning Categories */}
      <Box component="section" sx={{ mb: 7 }}>
        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
          Explore Learning Categories
        </Typography>
        <Typography variant="body1" sx={{ color: tokens.textSecondary, mb: 3 }}>
          Navigate directly to any public educational section without registration.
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
                    ...tokens.cardSx,
                    height: '100%',
                    display: 'block',
                    textDecoration: 'none',
                    color: 'inherit',
                    '&:hover': {
                      transform: 'translateY(-3px)',
                      borderColor: tokens.accent,
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Icon size={22} color={tokens.accent} style={{ marginBottom: 12 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.8 }}>
                      {card.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65 }}>
                      {card.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Public Banner Placement (renders only when approved + advertising consent granted) */}
      <AdBanner />

      {/* 4. Programming Tutorials (C, C++, Java, Python) */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 0.5 }}>
              Programming Tutorials
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
              Step-by-step modules across C, C++, Java, and Python with runnable examples and outputs.
            </Typography>
          </Box>
          <Button component={Link} to="/programming" endIcon={<ArrowRight size={16} />} sx={{ textTransform: 'none', fontWeight: 800 }}>
            Explore All 60 Lessons
          </Button>
        </Stack>

        <Grid container spacing={2.5}>
          {PROGRAMMING_TRACKS.map((track) => (
            <Grid item xs={12} sm={6} md={3} key={track.id}>
              <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Chip
                  label={`${track.topicCount} Topics`}
                  size="small"
                  sx={{
                    alignSelf: 'flex-start',
                    mb: 1.25,
                    fontWeight: 800,
                    bgcolor: tokens.isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    color: tokens.accent,
                  }}
                />
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                  {track.label}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65, mb: 2, flex: 1 }}>
                  {track.tagline}
                </Typography>
                <Button
                  component={Link}
                  to={`/programming?lang=${track.id}`}
                  endIcon={<ArrowRight size={15} />}
                  sx={{ alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
                >
                  Open {track.id.toUpperCase()} Track
                </Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 5. Computer Science Subjects (12 Dedicated Public Subject Pages) */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 0.5 }}>
              Computer Science Subjects
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
              All 12 foundational CS subjects with dedicated syllabus pages, diagrams, examples, and FAQs.
            </Typography>
          </Box>
          <Button component={Link} to="/computer-science" endIcon={<ArrowRight size={16} />} sx={{ textTransform: 'none', fontWeight: 800 }}>
            Open CS Directory
          </Button>
        </Stack>

        <Grid container spacing={2}>
          {SUBJECT_PAGES.map((subj) => (
            <Grid item xs={12} sm={6} md={4} key={subj.id}>
              <Paper
                component={Link}
                to={`/subjects/${subj.slug}`}
                sx={{
                  ...tokens.cardSx,
                  p: 2.5,
                  height: '100%',
                  display: 'block',
                  textDecoration: 'none',
                  color: 'inherit',
                  '&:hover': { borderColor: tokens.accent },
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.8 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                    {subj.shortTitle}
                  </Typography>
                  <Chip label={subj.track} size="small" />
                </Stack>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.6 }}>
                  {subj.introduction}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 6. Popular Learning Resources */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 0.5 }}>
              Popular Learning Articles
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
              Deep-dive technical guides written for clarity, exam retention, and interview confidence.
            </Typography>
          </Box>
          <Button component={Link} to="/learn" endIcon={<ArrowRight size={16} />} sx={{ textTransform: 'none', fontWeight: 800 }}>
            All Articles
          </Button>
        </Stack>
        <Grid container spacing={2.5}>
          {popularArticles.map((art) => (
            <Grid item xs={12} sm={6} key={art.slug}>
              <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Chip label={art.category} size="small" sx={{ fontWeight: 700 }} />
                  <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                    {art.readingTime}
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                  {art.title}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65, mb: 2, flex: 1 }}>
                  {art.meaningAndIntro}
                </Typography>
                <Button
                  component={Link}
                  to={`/learn/${art.slug}`}
                  endIcon={<ArrowRight size={15} />}
                  sx={{ alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
                >
                  Read Article
                </Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 7. Interactive Coding Practice & 8. Interview Preparation */}
      <Grid container spacing={3} sx={{ mb: 7 }}>
        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...tokens.cardSx, p: 3.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
              <Terminal size={22} color={tokens.accent} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
                Interactive Coding Practice (Modules 1–8)
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7, mb: 2 }}>
              Master arrays, sliding windows, strings, recursion, hashing, and dynamic programming with worked
              input/output traces and complexity bounds:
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
                    bgcolor: tokens.isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.08)',
                    color: tokens.accent,
                  }}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap alignItems="center">
              <Button
                component={Link}
                to="/coding-practice"
                endIcon={<ArrowRight size={15} />}
                sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
              >
                Practice Modules
              </Button>
              <Button
                component={Link}
                to="/playground"
                endIcon={<ArrowRight size={15} />}
                sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
              >
                Coding Playground
              </Button>
              <Button
                component={Link}
                to="/mcq-practice"
                endIcon={<ArrowRight size={15} />}
                sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
              >
                MCQ Practice
              </Button>
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...tokens.cardSx, p: 3.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
              <Briefcase size={22} color={tokens.accent} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
                Interview Preparation
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7, mb: 2 }}>
              {interviewGuide?.description}
            </Typography>
            <Stack spacing={1} sx={{ mb: 2.5, flex: 1 }}>
              {interviewGuide?.checklist.map((step) => (
                <Typography key={step} variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.6 }}>
                  &bull; {step}
                </Typography>
              ))}
            </Stack>
            <Button
              component={Link}
              to="/interview-preparation"
              endIcon={<ArrowRight size={15} />}
              sx={{ alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
            >
              Open Interview Prep Hub
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* 9. Learning Roadmaps */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 3 }}>
          <Compass size={24} color={tokens.accent} />
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900 }}>
            Computer Science Learning Roadmaps
          </Typography>
        </Stack>
        <Grid container spacing={2.5}>
          {ROADMAPS.map((step) => (
            <Grid item xs={12} md={4} key={step.stage}>
              <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Typography variant="h6" sx={{ fontWeight: 900, color: tokens.accent, mb: 1.25 }}>
                  {step.stage}
                </Typography>
                <Stack spacing={0.8} sx={{ mb: 2.5, flex: 1 }}>
                  {step.topics.map((topic) => (
                    <Stack key={topic} direction="row" spacing={0.8} alignItems="center">
                      <CheckCircle2 size={15} color={tokens.isDark ? '#34d399' : '#16a34a'} />
                      <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                        {topic}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
                <Button
                  component={Link}
                  to={step.to}
                  variant="outlined"
                  size="small"
                  endIcon={<ArrowRight size={14} />}
                  sx={{ alignSelf: 'flex-start', borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  {step.cta}
                </Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 10. Study Resources & Examination Guidelines */}
      <Box component="section" sx={{ mb: 7 }}>
        <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 } }}>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2 }}>
            <FileText size={22} color={tokens.accent} />
            <Typography variant="h4" component="h2" sx={{ fontSize: '1.5rem', fontWeight: 900 }}>
              Study Resources &amp; Examination Guidelines
            </Typography>
          </Stack>
          <Grid container spacing={2.5} alignItems="center">
            <Grid item xs={12} md={8}>
              <Stack spacing={1}>
                {[
                  'Review public study guides and subject syllabi before timed departmental quizzes.',
                  'Confirm your registered roll number, department, year, and semester before entering an assessment.',
                  'Keep the examination browser window focused in fullscreen without switching tabs.',
                  'Access Question Banks and score analytics securely inside the authenticated Student Portal.',
                ].map((tip) => (
                  <Stack key={tip} direction="row" spacing={1} alignItems="flex-start">
                    <ShieldCheck size={16} color={tokens.accent} style={{ marginTop: 3, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65 }}>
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
                  Student PDF Question Banks &rarr;
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* 11. Frequently Asked Questions */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 3 }}>
          <HelpCircle size={24} color={tokens.accent} />
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900 }}>
            Frequently Asked Questions
          </Typography>
        </Stack>
        <Grid container spacing={2.5}>
          {HOME_FAQS.map((faq) => (
            <Grid item xs={12} md={6} key={faq.question}>
              <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.8 }}>
                  {faq.question}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}>
                  {faq.answer}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 12. About the Platform & 13. Contact Section */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...tokens.cardSx, p: 3.5, height: '100%' }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 1.2 }}>
              About {SITE_NAME}
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 2 }}>
              {SITE_NAME} is built for Computer Science students, programming learners, and academic exam
              coordinators—combining structured tutorials with a reliable online quiz and coding evaluation suite.
            </Typography>
            <Button component={Link} to="/about" endIcon={<ArrowRight size={15} />} sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}>
              Read About {SITE_NAME}
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper component="section" sx={{ ...tokens.cardSx, p: 3.5, height: '100%' }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 1.2 }}>
              Contact &amp; Support
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 2 }}>
              Reach our academic and technical team for tutorial corrections, portal onboarding, or privacy inquiries.
            </Typography>
            <Stack spacing={1} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Mail size={16} color={tokens.accent} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {SUPPORT_EMAIL}
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <Phone size={16} color={tokens.accent} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {SUPPORT_PHONE}
                </Typography>
              </Stack>
            </Stack>
            <Button component={Link} to="/contact" endIcon={<ArrowRight size={15} />} sx={{ px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}>
              Open Contact Page
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
