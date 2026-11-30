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
  BookOpen,
  CheckCircle2,
  Code2,
  FileCheck2,
  GraduationCap,
  HelpCircle,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import AdBanner from '@/components/AdBanner';
import { PortalLoginCard } from '@/pages/student/Login.mUI';
import { useThemeContext } from '@/context/ThemeContext';
import { useStudentAuth } from '@/context/StudentAuthContext';

const PLATFORM_FEATURES = [
  {
    title: 'Scheduled Online Quizzes',
    description:
      'Attempt timed department-wise and subject-wise objective assessments with instant scoring, question review, and submission tracking.',
    icon: FileCheck2,
    accent: '#2affff',
  },
  {
    title: 'Interactive Coding Labs',
    description:
      'Write, compile, and test programming solutions directly in the browser across curated modules and live coding examinations.',
    icon: Code2,
    accent: '#818cf8',
  },
  {
    title: 'Question Banks & Study PDFs',
    description:
      'Browse organized academic question banks filtered by department, year, semester, and subject for focused exam preparation.',
    icon: BookOpen,
    accent: '#f472b6',
  },
  {
    title: 'Performance & Leaderboards',
    description:
      'Review previous scores, inspect question-level accuracy, and monitor steady improvement across quizzes and coding challenges.',
    icon: TrendingUp,
    accent: '#34d399',
  },
];

const CODING_MODULES = [
  {
    title: 'Module 1 – Basic Programming',
    summary: 'Variables, conditionals, loops, number manipulation, and input/output fundamentals.',
  },
  {
    title: 'Module 2 – Pattern Programs',
    summary: 'Nested loop logic, pyramid structures, numeric grids, and character patterns.',
  },
  {
    title: 'Module 3 – Arrays',
    summary: 'Traversal, searching, sorting, prefix computations, and two-pointer problems.',
  },
  {
    title: 'Module 4 – Strings',
    summary: 'String parsing, frequency counting, palindromes, anagrams, and pattern matching.',
  },
  {
    title: 'Module 5 – Matrix',
    summary: '2D array traversal, transpose, rotation, diagonal sums, and grid algorithms.',
  },
  {
    title: 'Module 6 – Recursion',
    summary: 'Base cases, divide-and-conquer thinking, backtracking basics, and recursive trees.',
  },
  {
    title: 'Module 7 – Data Structures',
    summary: 'Stacks, queues, linked lists, trees, and hash-based problem solving.',
  },
  {
    title: 'Module 8 – Dynamic Programming',
    summary: 'Memoization, tabulation, state transitions, and optimization techniques.',
  },
];

const PREP_TIPS = [
  'Check your registered roll number and browser compatibility before starting a timed quiz or coding exam.',
  'Use Question Banks and Coding Practice modules ahead of scheduled tests to get comfortable with the editor and timer.',
  'Keep a stable internet connection and avoid switching browser tabs or exiting fullscreen during active proctored exams.',
  'Review Previous Scores after each assessment to identify weak topics and strengthen accuracy before your next test.',
];

