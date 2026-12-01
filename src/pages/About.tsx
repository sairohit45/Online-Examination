import { Box, Typography, Paper, Grid, Stack, Button, Chip } from '@mui/material';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Code2,
  Award,
  BookOpen,
  Users,
  GraduationCap,
  Terminal,
  ArrowRight,
  Mail,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { useThemeContext } from '@/context/ThemeContext';
import { SITE_NAME, SUPPORT_EMAIL } from '@/config/siteConfig';

export default function About() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const cardSx = {
    p: { xs: 3, md: 4 },
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  const pillars = [
    {
      icon: BookOpen,
      title: 'Structured Computer Science Learning Resources',
      desc: 'Freely accessible articles and subject roadmaps spanning C, C++, Java, Python, Data Structures & Algorithms, DBMS, Operating Systems, Computer Networks, OOP, Machine Learning, AI, and Web Development.',
    },
    {
      icon: Terminal,
      title: 'Programming Practice Facilities',
      desc: 'Public syntax walkthroughs and guided problem-solving strategies paired with an authenticated multi-language coding environment supporting C, C++, Java, Python 3, JavaScript, and SQL.',
    },
    {
      icon: ShieldCheck,
      title: 'Reliable Online Examination Platform',
      desc: 'Role-separated Student, Admin, and IT Admin portals featuring timed MCQ quizzes, scheduled coding assessments, automated grading, question banks, and transparent result history.',
    },
    {
      icon: Award,
      title: 'Interview & Laboratory Readiness',
      desc: 'Practical coding patterns, viva preparation checklists, complexity tables, and real-world engineering insights designed to strengthen classroom labs and campus placement preparation.',
    },
  ];

  const objectives = [
    'Bridge conceptual computer science theory with hands-on programming exercises that run reliably on desktop and mobile devices.',
    'Provide every student with clear, non-gated study references prior to logging in for institutional quizzes or coding tests.',
    'Support faculty coordinators with structured assessment workflows, question bank management, and subject-wise score analytics.',
    'Maintain a fast, accessible, privacy-respecting web portal without exposing confidential exam data or private student records publicly.',
  ];

  const audiences = [
    {
      icon: GraduationCap,
      role: 'Undergraduate CS & Engineering Students',
      detail: 'Students revising C, C++, Java, Python, DBMS, OS, and Networks for semester exams, lab evaluations, and online tests.',
    },
    {
      icon: Code2,
      role: 'Self-Taught Programmers & Interview Candidates',
      detail: 'Learners building foundational fluency in algorithms, data structures, OOP principles, and technical interview patterns.',
    },
    {
      icon: Users,
      role: 'Academic Faculty & Exam Coordinators',
      detail: 'Instructors conducting fair scheduled MCQ tests, programming lab assessments, and cohort progress tracking.',
    },
  ];

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="About Us — Mission, Learning Hub & Examination Platform"
        description="Learn about GNITS Portal: our educational mission, public Computer Science learning resources, programming practice labs, online examination system, and intended audience."
        path="/about"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />

      <Paper sx={{ ...cardSx, mb: 4 }}>
        <Chip
          label="About Our Educational Platform"
          size="small"
          sx={{
            mb: 2,
            fontWeight: 700,
            bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.1)',
            color: isDark ? '#2affff' : '#2563eb',
          }}
        />
        <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, fontWeight: 900, mb: 2 }}>
          About {SITE_NAME}
        </Typography>
        <Typography
          variant="h6"
          sx={{ color: isDark ? 'rgba(255,255,255,0.78)' : 'rgba(15,23,42,0.78)', fontWeight: 400, lineHeight: 1.75, mb: 3 }}
        >
          {SITE_NAME} is a comprehensive Computer Science learning hub and online examination system built to help
          engineering students study foundational concepts openly, practice programming with clarity, and participate in
          structured technical assessments.
        </Typography>

        <Grid container spacing={2.5} sx={{ mt: 1 }}>
          <Grid item xs={12} md={6}>
            <Box
              sx={{
                p: 2.5,
                borderRadius: '14px',
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}`,
                height: '100%',
              }}
            >
              <Typography variant="h2" sx={{ fontSize: '1.15rem', fontWeight: 800, mb: 1.25 }}>
                Purpose of {SITE_NAME}
              </Typography>
              <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)', lineHeight: 1.75 }}>
                Many academic assessment tools lock away every page behind a sign-in gate. {SITE_NAME} combines two
                complementary layers: an open educational portal where anyone can read computer science tutorials and study
                guides, alongside an authenticated institutional assessment suite for enrolled students and faculty.
              </Typography>
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box
              sx={{
                p: 2.5,
                borderRadius: '14px',
                bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}`,
                height: '100%',
              }}
            >
              <Typography variant="h2" sx={{ fontSize: '1.15rem', fontWeight: 800, mb: 1.25 }}>
                Educational Objectives
              </Typography>
              <Stack component="ul" spacing={1} sx={{ pl: 2.2, m: 0 }}>
                {objectives.map((item) => (
                  <Typography
                    key={item}
                    component="li"
                    variant="body2"
                    sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)', lineHeight: 1.65 }}
                  >
                    {item}
                  </Typography>
                ))}
              </Stack>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Typography variant="h2" sx={{ fontSize: { xs: '1.5rem', md: '1.9rem' }, fontWeight: 800, mb: 2.5 }}>
        What the Platform Provides
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {pillars.map((item) => {
          const Icon = item.icon;
          return (
            <Grid item xs={12} sm={6} key={item.title}>
              <Paper sx={{ ...cardSx, height: '100%' }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 2,
                    bgcolor: isDark ? 'rgba(42, 255, 255, 0.1)' : 'rgba(37, 99, 235, 0.1)',
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                >
                  <Icon size={22} />
                </Box>
                <Typography variant="h3" sx={{ fontSize: '1.12rem', fontWeight: 800, mb: 1 }}>
                  {item.title}
                </Typography>
                <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)', lineHeight: 1.75 }}>
                  {item.desc}
                </Typography>
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      <Paper sx={{ ...cardSx, mb: 4 }}>
        <Typography variant="h2" sx={{ fontSize: { xs: '1.45rem', md: '1.8rem' }, fontWeight: 800, mb: 2.5 }}>
          Intended Audience
        </Typography>
        <Grid container spacing={2.5}>
          {audiences.map((aud) => {
            const Icon = aud.icon;
            return (
              <Grid item xs={12} md={4} key={aud.role}>
                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: '14px',
                    bgcolor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.02)',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}`,
                    height: '100%',
                  }}
                >
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                    <Icon size={18} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                      {aud.role}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)', lineHeight: 1.7 }}>
                    {aud.detail}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Paper>

      <Paper sx={cardSx}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2.5}>
          <Box>
            <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 800, mb: 0.75 }}>
              Explore Public Guides or Reach Our Support Team
            </Typography>
            <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.7)' }}>
              Questions about academic resources, student portal onboarding, or technical compliance? Email{' '}
              <Typography component="a" href={`mailto:${SUPPORT_EMAIL}`} sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                {SUPPORT_EMAIL}
              </Typography>
              .
            </Typography>
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ flexShrink: 0 }}>
            <Button
              component={Link}
              to="/learn"
              variant="contained"
              endIcon={<ArrowRight size={16} />}
              sx={{
                borderRadius: '12px',
                fontWeight: 700,
                bgcolor: isDark ? '#2affff' : '#2563eb',
                color: isDark ? '#0B1220' : '#ffffff',
                '&:hover': { bgcolor: isDark ? '#00e5e5' : '#1d4ed8' },
              }}
            >
              Learning Articles
            </Button>
            <Button
              component={Link}
              to="/contact"
              variant="outlined"
              startIcon={<Mail size={16} />}
              sx={{
                borderRadius: '12px',
                fontWeight: 700,
                borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.2)',
                color: isDark ? '#e2e8f0' : '#1e293b',
              }}
            >
              Contact Us
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
