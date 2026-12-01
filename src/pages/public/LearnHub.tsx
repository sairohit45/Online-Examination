import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowRight, BookOpen, Bookmark, CheckCircle2, Clock, Search } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { LEARNING_ARTICLES } from '@/data/learningContent';
import { CS_SUBJECTS } from '@/data/subjectsData';
import { useThemeContext } from '@/context/ThemeContext';
import { useLearningProgress } from '@/context/LearningProgressContext';

const TRACK_TABS = ['All', 'Programming', 'Core CS', 'Systems & Web', 'AI & Data'] as const;

export default function LearnHub() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const { progress } = useLearningProgress();
  const [selectedTrack, setSelectedTrack] = useState<(typeof TRACK_TABS)[number]>('All');
  const [search, setSearch] = useState('');

  const subjectById = useMemo(
    () => new Map(CS_SUBJECTS.map((s) => [s.id, s])),
    []
  );

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LEARNING_ARTICLES.filter((article) => {
      const subj = subjectById.get(article.subjectId);
      if (selectedTrack !== 'All' && subj?.track !== selectedTrack) {
        return false;
      }
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.meaningAndIntro.toLowerCase().includes(q)
      );
    });
  }, [selectedTrack, search, subjectById]);

  const cardSx = {
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Computer Science Learning Hub & Technical Articles"
        description="Explore original Computer Science articles covering C, C++, Java, Python, Data Structures, DBMS, Operating Systems, Networks, OOP, Machine Learning, AI, and Web Development."
        path="/learn"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Learn' }]} />

      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.85rem', md: '2.5rem' }, fontWeight: 900, mb: 1.2 }}>
            Computer Science Learning Hub
          </Typography>
          <Typography
            variant="body1"
            sx={{
              maxWidth: 740,
              lineHeight: 1.75,
              color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
            }}
          >
            In-depth technical guides with explanations, code examples, output walkthroughs, common
            mistakes, and exam takeaways across all twelve core Computer Science tracks.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button component={Link} to="/progress" variant="outlined" size="small" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            My Learning Progress
          </Button>
          <Button component={Link} to="/mcq-practice" variant="contained" size="small" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 800 }}>
            MCQ Practice
          </Button>
        </Stack>
      </Box>

      {/* Filter & Search Bar */}
      <Paper sx={{ ...cardSx, p: 2.5, mb: 4 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {TRACK_TABS.map((track) => {
              const active = selectedTrack === track;
              return (
                <Chip
                  key={track}
                  label={track}
                  clickable
                  onClick={() => setSelectedTrack(track)}
                  sx={{
                    fontWeight: 700,
                    bgcolor: active
                      ? (isDark ? 'rgba(42,255,255,0.16)' : 'rgba(37,99,235,0.12)')
                      : (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)'),
                    color: active
                      ? (isDark ? '#2affff' : '#2563eb')
                      : (isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)'),
                    border: `1px solid ${
                      active
                        ? (isDark ? 'rgba(42,255,255,0.4)' : 'rgba(37,99,235,0.35)')
                        : 'transparent'
                    }`,
                  }}
                />
              );
            })}
          </Stack>

          <TextField
            size="small"
            placeholder="Search tutorials & topics..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: '100%', md: 280 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} />
                </InputAdornment>
              ),
            }}
          />
        </Stack>
      </Paper>

      <Grid container spacing={3}>
        {filteredArticles.map((article) => {
          const isCompleted = progress.completedArticles.includes(article.slug);
          const isBookmarked = progress.bookmarkedArticles.includes(article.slug);
          return (
            <Grid item xs={12} md={6} key={article.slug}>
              <Card sx={{ ...cardSx, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ p: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                    <Chip
                      label={article.category}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
                        color: isDark ? '#2affff' : '#2563eb',
                      }}
                    />
                    <Stack direction="row" spacing={0.6} alignItems="center">
                      <Clock size={14} opacity={0.65} />
                      <Typography variant="caption" sx={{ opacity: 0.7, fontWeight: 600 }}>
                        {article.readingTime}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1.2, lineHeight: 1.35 }}>
                    {article.title}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.72)',
                      lineHeight: 1.65,
                      mb: 2.5,
                      flex: 1,
                    }}
                  >
                    {article.meaningAndIntro}
                  </Typography>

                  <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                    <Button
                      component={Link}
                      to={`/learn/${article.slug}`}
                      endIcon={<ArrowRight size={16} />}
                      sx={{
                        alignSelf: 'flex-start',
                        textTransform: 'none',
                        fontWeight: 800,
                        px: 0,
                        color: isDark ? '#2affff' : '#2563eb',
                      }}
                    >
                      Read Full Guide
                    </Button>
                    {(isBookmarked || isCompleted) && (
                      <Stack direction="row" spacing={0.8} alignItems="center">
                        {isBookmarked && (
                          <Chip
                            icon={<Bookmark size={12} />}
                            label="Saved"
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: '0.7rem', fontWeight: 700, height: 24 }}
                          />
                        )}
                        {isCompleted && (
                          <Chip
                            icon={<CheckCircle2 size={12} />}
                            label="Completed"
                            size="small"
                            color="success"
                            variant="outlined"
                            sx={{ fontSize: '0.7rem', fontWeight: 700, height: 24 }}
                          />
                        )}
                      </Stack>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {filteredArticles.length === 0 && (
        <Paper sx={{ ...cardSx, p: 4, textAlign: 'center', mt: 3 }}>
          <BookOpen size={28} style={{ margin: '0 auto 12px', opacity: 0.6 }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
            No matching guides found
          </Typography>
          <Button onClick={() => { setSelectedTrack('All'); setSearch(''); }}>
            Reset Filters
          </Button>
        </Paper>
      )}

      <AdBanner />
    </PublicPageLayout>
  );
}