const FAQS = [
  {
    question: 'How do students create an account or log in?',
    answer:
      'Students can sign in using their registered roll number and password in the portal login card, or register a new student account via the Register page.',
  },
  {
    question: 'What happens if I forget my student password?',
    answer:
      'Click "Forgot password?" on the Student Login form, enter your registered email address to receive an OTP, and set a new password.',
  },
  {
    question: 'What types of assessments are available on the platform?',
    answer:
      'The portal supports MCQ/objective quizzes, live coding examinations, topic-wise coding practice modules, downloadable question banks, and academic workshop/FDP registrations.',
  },
  {
    question: 'How can I contact support or report an exam issue?',
    answer:
      'Visit the Contact page or email sairohit4531@gmail.com with your roll number, subject name, and details of the issue.',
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

  return (
    <PublicPageLayout maxWidth="lg">
      {/* Hero + Direct Portal Access */}
      <Grid container spacing={4} alignItems="center" sx={{ mb: 7 }}>
        <Grid item xs={12} md={6}>
          <Chip
            icon={<GraduationCap size={16} />}
            label="Online Examination & Coding Practice Portal"
            sx={{
              mb: 2.5,
              px: 1,
              fontWeight: 700,
              fontSize: '0.78rem',
              bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
              color: isDark ? '#2affff' : '#2563eb',
              border: `1px solid ${isDark ? 'rgba(42,255,255,0.25)' : 'rgba(37,99,235,0.2)'}`,
            }}
          />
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
            Practice Smarter.{' '}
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
              Excel in Every Exam.
            </Box>
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
              lineHeight: 1.75,
              mb: 3.5,
              fontSize: '1.03rem',
            }}
          >
            A unified academic assessment platform built for students and faculty to conduct secure
            online quizzes, practice structured programming modules, browse curated question banks,
            and track exam performance in real time.
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 3 }}>
            {isAuthenticated && student ? (
              <Button
                component={Link}
                to={student.isMaster ? '/student/master-dashboard' : '/student/dashboard'}
                variant="contained"
                size="large"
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
                Go to Dashboard ({student.fullName || student.rollNumber})
              </Button>
            ) : (
              <Button
                component={Link}
                to="/student/register"
                variant="contained"
                size="large"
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
                Create Student Account
              </Button>
            )}
            <Button
              component={Link}
              to="/about"
              variant="outlined"
              size="large"
              sx={{
                borderRadius: '14px',
                px: 3,
                py: 1.4,
                fontWeight: 700,
                textTransform: 'none',
                borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)',
                color: isDark ? '#e2e8f0' : '#0f172a',
              }}
            >
              Explore Platform Guide
            </Button>
          </Stack>

          <Stack direction="row" spacing={2.5} flexWrap="wrap" useFlexGap>
            {['Instant Quiz Scoring', '8 Coding Modules', 'PDF Question Banks'].map((item) => (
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

      {/* Optional AdSense Display Slot (renders when VITE_ADSENSE_BANNER_SLOT is set) */}
      <AdBanner />

      {/* Core Platform Features */}
      <Box component="section" sx={{ mb: 7 }}>
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
            Everything You Need for Online Assessments
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)' }}
          >
            Designed to streamline academic examinations, technical coding labs, and self-paced exam preparation.
          </Typography>
        </Box>

        <Grid container spacing={2.5}>
          {PLATFORM_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Grid item xs={12} sm={6} key={feature.title}>
                <Card sx={{ ...cardSurface, height: '100%' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box
                      sx={{
                        width: 46,
                        height: 46,
                        borderRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mb: 2,
                        bgcolor: `${feature.accent}18`,
                        border: `1px solid ${feature.accent}40`,
                        color: isDark ? feature.accent : '#2563eb',
                      }}
                    >
                      <Icon size={22} />
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                      {feature.title}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.7)',
                        lineHeight: 1.7,
                      }}
                    >
                      {feature.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Coding Practice Curriculum */}
      <Box component="section" sx={{ mb: 7 }}>
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
            Structured Coding Practice Curriculum
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)' }}
          >
            Build algorithmic problem-solving confidence step by step across eight progressive coding modules.
          </Typography>
        </Box>

        <Grid container spacing={2}>
          {CODING_MODULES.map((mod) => (
            <Grid item xs={12} sm={6} md={3} key={mod.title}>
              <Paper sx={{ ...cardSurface, p: 2.5, height: '100%' }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 800,
                    mb: 1,
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                >
                  {mod.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.7)',
                    lineHeight: 1.6,
                    fontSize: '0.86rem',
                  }}
                >
                  {mod.summary}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Exam Preparation Guidelines */}
      <Box component="section" sx={{ mb: 7 }}>
        <Paper sx={{ ...cardSurface, p: { xs: 3, md: 4 } }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2.5 }}>
            <ShieldCheck size={24} color={isDark ? '#2affff' : '#2563eb'} />
            <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
              Student Exam Guidelines & Best Practices
            </Typography>
          </Stack>
          <Grid container spacing={2}>
            {PREP_TIPS.map((tip, index) => (
              <Grid item xs={12} md={6} key={index}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <Box
                    sx={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      bgcolor: isDark ? 'rgba(42,255,255,0.14)' : 'rgba(37,99,235,0.1)',
                      color: isDark ? '#2affff' : '#2563eb',
                      mt: 0.2,
                    }}
                  >
                    {index + 1}
                  </Box>
                  <Typography
                    variant="body2"
                    sx={{
                      color: isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)',
                      lineHeight: 1.7,
                    }}
                  >
                    {tip}
                  </Typography>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Paper>
      </Box>

      {/* Frequently Asked Questions */}
      <Box component="section" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 3 }}>
          <HelpCircle size={24} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900 }}>
            Frequently Asked Questions
          </Typography>
        </Stack>
        <Grid container spacing={2.5}>
          {FAQS.map((faq) => (
            <Grid item xs={12} md={6} key={faq.question}>
              <Paper sx={{ ...cardSurface, p: 3, height: '100%' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>
                  {faq.question}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.7)',
                    lineHeight: 1.7,
                  }}
                >
                  {faq.answer}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>
    </PublicPageLayout>
  );
}
