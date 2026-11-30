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
  Cpu,
  FileCheck2,
  GraduationCap,
  HelpCircle,
  Layers,
  ShieldCheck,
  Terminal,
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
      'Attempt timed department-wise and subject-wise objective assessments (MCQ and fill-in-the-blank) with instant scoring and detailed question reviews.',
    icon: FileCheck2,
    accent: '#2affff',
  },
  {
    title: 'Interactive Coding Labs',
    description:
      'Write, compile, and test programming solutions directly in the browser across C, C++, Java, Python, and JavaScript with automated test-case checks.',
    icon: Code2,
    accent: '#818cf8',
  },
  {
    title: 'Question Banks & Study PDFs',
    description:
      'Browse academic question banks organized by department, year, semester, and subject for structured pre-exam revision.',
    icon: BookOpen,
    accent: '#f472b6',
  },
  {
    title: 'Performance & Analytics',
    description:
      'Review previous scores, inspect question-level accuracy, and monitor improvement across quizzes, coding practice, and lab evaluations.',
    icon: TrendingUp,
    accent: '#34d399',
  },
];

const LANGUAGE_TRACKS = [
  {
    title: 'Java Learning Track',
    badge: 'Object-Oriented & DSA',
    icon: Layers,
    summary:
      'Master core Java concepts used in university assessments and technical coding rounds, including OOP principles, standard input handling, and collection utilities.',
    topics: [
      'Data types, loops, arrays, and String / StringBuilder manipulation',
      'Classes, inheritance, interfaces, polymorphism, and exception handling',
      'Collections Framework (ArrayList, HashMap, HashSet, Stack, Queue)',
      'Standard stdin/stdout coding with Scanner and BufferedReader in lab exams',
    ],
  },
  {
    title: 'Python Learning Track',
    badge: 'Problem Solving & ML Labs',
    icon: Terminal,
    summary:
      'Build clean, readable Python solutions for algorithmic problem solving as well as scientific and machine-learning lab evaluations.',
    topics: [
      'Control flow, functions, list comprehensions, and string slicing',
      'Built-in structures: lists, tuples, dictionaries, and sets',
      'Recursion, sorting, searching, and dynamic programming patterns',
      'Standard input parsing (input(), sys.stdin) and quantitative data-science workflows',
    ],
  },
];

const CS_SUBJECTS = [
  {
    title: 'Programming in C & C++',
    detail: 'Pointers, memory concepts, structures, STL containers, and algorithmic complexity.',
  },
  {
    title: 'Data Structures & Algorithms',
    detail: 'Linked lists, stacks, queues, trees, recursion, greedy methods, and dynamic programming.',
  },
  {
    title: 'Database Management Systems',
    detail: 'Relational schemas, SQL queries, joins, indexing, normalization, and transactions.',
  },
  {
    title: 'Operating Systems & Networks',
    detail: 'Process scheduling, deadlocks, memory management, TCP/IP, HTTP, and DNS fundamentals.',
  },
  {
    title: 'Object-Oriented Design',
    detail: 'Encapsulation, abstraction, inheritance, interfaces, and modular software structure.',
  },
  {
    title: 'Machine Learning & AI Labs',
    detail: 'Supervised/unsupervised workflows, evaluation metrics, and practical lab coding tasks.',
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
  'Verify your registered roll number, department, year, and semester before starting a scheduled quiz or coding assessment.',
  'Practice with Question Banks and Modules 1–8 beforehand to get comfortable with the code editor, test-case format, and time limits.',
  'Maintain a stable network connection and keep your exam window in fullscreen mode without switching tabs during proctored assessments.',
  'Review Previous Scores after evaluations to inspect correct answers and target specific Computer Science topics for revision.',
];

const FAQS = [
  {
    question: 'How do students create an account or sign in?',
    answer:
      'Students can sign in using their registered roll number and password in the portal login card, or register a new student account via the Register page.',
  },
  {
    question: 'What happens if I forget my student password?',
    answer:
      'Click "Forgot password?" on the Student Login form, enter your registered email address to receive an OTP, and set a new password.',
  },
  {
    question: 'Which programming languages are supported in coding practice and exams?',
    answer:
      'The coding environment supports Python, Java, C, C++, and JavaScript, along with structured visible and hidden test-case evaluation.',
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
      {/* Hero + Direct Student & Admin Login Access */}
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
            An academic examination and technical learning portal designed for Computer Science
            students and faculty. Conduct timed quizzes, practice Java, Python, C, and C++ coding
            problems, explore question banks, and review performance analytics in one place.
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
              About the Platform
            </Button>
          </Stack>

          <Stack direction="row" spacing={2.5} flexWrap="wrap" useFlexGap>
            {['Instant Quiz Scoring', 'Java & Python Labs', 'PDF Question Banks'].map((item) => (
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

      {/* Core Platform Facilities */}
      <Box component="section" sx={{ mb: 7 }}>
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
            Quiz, Practice &amp; Assessment Facilities
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)' }}
          >
            Built to support structured academic quizzes, hands-on programming tests, and self-paced revision.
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

      {/* Approved & Configured Ad Placement (hidden until VITE_ADSENSE_APPROVED=true) */}
      <AdBanner />

      {/* Java & Python Learning Tracks */}
      <Box component="section" sx={{ mb: 7 }}>
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
            Java &amp; Python Learning Guides
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)' }}
          >
            Core programming concepts practiced in the portal&apos;s interactive coding modules and lab exams.
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {LANGUAGE_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <Grid item xs={12} md={6} key={track.title}>
                <Paper sx={{ ...cardSurface, p: 3.5, height: '100%' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                    <Stack direction="row" spacing={1.2} alignItems="center">
                      <Icon size={22} color={isDark ? '#2affff' : '#2563eb'} />
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        {track.title}
                      </Typography>
                    </Stack>
                    <Chip
                      label={track.badge}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        bgcolor: isDark ? 'rgba(99,102,241,0.16)' : 'rgba(37,99,235,0.08)',
                        color: isDark ? '#a5b4fc' : '#2563eb',
                      }}
                    />
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{
                      color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
                      lineHeight: 1.7,
                      mb: 2,
                    }}
                  >
                    {track.summary}
                  </Typography>
                  <Stack spacing={1}>
                    {track.topics.map((topic) => (
                      <Stack key={topic} direction="row" spacing={1} alignItems="flex-start">
                        <CheckCircle2
                          size={15}
                          color={isDark ? '#34d399' : '#16a34a'}
                          style={{ marginTop: 3, flexShrink: 0 }}
                        />
                        <Typography
                          variant="body2"
                          sx={{
                            color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.7)',
                            lineHeight: 1.55,
                          }}
                        >
                          {topic}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* Computer Science Subjects Overview */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1 }}>
          <Cpu size={24} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900 }}>
            Computer Science Subject Areas
          </Typography>
        </Stack>
        <Typography
          variant="body1"
          sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)', mb: 3.5 }}
        >
          Key subject domains covered across departmental quizzes, coding evaluations, and downloadable question banks.
        </Typography>

        <Grid container spacing={2}>
          {CS_SUBJECTS.map((subj) => (
            <Grid item xs={12} sm={6} md={4} key={subj.title}>
              <Paper sx={{ ...cardSurface, p: 2.5, height: '100%' }}>
                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 800, mb: 0.8, color: isDark ? '#fff' : '#0f172a' }}
                >
                  {subj.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.7)',
                    lineHeight: 1.65,
                  }}
                >
                  {subj.detail}
                </Typography>
              </Paper>
            </Grid>
          ))}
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
              Examination Preparation Guidelines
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
