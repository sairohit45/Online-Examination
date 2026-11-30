import { Link } from 'react-router-dom';
import { Box, Button, Grid, Paper, Stack, Typography } from '@mui/material';
import { BookOpen, Code2, ShieldCheck, Trophy } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import AdBanner from '@/components/AdBanner';
import { useThemeContext } from '@/context/ThemeContext';

const HIGHLIGHTS = [
  {
    title: 'Online Quizzes & Mock Tests',
    body: 'Conduct timed objective assessments across departments, semesters, and subjects with automatic grading and detailed answer reviews.',
    icon: BookOpen,
  },
  {
    title: 'Java, Python, C & C++ Labs',
    body: 'Practice structured problem sets from basic programming and arrays to recursion, data structures, and dynamic programming.',
    icon: Code2,
  },
  {
    title: 'Progress & Leaderboards',
    body: 'Track historical exam scores, inspect accuracy trends, and benchmark performance across assessments.',
    icon: Trophy,
  },
  {
    title: 'Role-Separated Portals',
    body: 'Built with dedicated Student, Admin, and IT Admin workflows, fullscreen exam safeguards, and department-scoped exam management.',
    icon: ShieldCheck,
  },
];

export default function About() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  return (
    <PublicPageLayout maxWidth="md">
      <Paper
        sx={{
          p: { xs: 3.5, md: 6 },
          borderRadius: '24px',
          bgcolor: isDark ? '#1F2937' : '#ffffff',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'}`,
          boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 10px 30px rgba(0,0,0,0.05)',
        }}
      >
        <Typography
          variant="h3"
          component="h1"
          sx={{
            fontWeight: 900,
            mb: 2,
            color: isDark ? '#fff' : '#0f172a',
            letterSpacing: '-0.02em',
          }}
        >
          About Online Examination Portal
        </Typography>
        <Typography
          variant="body1"
          paragraph
          sx={{ color: isDark ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.75)', lineHeight: 1.8 }}
        >
          The Online Examination Portal (gnitsquizexams.vercel.app) is an academic assessment and
          programming practice platform designed to help students prepare for Computer Science
          examinations, coding labs, and scheduled departmental evaluations.
        </Typography>
        <Typography
          variant="body1"
          paragraph
          sx={{ color: isDark ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.75)', lineHeight: 1.8, mb: 4 }}
        >
          Our goal is to make exam preparation organized, accessible, and transparent by combining
          objective quizzes, coding practice modules in C, C++, Java, Python, and JavaScript,
          downloadable PDF question banks, and real-time score reviews in a unified web portal.
        </Typography>

        <Grid container spacing={2.5} sx={{ mb: 4 }}>
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Grid item xs={12} sm={6} key={item.title}>
                <Box
                  sx={{
                    p: 2.5,
                    height: '100%',
                    borderRadius: '16px',
                    bgcolor: isDark ? 'rgba(15, 23, 42, 0.55)' : '#f8fafc',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                  }}
                >
                  <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1 }}>
                    <Icon size={20} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {item.title}
                    </Typography>
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{
                      color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.7)',
                      lineHeight: 1.65,
                    }}
                  >
                    {item.body}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>

        <AdBanner />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 2 }}>
          <Button
            component={Link}
            to="/"
            variant="contained"
            sx={{
              borderRadius: '12px',
              textTransform: 'none',
              fontWeight: 800,
              px: 3,
              background: isDark
                ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
                : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
              color: isDark ? '#0f172a' : '#fff',
            }}
          >
            Go to Portal Home
          </Button>
          <Button
            component={Link}
            to="/contact"
            variant="outlined"
            sx={{
              borderRadius: '12px',
              textTransform: 'none',
              fontWeight: 700,
              px: 3,
              borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.2)',
              color: isDark ? '#fff' : '#0f172a',
            }}
          >
            Contact Support
          </Button>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
