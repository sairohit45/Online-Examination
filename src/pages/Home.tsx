import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Grid,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  GitBranch,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import CampusBackgroundVideo from '@/components/CampusBackgroundVideo';
import { learningAPI, LearningSubjectSummary } from '@/lib/learning-api';
import { assistantAPI } from '@/lib/assistant-api';
import { SUBJECT_PAGES } from '@/data/subjectCatalog';
import { useThemeContext } from '@/context/ThemeContext';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import {
  CANONICAL_ORIGIN,
  SITE_NAME,
  SUPPORT_EMAIL,
  SUPPORT_PHONE,
} from '@/config/siteConfig';

const PROGRAMMING_TUTORIAL_CARDS = [
  {
    id: 'c',
    title: 'C Programming',
    description:
      'Master procedural logic, pointers, dynamic heap allocation, structs, and low-level file operations.',
    highlights: ['Pointers & Memory', 'Structures & Files'],
    to: '/programming?lang=c',
    altSubjectSlug: '/learning/subject/programming-for-problem-solving',
    icon: Terminal,
  },
  {
    id: 'cpp',
    title: 'C++ Programming',
    description:
      'Learn modern object-oriented design, classes, inheritance, templates, and STL competitive containers.',
    highlights: ['OOP & Templates', 'STL Vector & Map'],
    to: '/programming?lang=cpp',
    altSubjectSlug: '/subjects/cpp-programming',
    icon: Code2,
  },
  {
    id: 'java',
    title: 'Java Programming',
    description:
      'Build strongly typed applications with JVM architecture, interfaces, collections, multithreading, and JDBC.',
    highlights: ['Collections Framework', 'Threads & JDBC'],
    to: '/programming?lang=java',
    altSubjectSlug: '/learning/subject/object-oriented-programming-java',
    icon: Cpu,
  },
  {
    id: 'python',
    title: 'Python Programming',
    description:
      'Write clean Python code with lists, dictionaries, modules, NumPy arrays, and automation workflows.',
    highlights: ['Data Structures', 'Modules & Plotting'],
    to: '/programming?lang=python',
    altSubjectSlug: '/learning/subject/python-programming',
    icon: Sparkles,
  },
  {
    id: 'dsa',
    title: 'Data Structures and Algorithms',
    description:
      'Solve problems with stacks, queues, trees, heaps, graph traversals, hashing, greedy, and DP patterns.',
    highlights: ['Trees & Graphs', 'Complexity Bounds'],
    to: '/learning/subject/data-structures',
    altSubjectSlug: '/subjects/dsa',
    icon: Boxes,
  },
  {
    id: 'devops',
    title: 'DevOps',
    description:
      'Automate software delivery with Git workflows, Jenkins CI/CD pipelines, Docker, Kubernetes, and testing.',
    highlights: ['Git & Jenkins CI', 'Docker & Selenium'],
    to: '/learning/subject/devops',
    altSubjectSlug: '/learning/labs/devops-lab',
    icon: GitBranch,
  },
];

type RoadmapLevel = 'Beginner' | 'Intermediate' | 'Advanced';

interface RoadmapConfig {
  id: string;
  title: string;
  tagline: string;
  to: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  levels: Record<RoadmapLevel, string[]>;
}

