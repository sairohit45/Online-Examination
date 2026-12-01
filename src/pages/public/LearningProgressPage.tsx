import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowRight, Bookmark, CheckCircle2, Compass, RotateCcw, Trophy } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { LEARNING_ARTICLES } from '@/data/learningContent';
import { SUBJECT_PAGES } from '@/data/subjectCatalog';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';

export default function LearningProgressPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { progress, toggleBookmarkArticle, clearProgress } = useLearningProgress();

  const bookmarked = LEARNING_ARTICLES.filter((a) => progress.bookmarkedArticles.includes(a.slug));
  const completedArticlesPct = Math.round((progress.completedArticles.length / LEARNING_ARTICLES.length) * 100);
  const completedSubjectsPct = Math.round((progress.completedSubjects.length / SUBJECT_PAGES.length) * 100);

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="My Learning Progress & Bookmarks"
        description="Track completed Computer Science tutorials, bookmarked learning guides, solved daily coding challenges, and MCQ practice scores."
        path="/progress"
        noIndex
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My Learning Progress' }]} />

      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h1" sx={{ fontSize: { xs: '1.8rem', md: '2.35rem' }, fontWeight: 900, mb: 0.75 }}>
              My Learning Progress &amp; Bookmarks
            </Typography>
            <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
              Saved locally in your browser per signed-in student roll number or public study session.
            </Typography>
          </Box>
          <Button
            size="small"
            color="warning"
            variant="outlined"
            startIcon={<RotateCcw size={15} />}
            onClick={clearProgress}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            Reset Local Progress
          </Button>
        </Stack>

        {progress.lastVisited && (
          <Box
            sx={{
              p: 2.25,
              borderRadius: '14px',
              bgcolor: tokens.surfaceSubtle,
              border: tokens.accentBorder,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1.5,
            }}
          >
            <Stack direction="row" spacing={1.2} alignItems="center">
              <Compass size={20} color={tokens.accent} />
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent }}>
                  CONTINUE LEARNING
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                  {progress.lastVisited.label}
                </Typography>
              </Box>
            </Stack>
            <Button
              component={Link}
              to={progress.lastVisited.path}
              variant="contained"
              size="small"
              endIcon={<ArrowRight size={15} />}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 800,
                bgcolor: tokens.accent,
                color: tokens.accentTextOnFill,
              }}
            >
              Resume Lesson
            </Button>
          </Box>
        )}
      </Paper>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ ...tokens.cardSx, p: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <CheckCircle2 size={18} color="#22c55e" />
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Articles Completed
              </Typography>
            </Stack>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 1 }}>
              {progress.completedArticles.length} / {LEARNING_ARTICLES.length}
            </Typography>
            <LinearProgress variant="determinate" value={completedArticlesPct} sx={{ borderRadius: 4, height: 8 }} />
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ ...tokens.cardSx, p: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <CheckCircle2 size={18} color={tokens.accent} />
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                CS Subjects Reviewed
              </Typography>
            </Stack>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 1 }}>
              {progress.completedSubjects.length} / {SUBJECT_PAGES.length}
            </Typography>
            <LinearProgress variant="determinate" value={completedSubjectsPct} sx={{ borderRadius: 4, height: 8 }} />
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ ...tokens.cardSx, p: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <Trophy size={18} color="#f59e0b" />
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Challenges &amp; Programming Topics
              </Typography>
            </Stack>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              {progress.solvedChallenges.length} Challenges &bull; {progress.completedTopics.length} Topics
            </Typography>
            <Button component={Link} to="/playground?mode=daily" size="small" sx={{ px: 0, textTransform: 'none', fontWeight: 700 }}>
              Open Coding Playground &rarr;
            </Button>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <Bookmark size={18} color={tokens.accent} />
              <Typography variant="h6" sx={{ fontWeight: 900 }}>
                Bookmarked Articles ({bookmarked.length})
              </Typography>
            </Stack>
            {bookmarked.length === 0 ? (
              <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                Use the Bookmark button inside any tutorial under <Link to="/learn">Learn</Link> to save it here.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {bookmarked.map((art) => (
                  <Box
                    key={art.slug}
                    sx={{
                      p: 2,
                      borderRadius: '12px',
                      bgcolor: tokens.surfaceSubtle,
                      border: tokens.border,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                        {art.title}
                      </Typography>
                      <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                        {art.category} &bull; {art.readingTime}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                      <Button component={Link} to={`/learn/${art.slug}`} size="small" variant="outlined" sx={{ textTransform: 'none' }}>
                        Open
                      </Button>
                      <Button size="small" color="inherit" onClick={() => toggleBookmarkArticle(art.slug)} sx={{ textTransform: 'none' }}>
                        Remove
                      </Button>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ ...tokens.cardSx, p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 900, mb: 2 }}>
              MCQ Practice Attempts ({progress.mcqHistory.length})
            </Typography>
            {progress.mcqHistory.length === 0 ? (
              <Box>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2 }}>
                  No practice quiz history saved yet.
                </Typography>
                <Button component={Link} to="/mcq-practice" variant="contained" size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                  Start MCQ Practice
                </Button>
              </Box>
            ) : (
              <Stack spacing={1.2}>
                {progress.mcqHistory.slice(0, 8).map((entry) => (
                  <Box
                    key={entry.id}
                    sx={{ p: 1.75, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, border: tokens.border }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                        {entry.subject}
                      </Typography>
                      <Chip label={`${entry.score}/${entry.total}`} size="small" color="primary" />
                    </Stack>
                    <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                      Difficulty: {entry.difficulty}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
