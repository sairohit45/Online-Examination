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
import { ArrowRight, CheckCircle2, Code2, Terminal } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { CS_SUBJECTS } from '@/data/subjectsData';
import { getArticleBySlug } from '@/data/learningContent';
import { useThemeContext } from '@/context/ThemeContext';

const PROGRAMMING_IDS = ['c-programming', 'cpp-programming', 'java-programming', 'python-programming'];

const LANGUAGE_COMPARISON = [
  {
    language: 'C',
    paradigm: 'Procedural',
    strength: 'Direct memory control, pointers, OS & embedded fundamentals',
    examTip: 'Watch pointer bounds, array decay, and string null-terminators (\\0).',
  },
  {
    language: 'C++',
    paradigm: 'Multi-paradigm + STL',
    strength: 'Fast execution with vector, map, unordered_map, and sort',
    examTip: 'Pass large STL containers by const reference to avoid TLE.',
  },
  {
    language: 'Java',
    paradigm: 'Object-Oriented',
    strength: 'Strong type safety, Collections Framework, platform independence',
    examTip: 'Use StringBuilder inside loops and .equals() for String comparisons.',
  },
  {
    language: 'Python',
    paradigm: 'Multi-paradigm',
    strength: 'Concise syntax, built-in dicts/sets, data & ML workflows',
    examTip: 'Use sets/dicts for O(1) lookup and sys.stdin for large inputs.',
  },
];

export default function ProgrammingGuide() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const subjects = CS_SUBJECTS.filter((s) => PROGRAMMING_IDS.includes(s.id));

  const cardSx = {
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Programming Tutorials — C, C++, Java & Python Guides"
        description="Structured programming tutorials for C, C++, Java, and Python covering pointers, STL containers, Collections Framework, data structures, and coding lab exam tips."
        path="/programming"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Programming' }]} />

      <Box sx={{ mb: 5 }}>
        <Typography variant="h3" component="h1" sx={{ fontWeight: 900, mb: 1.5 }}>
          Programming Tutorials: C, C++, Java &amp; Python
        </Typography>
        <Typography
          variant="body1"
          sx={{
            maxWidth: 780,
            lineHeight: 1.75,
            color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
          }}
        >
          Learn core syntax, memory behavior, standard libraries, and practical problem-solving
          patterns across the four core programming languages supported in university assessments.
        </Typography>
      </Box>

      <Grid container spacing={3} sx={{ mb: 6 }}>
        {subjects.map((subj) => {
          const article = getArticleBySlug(subj.featuredArticleSlug);
          return (
            <Grid item xs={12} md={6} key={subj.id}>
              <Card sx={{ ...cardSx, height: '100%' }}>
                <CardContent sx={{ p: 3.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
                    <Code2 size={22} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
                      {subj.title}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ lineHeight: 1.7, mb: 2, opacity: 0.85 }}>
                    {subj.shortSummary}
                  </Typography>
                  <Stack spacing={0.8} sx={{ mb: 3, flex: 1 }}>
                    {subj.examFocus.map((topic) => (
                      <Stack key={topic} direction="row" spacing={1} alignItems="center">
                        <CheckCircle2 size={15} color={isDark ? '#34d399' : '#16a34a'} />
                        <Typography variant="body2">{topic}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                  {article && (
                    <Button
                      component={Link}
                      to={`/learn/${article.slug}`}
                      variant="outlined"
                      endIcon={<ArrowRight size={16} />}
                      sx={{
                        alignSelf: 'flex-start',
                        borderRadius: '12px',
                        textTransform: 'none',
                        fontWeight: 700,
                      }}
                    >
                      Read {subj.title} Guide
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      <AdBanner />

      {/* Language Comparison */}
      <Paper sx={{ ...cardSx, p: { xs: 3, md: 4 } }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2.5 }}>
          <Terminal size={22} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h5" component="h2" sx={{ fontWeight: 900 }}>
            Language Selection Guide for Lab &amp; Coding Exams
          </Typography>
        </Stack>
        <Grid container spacing={2}>
          {LANGUAGE_COMPARISON.map((row) => (
            <Grid item xs={12} sm={6} key={row.language}>
              <Box
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderRadius: '16px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 900 }}>
                    {row.language}
                  </Typography>
                  <Chip label={row.paradigm} size="small" />
                </Stack>
                <Typography variant="body2" sx={{ mb: 1, opacity: 0.85 }}>
                  <strong>Strength:</strong> {row.strength}
                </Typography>
                <Typography variant="body2" sx={{ color: isDark ? '#2affff' : '#2563eb' }}>
                  <strong>Exam tip:</strong> {row.examTip}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>
    </PublicPageLayout>
  );
}
