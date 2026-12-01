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
  ArrowDown,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  FileCheck2,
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
    title: 'Scheduled Quizzes',
    description:
      'Attempt timed department-wise and subject-wise MCQ and fill-in-the-blank assessments with instant scoring and answer reviews.',
    icon: FileCheck2,
    accent: '#2affff',
  },
  {
    title: 'Coding Assessments',
    description:
      'Write, compile, and run solutions in C, C++, Java, Python, and JavaScript against visible and hidden test cases.',
    icon: Code2,
    accent: '#818cf8',
  },
  {
    title: 'PDF Question Banks',
    description:
      'Browse study PDFs and question banks organized by department, academic year, semester, and subject.',
    icon: BookOpen,
    accent: '#f472b6',
  },
  {
    title: 'Score Analytics',
    description:
      'Inspect previous exam scores, question-level accuracy, and coding submission progress in one dashboard.',
    icon: TrendingUp,
    accent: '#34d399',
  },
];

const LANGUAGE_TRACKS = [
  {
    title: 'Java Learning Track',
    badge: 'OOP & Collections',
    icon: Layers,
    summary:
      'Core Java concepts used in university assessments and technical coding rounds, including OOP design and standard I/O.',
    topics: [
      'Primitives, control flow, arrays, and String / StringBuilder handling',
      'Classes, inheritance, interfaces, polymorphism, and exceptions',
      'Collections Framework (ArrayList, HashMap, HashSet, Stack, Queue)',
      'Standard stdin/stdout evaluation using Scanner and BufferedReader',
    ],
  },
  {
    title: 'Python Learning Track',
    badge: 'DSA & ML Labs',
    icon: Terminal,
    summary:
      'Clean, concise Python problem solving for algorithmic coding tests as well as scientific and machine-learning lab evaluations.',
    topics: [
      'Control flow, functions, list comprehensions, and string slicing',
      'Lists, tuples, dictionaries, and sets for fast lookup and aggregation',
      'Sorting, searching, recursion, and dynamic programming patterns',
      'Standard input parsing (input(), sys.stdin) and lab evaluation metrics',
    ],
  },
];

const CS_SUBJECTS = [
  {
    title: 'Programming in C & C++',
    detail: 'Pointers, memory concepts, structures, STL containers, and complexity basics.',
  },
  {
    title: 'Data Structures & Algorithms',
    detail: 'Arrays, strings, matrices, recursion, linked lists, trees, and dynamic programming.',
  },
  {
    title: 'Database Management Systems',
    detail: 'Relational schemas, SQL queries, joins, indexing, normalization, and transactions.',
  },
  {
    title: 'Operating Systems & Networks',
    detail: 'Scheduling, deadlocks, memory management, TCP/IP, HTTP, and DNS fundamentals.',
  },
  {
    title: 'Object-Oriented Design',
    detail: 'Encapsulation, abstraction, inheritance, interfaces, and modular software design.',
  },
  {
    title: 'Machine Learning & AI Labs',
    detail: 'Supervised/unsupervised workflows, evaluation metrics, and practical lab coding tasks.',
  },
];

const CODING_MODULES = [
  'Module 1 – Basic Programming',
  'Module 2 – Pattern Programs',
  'Module 3 – Arrays',
  'Module 4 – Strings',
  'Module 5 – Matrix',
  'Module 6 – Recursion',
  'Module 7 – Data Structures',
  'Module 8 – Dynamic Programming',
];

const PREP_TIPS = [
  'Confirm your roll number, department, year, and semester before starting a scheduled quiz or coding exam.',
  'Use Question Banks and Coding Practice modules ahead of assessments to get comfortable with the editor and timer.',
  'Keep a stable internet connection and remain in fullscreen without switching tabs during proctored exams.',
  'Review Previous Scores after each test to check correct answers and strengthen weaker topics.',
];

const FAQS = [
  {
    question: 'How do students create an account or sign in?',
    answer:
      'Use the login card on this page with your roll number and password, or click Register inside the card to create a new student account.',
  },
  {
    question: 'What happens if I forget my student password?',
    answer:
      'Click "Forgot password?" on the Student Login form, enter your registered email to receive an OTP, and set a new password.',
  },
  {
    question: 'Which programming languages are supported in coding labs?',
    answer:
      'The coding environment supports Python, Java, C, C++, and JavaScript with automated test-case evaluation.',
  },
  {
    question: 'How can I contact support or report an exam issue?',
    answer:
      'Visit the Contact page or email sairohit4531@gmail.com with your roll number, subject name, and issue details.',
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
      {/* Hero + Direct Login Card */}
      <Grid container spacing={4} alignItems="center" sx={{ mb: 7 }}>
        <Grid item xs={12} md={6}>
          <Typography
            variant="overline"
            sx={{
              display: 'block',
              mb: 1.5,
              fontWeight: 800,
              letterSpacing: 2,
              color: isDark ? '#2affff' : '#2563eb',
            }}
          >
            Academic Quizzes &amp; Coding Labs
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
            Conduct timed quizzes, practice Java, Python, C, and C++ coding problems, explore
            department question banks, and track exam performance in one place.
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
                Open Dashboard ({student.fullName || student.rollNumber})
              </Button>
            ) : (
              <Button
                href="#learning-guides"
                variant="outlined"
                size="large"
                endIcon={<ArrowDown size={17} />}
                sx={{
                  borderRadius: '14px',
                  px: 3,
                  py: 1.3,
                  fontWeight: 700,
                  textTransform: 'none',
                  borderColor: isDark ? 'rgba(42,255,255,0.35)' : 'rgba(37,99,235,0.35)',
                  color: isDark ? '#2affff' : '#2563eb',
                }}
              >
                Explore Study Guides
              </Button>
            )}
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
      <Box id="learning-guides" component="section" sx={{ mb: 7, scrollMarginTop: '96px' }}>
        <Box sx={{ mb: 3.5 }}>
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900, mb: 1 }}>
            Java &amp; Python Learning Guides
          </Typography>
          <Typography
            variant="body1"
            sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)' }}
          >
            Core programming concepts practiced across interactive coding modules and lab exams.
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

      {/* Computer Science Subjects & 8-Module Coding Curriculum */}
      <Box component="section" sx={{ mb: 7 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1 }}>
          <Cpu size={24} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h4" component="h2" sx={{ fontWeight: 900 }}>
            Computer Science Subjects &amp; Coding Modules
          </Typography>
        </Stack>
        <Typography
          variant="body1"
          sx={{ color: isDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)', mb: 3.5 }}
        >
          Key academic domains and eight progressive programming modules covered in student assessments.
        </Typography>

        <Grid container spacing={2} sx={{ mb: 3 }}>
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

        <Paper sx={{ ...cardSurface, p: 2.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>
            Coding Practice Curriculum (Modules 1–8)
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {CODING_MODULES.map((mod) => (
              <Chip
                key={mod}
                label={mod}
                size="small"
                sx={{
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  bgcolor: isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.08)',
                  color: isDark ? '#2affff' : '#2563eb',
                  border: `1px solid ${isDark ? 'rgba(42,255,255,0.2)' : 'rgba(37,99,235,0.18)'}`,
                }}
              />
            ))}
          </Stack>
        </Paper>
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
