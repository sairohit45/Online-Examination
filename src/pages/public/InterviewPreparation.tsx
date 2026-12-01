import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowRight, Briefcase, Eye, EyeOff, Layers } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { SUBJECT_PAGES } from '@/data/subjectCatalog';
import { RESOURCE_GUIDES } from '@/data/subjectsData';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';

const TRACK_FILTERS = ['All', 'Programming', 'Core CS', 'Systems & Web', 'AI & Data'] as const;

export default function InterviewPreparation() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [selectedTrack, setSelectedTrack] = useState<(typeof TRACK_FILTERS)[number]>('All');
  const [showAnswers, setShowAnswers] = useState<Record<string, boolean>>({});

  const interviewCards = useMemo(() => {
    const out: { key: string; subjectId: string; subjectTitle: string; track: string; question: string; answer: string }[] = [];
    for (const s of SUBJECT_PAGES) {
      if (selectedTrack !== 'All' && s.track !== selectedTrack) continue;
      s.interviewQuestions.forEach((iq, idx) => {
        out.push({
          key: `${s.id}-${idx}`,
          subjectId: s.id,
          subjectTitle: s.shortTitle,
          track: s.track,
          question: iq.question,
          answer: iq.answer,
        });
      });
    }
    return out;
  }, [selectedTrack]);

  const interviewChecklist = RESOURCE_GUIDES.find((g) => g.id === 'interview-prep');

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Technical Interview Preparation — CS Core & Programming Q&A"
        description="Prepare for software engineering placement interviews across C, C++, Java, Python, DSA, DBMS, OS, Networks, OOP, ML, AI, and Web Development."
        path="/interview-preparation"
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Interview Preparation' },
        ]}
      />

      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
          <Briefcase size={26} color={tokens.accent} />
          <Typography variant="h1" sx={{ fontSize: { xs: '1.9rem', md: '2.5rem' }, fontWeight: 900 }}>
            Technical Interview Preparation
          </Typography>
        </Stack>
        <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 3 }}>
          Practice clear, concise explanations for high-frequency programming and Computer Science interview questions
          spanning memory management, STL/Collections, Big-O complexity, SQL normalization, OS concurrency, networking,
          and system fundamentals.
        </Typography>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {TRACK_FILTERS.map((tr) => {
            const active = selectedTrack === tr;
            return (
              <Chip
                key={tr}
                label={tr}
                clickable
                onClick={() => setSelectedTrack(tr)}
                sx={{
                  fontWeight: 800,
                  bgcolor: active ? tokens.accent : tokens.surfaceSubtle,
                  color: active ? tokens.accentTextOnFill : tokens.textSecondary,
                }}
              />
            );
          })}
        </Stack>
      </Paper>

      <Grid container spacing={2.5} sx={{ mb: 5 }}>
        {interviewCards.map((item) => {
          const isOpen = Boolean(showAnswers[item.key]);
          return (
            <Grid item xs={12} md={6} key={item.key}>
              <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.2 }}>
                  <Chip
                    label={item.subjectTitle}
                    component={Link}
                    to={`/subjects/${item.subjectId}`}
                    clickable
                    size="small"
                    sx={{ fontWeight: 800 }}
                  />
                  <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700 }}>
                    {item.track}
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5, fontSize: '1.05rem' }}>
                  {item.question}
                </Typography>
                <Box sx={{ mt: 'auto' }}>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => setShowAnswers((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                    startIcon={isOpen ? <EyeOff size={15} /> : <Eye size={15} />}
                    sx={{ textTransform: 'none', fontWeight: 700, p: 0 }}
                  >
                    {isOpen ? 'Hide Answer' : 'View Answer Explanation'}
                  </Button>
                  {isOpen && (
                    <Typography variant="body2" sx={{ mt: 1.2, color: tokens.textSecondary, lineHeight: 1.7 }}>
                      {item.answer}
                    </Typography>
                  )}
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      <AdBanner />

      {interviewChecklist && (
        <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
            <Layers size={22} color={tokens.accent} />
            <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900 }}>
              Structured Placement Preparation Checklist
            </Typography>
          </Stack>
          <Stack spacing={1} sx={{ mb: 2.5 }}>
            {interviewChecklist.checklist.map((step) => (
              <Typography key={step} variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}>
                &bull; {step}
              </Typography>
            ))}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button
              component={Link}
              to="/coding-practice"
              variant="contained"
              endIcon={<ArrowRight size={16} />}
              sx={{
                borderRadius: '12px',
                textTransform: 'none',
                fontWeight: 800,
                bgcolor: tokens.accent,
                color: tokens.accentTextOnFill,
              }}
            >
              Practice Coding Patterns
            </Button>
            <Button
              component={Link}
              to="/computer-science"
              variant="outlined"
              sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700 }}
            >
              Explore All 12 CS Subjects
            </Button>
          </Stack>
        </Paper>
      )}
    </PublicPageLayout>
  );
}