const LEARNING_ROADMAPS: RoadmapConfig[] = [
  {
    id: 'c-roadmap',
    title: 'C Programming Roadmap',
    tagline: 'Memory-first systems foundation from syntax to pointers and file I/O.',
    to: '/programming?lang=c',
    icon: Terminal,
    levels: {
      Beginner: [
        'Variables, data types, operators & precedence rules',
        'Conditionals (if/switch) and loop control flow',
        '1D/2D arrays, functions & recursion basics',
      ],
      Intermediate: [
        'Pointer arithmetic, call-by-reference & array decay',
        'Null-terminated strings and dynamic malloc/calloc/free',
        'Structures, unions, typedef and enum design',
      ],
      Advanced: [
        'Self-referential structs & function pointers',
        'Binary file I/O, fseek/ftell and command-line arguments',
        'Preprocessor macros, header guards & bit manipulation',
      ],
    },
  },
  {
    id: 'cpp-roadmap',
    title: 'C++ Programming Roadmap',
    tagline: 'Object-oriented problem solving and high-speed STL mastery.',
    to: '/programming?lang=cpp',
    icon: Code2,
    levels: {
      Beginner: [
        'References, namespaces, function overloading & streams',
        'Classes, objects, constructors & destructors',
        'Basic vector, string and pair usage',
      ],
      Intermediate: [
        'Inheritance, virtual functions & runtime polymorphism',
        'Operator overloading, friend functions & exceptions',
        'STL containers: set, map, unordered_map, priority_queue',
      ],
      Advanced: [
        'Function & class templates with generic comparators',
        'Move semantics, smart pointers & lambda expressions',
        'Competitive problem solving with STL algorithms library',
      ],
    },
  },
  {
    id: 'java-roadmap',
    title: 'Java Roadmap',
    tagline: 'Enterprise object-oriented architecture, Collections, and concurrency.',
    to: '/learning/subject/object-oriented-programming-java',
    icon: Cpu,
    levels: {
      Beginner: [
        'JDK/JVM setup, primitives, arrays & StringBuilder',
        'Classes, constructors, static/this/super keywords',
        'Packages, access modifiers & scanner I/O',
      ],
      Intermediate: [
        'Abstract classes, interfaces, polymorphism & custom exceptions',
        'Collections Framework: List, Set, Map, Iterator & Generics',
        'File streams and functional lambdas with java.io / java.util',
      ],
      Advanced: [
        'Multithreading lifecycle, synchronization & wait/notify ITC',
        'JDBC database connectivity & Swing MVC event handling',
        'Concurrency utilities, design patterns & clean architecture',
      ],
    },
  },
  {
    id: 'python-roadmap',
    title: 'Python Roadmap',
    tagline: 'Rapid scripting, clean Pythonic idioms, and data/ML readiness.',
    to: '/learning/subject/python-programming',
    icon: Sparkles,
    levels: {
      Beginner: [
        'Variables, boolean logic, indentation & formatted I/O',
        'While/for loops, functions, arguments & recursion',
        'Strings, slicing & basic exception handling',
      ],
      Intermediate: [
        'Lists, comprehensions, tuples, dicts & hash sets',
        'Custom modules, packages, file processing & regex (re)',
        'OOP classes, decorators & iterators/generators',
      ],
      Advanced: [
        'Tkinter GUI components and Matplotlib visualization',
        'NumPy vectorization, Pandas DataFrames & Scikit-Learn flows',
        'Testing, virtual environments & clean API scripting',
      ],
    },
  },
  {
    id: 'dsa-roadmap',
    title: 'DSA Roadmap',
    tagline: 'Algorithmic efficiency and problem-solving patterns for exams & interviews.',
    to: '/learning/subject/data-structures',
    icon: Boxes,
    levels: {
      Beginner: [
        'Asymptotic Big-O, Theta & Omega time/space analysis',
        'Arrays, linear/binary search & basic sorting algorithms',
        'Singly, doubly & circular linked lists',
      ],
      Intermediate: [
        'Stacks (infix-postfix, recursion) & circular queues',
        'Binary trees, BST traversals, heaps & hashing collisions',
        'Divide-and-Conquer (Merge Sort, Quick Sort) & Greedy algorithms',
      ],
      Advanced: [
        'AVL & B-Tree balancing, BFS/DFS & Dijkstra shortest paths',
        'Dynamic Programming (Knapsack, LCS, matrix chain)',
        'Backtracking, Branch & Bound and NP-Completeness theory',
      ],
    },
  },
  {
    id: 'devops-roadmap',
    title: 'DevOps Roadmap',
    tagline: 'Modern version control, automated CI/CD builds, containers & deployment.',
    to: '/learning/subject/devops',
    icon: GitBranch,
    levels: {
      Beginner: [
        'Agile vs Waterfall lifecycle, Scrum & Kanban workflows',
        'Git fundamentals: init, commit, branching, merge & pull requests',
        'Linux shell basics and collaborative GitHub/GitLab repositories',
      ],
      Intermediate: [
        'Continuous Integration concepts and Jenkins build pipelines',
        'Automated unit/integration testing & Selenium UI checks',
        'Build artifacts, release management & delivery bottlenecks',
      ],
      Advanced: [
        'Docker containers, multi-stage builds & Compose orchestration',
        'Kubernetes pods/services and Infrastructure-as-Code (Ansible/Puppet)',
        'Microservices resilience, database migrations & production monitoring',
      ],
    },
  },
];

const ENQUIRY_TOPICS = [
  'Learning Content & Subject Syllabus Inquiry',
  'Student Account or Examination Support',
  'Programming / Coding Lab Environment',
  'AI Learning Assistant Feedback',
  'General Portal Enquiry',
];

