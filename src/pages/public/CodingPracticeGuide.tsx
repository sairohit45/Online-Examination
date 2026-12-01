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
import { ArrowRight, Code2, Terminal } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { CODING_PRACTICE_SAMPLES } from '@/data/subjectsData';
import { useThemeContext } from '@/context/ThemeContext';

export default function CodingPracticeGuide() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const cardSx = {
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Coding Practice Curriculum & Sample Problems (Modules 1–8)"
        description="Practice algorithmic problem solving across eight structured modules from Basic Programming and Arrays to Data Structures and Dynamic Programming."
        path="/coding-practice"
      />

      <PublicBreadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Coding Practice' }]}
      />

      <Paper sx={{ ...cardSx, p: { xs: 3, md: 4 }, mb: 5 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={3}
          alignItems={{ xs: 'flex-start', md: 'center' }}
          justifyContent="space-between"
        >
          <Box sx={{ maxWidth: 720 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <Terminal size={24} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h3" component="h1" sx={{ fontWeight: 900, fontSize: { xs: '1.8rem', md: '2.35rem' } }}>
                Coding Practice Modules (1–8)
              </Typography>
            </Stack>
            <Typography variant="body1" sx={{ lineHeight: 1.75, opacity: 0.82 }}>
              Study sample problems, test your algorithmic knowledge with interactive public MCQs or the isolated Coding Playground, and step up to authenticated campus assessments.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
            <Button
              component={Link}
              to="/playground"
              variant="contained"
              endIcon={<ArrowRight size={17} />}
              sx={{
                borderRadius: '14px',
                px: 2.5,
                py: 1.25,
                fontWeight: 800,
                textTransform: 'none',
                bgcolor: isDark ? '#2affff' : '#2563eb',
                color: isDark ? '#0B1220' : '#ffffff',
              }}
            >
              Open Coding Playground
            </Button>
            <Button
              component={Link}
              to="/playground?mode=daily"
              variant="outlined"
              sx={{ borderRadius: '14px', px: 2.25, py: 1.25, fontWeight: 700, textTransform: 'none' }}
            >
              Daily Coding Challenge
            </Button>
            <Button
              component={Link}
              to="/mcq-practice"
              variant="outlined"
              sx={{ borderRadius: '14px', px: 2.25, py: 1.25, fontWeight: 700, textTransform: 'none' }}
            >
              MCQ Practice
            </Button>
            <Button
              component={Link}
              to="/student/coding-practice"
              variant="text"
              sx={{ borderRadius: '14px', px: 2, py: 1.25, fontWeight: 700, textTransform: 'none' }}
            >
              Student Lab Portal &rarr;
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Grid container spacing={3}>
        {CODING_PRACTICE_SAMPLES.map((sample) => (
          <Grid item xs={12} md={6} key={sample.title}>
            <Card sx={{ ...cardSx, height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Chip
                    label={sample.module}
                    size="small"
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                      color: isDark ? '#2affff' : '#2563eb',
                    }}
                  />
                  <Chip
                    label={sample.difficulty}
                    size="small"
                    color={sample.difficulty === 'Easy' ? 'success' : 'warning'}
                    variant="outlined"
                  />
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <Code2 size={18} color={isDark ? '#2affff' : '#2563eb'} />
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>
                    {sample.title}
                  </Typography>
                </Stack>

                <Typography variant="body2" sx={{ lineHeight: 1.65, mb: 2, opacity: 0.85 }}>
                  {sample.problemStatement}
                </Typography>

                <Grid container spacing={1.5} sx={{ mb: 2 }}>
                  <Grid item xs={6}>
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: '10px',
                        bgcolor: isDark ? '#020617' : '#f1f5f9',
                        fontFamily: "'JetBrains Mono', Consolas, monospace",
                        fontSize: '0.78rem',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      <strong>Input:</strong>
                      {'\n'}
                      {sample.sampleInput}
                    </Box>
                  </Grid>
                  <Grid item xs={6}>
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: '10px',
                        bgcolor: isDark ? '#020617' : '#f1f5f9',
                        fontFamily: "'JetBrains Mono', Consolas, monospace",
                        fontSize: '0.78rem',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      <strong>Output:</strong>
                      {'\n'}
                      {sample.sampleOutput}
                    </Box>
                  </Grid>
                </Grid>

                <Typography variant="body2" sx={{ lineHeight: 1.65, mb: 1, opacity: 0.88 }}>
                  <strong>Approach:</strong> {sample.approachSummary}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, color: isDark ? '#34d399' : '#16a34a' }}
                >
                  {sample.complexity}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <AdBanner />
    </PublicPageLayout>
  );
}
