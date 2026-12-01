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
import { ArrowRight, BookOpen, CheckCircle2, FileText, HelpCircle } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { RESOURCE_GUIDES } from '@/data/subjectsData';
import { LEARNING_ARTICLES } from '@/data/learningContent';
import { useThemeContext } from '@/context/ThemeContext';

const PORTAL_FAQS = [
  {
    q: 'Are the learning tutorials and coding guides accessible without signing in?',
    a: 'Yes. All articles under Learn, Programming, Computer Science, Coding Practice, and Study Resources are publicly available without login.',
  },
  {
    q: 'Why are departmental Question Bank PDFs and live exams protected behind Student Login?',
    a: 'Scheduled examinations, student score histories, and institutional PDF materials belong to registered students and are protected to preserve assessment integrity.',
  },
  {
    q: 'How should students prepare before an online coding assessment?',
    a: 'Review standard input/output formatting, check time complexity limits in Modules 1–8, and ensure your browser remains in fullscreen mode during live exams.',
  },
];

export default function StudyResources() {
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
        title="Student Study Resources — Interview, Lab & Exam Prep"
        description="Access public interview preparation roadmaps, online coding lab checklists, core CS concepts, subject-wise articles, and FAQs on GNITS Portal."
        path="/resources"
      />

      <PublicBreadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Study Resources' }]}
      />

      <Box sx={{ mb: 5 }}>
        <Typography variant="h3" component="h1" sx={{ fontWeight: 900, mb: 1.5 }}>
          Student Study Resources &amp; Preparation Guides
        </Typography>
        <Typography
          variant="body1"
          sx={{
            maxWidth: 780,
            lineHeight: 1.75,
            color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
          }}
        >
          Public preparation roadmaps for technical interviews, laboratory evaluations, core
          Computer Science concepts, and exam-day best practices.
        </Typography>
      </Box>

      {/* Roadmaps & Checklists */}
      <Grid container spacing={3} sx={{ mb: 5 }}>
        {RESOURCE_GUIDES.map((guide) => (
          <Grid item xs={12} md={4} key={guide.id}>
            <Card sx={{ ...cardSx, height: '100%' }}>
              <CardContent sx={{ p: 3 }}>
                <Chip
                  label={guide.category}
                  size="small"
                  sx={{
                    mb: 1.5,
                    fontWeight: 700,
                    fontSize: '0.72rem',
                    bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                />
                <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
                  {guide.title}
                </Typography>
                <Typography variant="body2" sx={{ lineHeight: 1.65, mb: 2, opacity: 0.82 }}>
                  {guide.description}
                </Typography>
                <Stack spacing={1.1}>
                  {guide.checklist.map((item) => (
                    <Stack key={item} direction="row" spacing={1} alignItems="flex-start">
                      <CheckCircle2
                        size={15}
                        color={isDark ? '#34d399' : '#16a34a'}
                        style={{ marginTop: 4, flexShrink: 0 }}
                      />
                      <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                        {item}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <AdBanner />

      {/* Subject-wise Articles Quick Index + Authenticated Question Bank Portal Entry */}
      <Grid container spacing={3} sx={{ mb: 5 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ ...cardSx, p: 3.5, height: '100%' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <BookOpen size={20} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
                Subject-Wise Learning Articles
              </Typography>
            </Stack>
            <Grid container spacing={1.5}>
              {LEARNING_ARTICLES.map((art) => (
                <Grid item xs={12} sm={6} key={art.slug}>
                  <Button
                    component={Link}
                    to={`/learn/${art.slug}`}
                    fullWidth
                    endIcon={<ArrowRight size={14} />}
                    sx={{
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      textTransform: 'none',
                      fontWeight: 700,
                      px: 1.8,
                      py: 1.1,
                      borderRadius: '12px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                      color: isDark ? '#e2e8f0' : '#0f172a',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                    }}
                  >
                    {art.category}
                  </Button>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ ...cardSx, p: 3.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
              <FileText size={20} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>
                Student Question Banks
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ lineHeight: 1.7, opacity: 0.82, mb: 3, flex: 1 }}>
              Registered students can sign in to view and download department-specific PDF
              question banks filtered by academic year, semester, and subject.
            </Typography>
            <Button
              component={Link}
              to="/student/question-bank"
              variant="contained"
              endIcon={<ArrowRight size={16} />}
              sx={{
                borderRadius: '12px',
                textTransform: 'none',
                fontWeight: 800,
                background: isDark
                  ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
                  : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                color: isDark ? '#0f172a' : '#fff',
              }}
            >
              Access Student Question Banks
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* FAQs */}
      <Paper sx={{ ...cardSx, p: 3.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <HelpCircle size={20} color={isDark ? '#2affff' : '#2563eb'} />
          <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
            Study Resources FAQ
          </Typography>
        </Stack>
        <Stack spacing={2}>
          {PORTAL_FAQS.map((item) => (
            <Box key={item.q}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.4 }}>
                {item.q}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.82, lineHeight: 1.65 }}>
                {item.a}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