interface NormalizedSubjectCard {
  slug: string;
  title: string;
  description: string;
  category: string;
  to: string;
  topicCount?: number;
}

export default function Home() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const isDark = tokens.isDark;
  const { isAuthenticated, student } = useStudentAuth();

  // Live Subjects State (API with graceful static fallback)
  const [subjects, setSubjects] = useState<NormalizedSubjectCard[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [subjectSearch, setSubjectSearch] = useState('');

  // Per-roadmap active level state
  const [roadmapLevels, setRoadmapLevels] = useState<Record<string, RoadmapLevel>>({});

  // Contact Enquiry Form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState(ENQUIRY_TOPICS[0]);
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [sendingEnquiry, setSendingEnquiry] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingSubjects(true);

    const staticFallback: NormalizedSubjectCard[] = SUBJECT_PAGES.map((s) => ({
      slug: s.slug,
      title: s.title,
      description: s.introduction,
      category: s.track || 'Computer Science',
      to: `/subjects/${s.slug}`,
      topicCount: s.topics?.length || 5,
    }));

    learningAPI
      .getSubjects({ limit: 160 })
      .then((res) => {
        if (!active) return;
        const rows: LearningSubjectSummary[] = Array.isArray(res?.items) ? res.items : [];
        if (rows.length > 0) {
          setSubjects(
            rows.map((item) => ({
              slug: item.slug,
              title: item.title,
              description:
                item.introduction ||
                `Complete unit-wise explanations, worked examples, practice questions, and assessments for ${item.title}.`,
              category: item.browse_category,
              to: `/learning/subject/${item.slug}`,
              topicCount: item.topic_count || 0,
            }))
          );
        } else {
          setSubjects(staticFallback);
        }
      })
      .catch(() => {
        if (active) setSubjects(staticFallback);
      })
      .finally(() => {
        if (active) setLoadingSubjects(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }, [subjects, subjectSearch]);

  const displayedSubjects = showAllSubjects ? filteredSubjects : filteredSubjects.slice(0, 5);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactStatus(null);
    if (contactName.trim().length < 2) {
      setContactStatus({ type: 'error', text: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactStatus({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (contactMessage.trim().length < 10) {
      setContactStatus({ type: 'error', text: 'Please write an enquiry message of at least 10 characters.' });
      return;
    }

    setSendingEnquiry(true);
    const res = await assistantAPI.submitContactEnquiry({
      name: contactName.trim(),
      email: contactEmail.trim(),
      topic: contactTopic,
      subject: `${contactTopic} — Homepage Enquiry`,
      message: contactMessage.trim(),
    });
    setSendingEnquiry(false);

    if (res.error) {
      setContactStatus({
        type: 'error',
        text: `${res.message} You can also email us directly at ${SUPPORT_EMAIL}.`,
      });
      return;
    }

    setContactStatus({
      type: 'success',
      text: res.message || 'Thank you! Your enquiry has been sent to our support team.',
    });
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${CANONICAL_ORIGIN}/`,
      description:
        'GNITS Learning Portal & Online Examination Platform with subject tutorials, programming tracks, roadmaps, and AI study assistant.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: SITE_NAME,
      url: `${CANONICAL_ORIGIN}/`,
      email: SUPPORT_EMAIL,
    },
  ];

  /* Top Campus Video Showcase Strip + Welcome Hero Below (matches reference layout) */
  const videoHero = (
    <Box id="home-hero" component="section" sx={{ width: '100%', overflow: 'hidden' }}>
      {/* Dedicated Uncropped 16:9 Campus Video Banner right below Header */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          background: 'linear-gradient(180deg, #050d1e 0%, #071329 100%)',
          borderBottom: '1px solid rgba(56, 189, 248, 0.22)',
          py: { xs: 0, md: 1.75 },
          px: { xs: 0, md: 2 },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 920,
            aspectRatio: '16 / 9',
            mx: 'auto',
            overflow: 'hidden',
            borderRadius: { xs: 0, md: '16px' },
            border: { xs: 'none', md: '1px solid rgba(56, 189, 248, 0.25)' },
            boxShadow: { xs: 'none', md: '0 20px 50px rgba(2, 6, 23, 0.65)' },
          }}
        >
          <CampusBackgroundVideo variant="showcase" opacity={1} />
        </Box>
      </Box>

      {/* Hero Section Underneath Campus Video */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #071329 0%, #0f2952 55%, #0b1830 100%)',
          color: '#ffffff',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, py: { xs: 5, md: 7.5 } }}>
        <Grid container spacing={{ xs: 4, md: 5 }} alignItems="center">
          <Grid item xs={12} md={7}>
            <Chip
              icon={<GraduationCap size={15} color="#7dd3fc" />}
              label="GNITS Quiz & Exams • Official Learning Hub"
              sx={{
                mb: 2.25,
                px: 0.75,
                fontWeight: 800,
                bgcolor: 'rgba(56, 189, 248, 0.16)',
                color: '#e0f2fe',
                border: '1px solid rgba(125, 211, 252, 0.35)',
              }}
            />

            <Typography
              variant="h1"
              sx={{
                fontWeight: 900,
                letterSpacing: '-0.03em',
                lineHeight: 1.08,
                mb: 2,
                fontSize: { xs: '2.1rem', sm: '2.75rem', md: '3.35rem' },
                color: '#ffffff',
              }}
            >
              Welcome to GNITS Learning Portal
            </Typography>

            <Typography
              variant="h5"
              sx={{
                color: '#bae6fd',
                fontWeight: 600,
                lineHeight: 1.5,
                mb: 3.75,
                fontSize: { xs: '1.08rem', md: '1.3rem' },
              }}
            >
              Learn, Practice, Explore and Build Your Future
            </Typography>

            <Stack direction="row" spacing={1.75} flexWrap="wrap" useFlexGap sx={{ mb: 4 }}>
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={18} />}
                onClick={() => document.getElementById('subject-learning')?.scrollIntoView({ behavior: 'smooth' })}
                sx={{
                  borderRadius: '14px',
                  px: 3.5,
                  py: 1.4,
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  textTransform: 'none',
                  color: '#ffffff',
                  boxShadow: '0 10px 28px rgba(37, 99, 235, 0.38)',
                }}
              >
                Explore Subjects
              </Button>

              <Button
                component={Link}
                to="/learning"
                variant="outlined"
                size="large"
                startIcon={<BookOpen size={18} />}
                sx={{
                  borderRadius: '14px',
                  px: 3.25,
                  py: 1.4,
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  textTransform: 'none',
                  borderWidth: '1.5px',
                  borderColor: 'rgba(255,255,255,0.6)',
                  color: '#ffffff',
                  bgcolor: 'rgba(255,255,255,0.06)',
                  '&:hover': {
                    borderColor: '#7dd3fc',
                    bgcolor: 'rgba(56, 189, 248, 0.14)',
                  },
                }}
              >
                Start Learning
              </Button>
            </Stack>

            <Grid container spacing={1.5} sx={{ maxWidth: 560 }}>
              {[
                `${subjects.length || 143} Unified Subjects`,
                '6 Interactive Roadmaps',
                'Live Code Labs & Assessments',
                '24×7 AI Study Companion',
              ].map((badge) => (
                <Grid item xs={12} sm={6} key={badge}>
                  <Stack direction="row" spacing={0.9} alignItems="center">
                    <CheckCircle2 size={16} color="#38bdf8" style={{ flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: 'rgba(241, 245, 249, 0.94)', fontWeight: 700 }}>
                      {badge}
                    </Typography>
                  </Stack>
                </Grid>
              ))}
            </Grid>
          </Grid>

          <Grid item xs={12} md={5}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.75, md: 3.25 },
                borderRadius: '22px',
                bgcolor: 'rgba(11, 22, 46, 0.78)',
                backdropFilter: 'blur(14px)',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                boxShadow: '0 24px 60px rgba(2, 6, 23, 0.45)',
                color: '#ffffff',
              }}
            >
              <Typography
                variant="overline"
                sx={{ color: '#7dd3fc', fontWeight: 800, letterSpacing: 1.5, display: 'block', mb: 0.75 }}
              >
                QUICK SYLLABUS FINDER
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.75, color: '#ffffff', lineHeight: 1.3 }}>
                Jump directly into unit explanations, diagrams &amp; practice tests
              </Typography>

              <TextField
                fullWidth
                size="small"
                placeholder="Search C, Java, DBMS, DSA, OS, DevOps..."
                value={subjectSearch}
                onChange={(e) => {
                  setSubjectSearch(e.target.value);
                  if (e.target.value.trim()) setShowAllSubjects(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    document.getElementById('subject-learning')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search size={16} color="#7dd3fc" />
                    </InputAdornment>
                  ),
                  sx: {
                    borderRadius: '12px',
                    bgcolor: 'rgba(255,255,255,0.08)',
                    color: '#ffffff',
                    '& fieldset': { borderColor: 'rgba(125,211,252,0.28)' },
                    '&:hover fieldset': { borderColor: '#7dd3fc' },
                    '& input::placeholder': { color: 'rgba(226,232,240,0.68)', opacity: 1 },
                  },
                }}
                sx={{ mb: 2 }}
              />

              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, display: 'block', mb: 1 }}>
                Popular Study Topics:
              </Typography>
              <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap sx={{ mb: 2.5 }}>
                {['Data Structures', 'DBMS', 'Operating Systems', 'Python', 'DevOps'].map((topicTag) => (
                  <Chip
                    key={topicTag}
                    component={Link}
                    to={`/learning/search?q=${encodeURIComponent(topicTag)}`}
                    label={topicTag}
                    size="small"
                    clickable
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.73rem',
                      bgcolor: 'rgba(56, 189, 248, 0.14)',
                      color: '#e0f2fe',
                      border: '1px solid rgba(56, 189, 248, 0.28)',
                      '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.26)' },
                    }}
                  />
                ))}
              </Stack>

              <Grid container spacing={1.25}>
                {[
                  { val: `${subjects.length || 143}+`, label: 'Subjects' },
                  { val: '550+', label: 'Course Units' },
                  { val: '24×7', label: 'AI Tutor' },
                ].map((stat) => (
                  <Grid item xs={4} key={stat.label}>
                    <Box
                      sx={{
                        p: 1.25,
                        borderRadius: '12px',
                        textAlign: 'center',
                        bgcolor: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#7dd3fc', lineHeight: 1.2 }}>
                        {stat.val}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(226,232,240,0.75)', fontSize: '0.68rem', fontWeight: 600 }}>
                        {stat.label}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Grid>
        </Grid>
      </Container>
      </Box>
    </Box>
  );

  return (
    <PublicPageLayout maxWidth="lg" hero={videoHero}>
      <SeoHead
        title="GNITS Learning Portal — Quiz, Exams, Tutorials & AI Study Assistant"
        description="Welcome to GNITS Learning Portal: Explore C, C++, Java, Python, DSA, DevOps, B.Tech syllabus subjects, learning roadmaps, coding labs, online examinations, and our AI Learning Assistant."
        path="/"
        structuredData={structuredData}
      />

      {/* 3. About Section */}
      <Box id="about" component="section" sx={{ scrollMarginTop: 90, mb: 8 }}>
        <Paper
          sx={{
            ...tokens.cardSx,
            p: { xs: 3, md: 4.5 },
            borderColor: isDark ? 'rgba(56,189,248,0.22)' : 'rgba(15,41,82,0.12)',
          }}
        >
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={7}>
              <Chip
                label="About GNITS Portal"
                size="small"
                sx={{
                  mb: 1.5,
                  fontWeight: 800,
                  bgcolor: isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                  color: tokens.accent,
                }}
              />
              <Typography variant="h3" component="h2" sx={{ fontWeight: 900, mb: 1.5, fontSize: { xs: '1.6rem', md: '2.05rem' } }}>
                Integrated Engineering Learning, Practice &amp; Examination Platform
              </Typography>
              <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.8, mb: 2.5 }}>
                {SITE_NAME} combines freely accessible technical tutorials, unit-wise subject modules, step-by-step
                programming tracks, interactive coding laboratories, and an AI-powered learning assistant alongside our
                secure Student, Faculty, and Admin examination system.
              </Typography>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Button
                  component={Link}
                  to="/about"
                  variant="outlined"
                  endIcon={<ArrowRight size={16} />}
                  sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 800 }}
                >
                  Learn More About Us
                </Button>
                <Button
                  component={Link}
                  to={
                    isAuthenticated && student
                      ? student.isMaster
                        ? '/student/master-dashboard'
                        : '/student/dashboard'
                      : '/student/login'
                  }
                  variant="contained"
                  startIcon={<ShieldCheck size={16} />}
                  sx={{
                    borderRadius: '12px',
                    textTransform: 'none',
                    fontWeight: 800,
                    color: '#ffffff',
                  }}
                >
                  {isAuthenticated ? 'Open Student Portal' : 'Student & Exam Login'}
                </Button>
              </Stack>
            </Grid>

            <Grid item xs={12} md={5}>
              <Stack spacing={1.5}>
                {[
                  { title: 'Structured Syllabus Coverage', detail: 'Subject -> Unit -> Topic guides with solved problems, diagrams & viva prep.' },
                  { title: 'Interactive Code Execution', detail: 'Practice C, C++, Java, Python & ML labs with automated test verification.' },
                  { title: 'AI Learning Companion', detail: 'Instant line-by-line code explanations, MCQs, summaries & 30-day plans.' },
                ].map((item) => (
                  <Box
                    key={item.title}
                    sx={{
                      p: 2,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,41,82,0.08)'}`,
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent, mb: 0.35 }}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.55 }}>
                      {item.detail}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* 4. Programming Tutorials (6 Cards) */}
      <Box id="programming-tutorials" component="section" sx={{ scrollMarginTop: 90, mb: 8 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'flex-end' }}
          spacing={1.5}
          sx={{ mb: 3.5 }}
        >
          <Box>
            <Typography variant="h3" component="h2" sx={{ fontWeight: 900, mb: 0.6, fontSize: { xs: '1.6rem', md: '2rem' } }}>
              Programming Tutorials
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.textSecondary }}>
              Build hands-on mastery across C, C++, Java, Python, Data Structures &amp; DevOps.
            </Typography>
          </Box>
          <Button
            component={Link}
            to="/programming"
            endIcon={<ArrowRight size={16} />}
            sx={{ textTransform: 'none', fontWeight: 800, color: tokens.accent }}
          >
            Browse Programming Lessons
          </Button>
        </Stack>

        <Grid container spacing={2.5}>
          {PROGRAMMING_TUTORIAL_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Grid item xs={12} sm={6} md={4} key={card.id}>
                <Card
                  sx={{
                    ...tokens.cardSx,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      borderColor: tokens.accent,
                      boxShadow: isDark
                        ? '0 14px 32px rgba(42, 255, 255, 0.14)'
                        : '0 16px 34px rgba(15, 41, 82, 0.12)',
                    },
                  }}
                >
                  <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                      <Box
                        sx={{
                          width: 46,
                          height: 46,
                          borderRadius: '14px',
                          bgcolor: isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                          border: `1px solid ${isDark ? 'rgba(42,255,255,0.28)' : 'rgba(37,99,235,0.22)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={22} color={tokens.accent} />
                      </Box>
                      <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap justifyContent="flex-end">
                        {card.highlights.map((tag) => (
                          <Chip
                            key={tag}
                            label={tag}
                            size="small"
                            sx={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                            }}
                          />
                        ))}
                      </Stack>
                    </Stack>

                    <Typography variant="h6" sx={{ fontWeight: 900, mb: 1, color: tokens.textPrimary }}>
                      {card.title}
                    </Typography>

                    <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.68, mb: 2.5, flex: 1 }}>
                      {card.description}
                    </Typography>

                    <Button
                      component={Link}
                      to={card.to}
                      variant="outlined"
                      endIcon={<ArrowRight size={15} />}
                      sx={{
                        alignSelf: 'flex-start',
                        borderRadius: '10px',
                        textTransform: 'none',
                        fontWeight: 800,
                        borderColor: isDark ? 'rgba(42,255,255,0.35)' : 'rgba(15,41,82,0.22)',
                        color: tokens.accent,
                        '&:hover': {
                          borderColor: tokens.accent,
                          bgcolor: isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.06)',
                        },
                      }}
                    >
                      Explore
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* 5. Subject Learning (First 5 Subjects + Show All Subjects) */}
      <Box id="subject-learning" component="section" sx={{ scrollMarginTop: 90, mb: 8 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ md: 'flex-end' }}
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Box>
            <Typography variant="h3" component="h2" sx={{ fontWeight: 900, mb: 0.6, fontSize: { xs: '1.6rem', md: '2rem' } }}>
              Subject Learning
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.textSecondary }}>
              Explore unit-wise study notes, worked examples, MCQs, and labs across all available portal subjects.
            </Typography>
          </Box>

          <TextField
            size="small"
            placeholder="Filter subjects..."
            value={subjectSearch}
            onChange={(e) => {
              setSubjectSearch(e.target.value);
              if (e.target.value.trim()) setShowAllSubjects(true);
            }}
            sx={{ minWidth: { xs: '100%', sm: 260 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} color={tokens.textMuted} />
                </InputAdornment>
              ),
              sx: { borderRadius: '12px' },
            }}
          />
        </Stack>

        {loadingSubjects ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={32} />
          </Box>
        ) : displayedSubjects.length === 0 ? (
          <Paper sx={{ ...tokens.cardSx, p: 4, textAlign: 'center' }}>
            <Typography variant="body1" sx={{ color: tokens.textSecondary }}>
              No subjects match "{subjectSearch}". Clear the filter or visit the Learning Hub directory.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2.5}>
            {displayedSubjects.map((subj, idx) => (
              <Grid
                item
                xs={12}
                sm={6}
                md={!showAllSubjects && displayedSubjects.length === 5 ? (idx < 2 ? 6 : 4) : 4}
                key={subj.slug}
              >
                <Paper
                  sx={{
                    ...tokens.cardSx,
                    p: 2.75,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    '&:hover': {
                      transform: 'translateY(-3px)',
                      borderColor: tokens.accent,
                    },
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 1.25 }}>
                    <Chip
                      label={subj.category}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                        color: tokens.accent,
                      }}
                    />
                    {subj.topicCount ? (
                      <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                        {subj.topicCount} Topics
                      </Typography>
                    ) : null}
                  </Stack>

                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.9, lineHeight: 1.3, color: tokens.textPrimary }}>
                    {subj.title}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: tokens.textSecondary,
                      lineHeight: 1.6,
                      mb: 2.25,
                      flex: 1,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {subj.description}
                  </Typography>

                  <Button
                    component={Link}
                    to={subj.to}
                    variant="outlined"
                    size="small"
                    endIcon={<ArrowRight size={14} />}
                    sx={{
                      alignSelf: 'flex-start',
                      borderRadius: '10px',
                      textTransform: 'none',
                      fontWeight: 800,
                      color: tokens.accent,
                      borderColor: isDark ? 'rgba(42,255,255,0.3)' : 'rgba(37,99,235,0.28)',
                    }}
                  >
                    Explore
                  </Button>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}

        <Stack direction="row" spacing={2} justifyContent="center" flexWrap="wrap" useFlexGap sx={{ mt: 3.5 }}>
          {filteredSubjects.length > 5 && (
            <Button
              variant="contained"
              size="large"
              endIcon={<Layers size={17} />}
              onClick={() => setShowAllSubjects((prev) => !prev)}
              sx={{
                borderRadius: '12px',
                px: 3.25,
                py: 1.15,
                fontWeight: 800,
                textTransform: 'none',
                color: '#ffffff',
              }}
            >
              {showAllSubjects ? 'Show First 5 Subjects' : `Show All Subjects (${filteredSubjects.length})`}
            </Button>
          )}
        </Stack>
      </Box>

      {/* 6. Learning Roadmap (6 Cards with Beginner / Intermediate / Advanced) */}
      <Box id="learning-roadmap" component="section" sx={{ scrollMarginTop: 90, mb: 8 }}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
          <Compass size={26} color={tokens.accent} />
          <Typography variant="h3" component="h2" sx={{ fontWeight: 900, fontSize: { xs: '1.6rem', md: '2rem' } }}>
            Learning Roadmap
          </Typography>
        </Stack>
        <Typography variant="body1" sx={{ color: tokens.textSecondary, mb: 3.5 }}>
          Follow structured Beginner, Intermediate, and Advanced milestones across 6 core engineering tracks.
        </Typography>

        <Grid container spacing={2.5}>
          {LEARNING_ROADMAPS.map((roadmap) => {
            const Icon = roadmap.icon;
            const currentLevel: RoadmapLevel = roadmapLevels[roadmap.id] || 'Beginner';
            const milestones = roadmap.levels[currentLevel];

            return (
              <Grid item xs={12} md={6} lg={4} key={roadmap.id}>
                <Paper
                  sx={{
                    ...tokens.cardSx,
                    p: 3,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    '&:hover': { borderColor: tokens.accent },
                  }}
                >
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.25 }}>
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '12px',
                        bgcolor: isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={20} color={tokens.accent} />
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: tokens.textPrimary }}>
                      {roadmap.title}
                    </Typography>
                  </Stack>

                  <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2, lineHeight: 1.55 }}>
                    {roadmap.tagline}
                  </Typography>

                  <Tabs
                    value={currentLevel}
                    onChange={(_, val: RoadmapLevel) =>
                      setRoadmapLevels((prev) => ({ ...prev, [roadmap.id]: val }))
                    }
                    variant="fullWidth"
                    sx={{
                      mb: 2,
                      minHeight: 34,
                      borderRadius: '10px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f1f5f9',
                      p: 0.4,
                      '& .MuiTabs-indicator': { display: 'none' },
                    }}
                  >
                    {(['Beginner', 'Intermediate', 'Advanced'] as RoadmapLevel[]).map((lvl) => {
                      const selected = currentLevel === lvl;
                      return (
                        <Tab
                          key={lvl}
                          value={lvl}
                          label={lvl}
                          sx={{
                            minHeight: 28,
                            py: 0.4,
                            px: 0.75,
                            borderRadius: '8px',
                            textTransform: 'none',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            bgcolor: selected ? tokens.accent : 'transparent',
                            color: `${selected ? tokens.accentTextOnFill : tokens.textSecondary} !important`,
                          }}
                        />
                      );
                    })}
                  </Tabs>

                  <Stack spacing={1} sx={{ mb: 2.5, flex: 1 }}>
                    {milestones.map((stepText) => (
                      <Stack key={stepText} direction="row" spacing={0.85} alignItems="flex-start">
                        <CheckCircle2
                          size={15}
                          color={isDark ? '#34d399' : '#16a34a'}
                          style={{ marginTop: 3, flexShrink: 0 }}
                        />
                        <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.5 }}>
                          {stepText}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>

                  <Button
                    component={Link}
                    to={roadmap.to}
                    size="small"
                    variant="outlined"
                    endIcon={<ArrowRight size={14} />}
                    sx={{ alignSelf: 'flex-start', borderRadius: '10px', textTransform: 'none', fontWeight: 800 }}
                  >
                    Start {currentLevel} Track
                  </Button>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* 8. Contact Us (Information + Location + Live Enquiry Form) */}
      <Box id="contact-us" component="section" sx={{ scrollMarginTop: 90, mb: 7 }}>
        <Typography variant="h3" component="h2" sx={{ fontWeight: 900, mb: 0.75, fontSize: { xs: '1.6rem', md: '2rem' } }}>
          Contact Us
        </Typography>
        <Typography variant="body1" sx={{ color: tokens.textSecondary, mb: 3.5 }}>
          Have questions about courses, exam login, coding labs, or study material? Send us an enquiry directly.
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12} md={5}>
            <Paper sx={{ ...tokens.cardSx, p: 3.5, height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 900, mb: 2 }}>
                Portal Contact &amp; Location
              </Typography>
              <Stack spacing={2.25}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: '10px',
                      bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    }}
                  >
                    <Mail size={18} color={tokens.accent} />
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                      Email Support
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>
                      {SUPPORT_EMAIL}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: '10px',
                      bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    }}
                  >
                    <Phone size={18} color={tokens.accent} />
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                      Academic Helpline
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800 }}>
                      {SUPPORT_PHONE}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: '10px',
                      bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    }}
                  >
                    <MapPin size={18} color={tokens.accent} />
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                      Campus Location
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.textSecondary }}>
                      GNITS Campus, Shaikpet, Hyderabad, Telangana — 500104
                    </Typography>
                  </Box>
                </Stack>
              </Stack>

              <Button
                component={Link}
                to="/contact"
                endIcon={<ArrowRight size={15} />}
                sx={{ mt: 3, px: 0, textTransform: 'none', fontWeight: 800, color: tokens.accent }}
              >
                Open Dedicated Contact Page
              </Button>
            </Paper>
          </Grid>

          <Grid item xs={12} md={7}>
            <Paper sx={{ ...tokens.cardSx, p: 3.5 }}>
              <Box component="form" onSubmit={handleEnquirySubmit}>
                <Typography variant="h6" sx={{ fontWeight: 900, mb: 2 }}>
                  Send an Enquiry
                </Typography>

                {contactStatus && (
                  <Alert severity={contactStatus.type} sx={{ mb: 2.25, borderRadius: '12px' }}>
                    {contactStatus.text}
                  </Alert>
                )}

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Full Name"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Email Address"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Enquiry Topic"
                      value={contactTopic}
                      onChange={(e) => setContactTopic(e.target.value)}
                    >
                      {ENQUIRY_TOPICS.map((opt) => (
                        <MenuItem key={opt} value={opt}>
                          {opt}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      size="small"
                      label="Your Message"
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={sendingEnquiry}
                      endIcon={<Send size={16} />}
                      sx={{
                        borderRadius: '12px',
                        px: 3,
                        py: 1.1,
                        textTransform: 'none',
                        fontWeight: 800,
                        color: '#ffffff',
                      }}
                    >
                      {sendingEnquiry ? 'Sending...' : 'Submit Enquiry'}
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* 9. Reserved Responsive Google AdSense Section (Zero Fake Ads) */}
      <Box component="section" aria-label="Advertisement section">
        <AdBanner label="Advertisement" />
      </Box>
    </PublicPageLayout>
  );
}
