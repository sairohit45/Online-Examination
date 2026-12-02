import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  Pagination,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { BookOpen, Search } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import SubjectCard from '@/components/learning/SubjectCard';
import { LearningSubjectSummary, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

const CATEGORIES = [
  'All',
  'Programming',
  'Computer Science',
  'Mathematics & Engineering',
  'AI & Data Science',
  'Electronics & Engineering',
  'Laboratory Learning',
  'Humanities & Management',
  'Project & Seminar',
];

export default function AllSubjectsPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('category') || 'All';
  const [category, setCategory] = useState(CATEGORIES.includes(initialCat) ? initialCat : 'All');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<LearningSubjectSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningAPI
      .getSubjects({
        category: category === 'All' ? undefined : category,
        q: query.trim() || undefined,
        page,
        limit: 48,
      })
      .then((res) => {
        if (active && !res?.error) {
          setItems(res.items || []);
          setTotal(Number(res.total || 0));
          setTotalPages(Number(res.totalPages || 1));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, query, page]);

  const handleCategoryChange = (next: string) => {
    setCategory(next);
    setPage(1);
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'All') nextParams.delete('category');
    else nextParams.set('category', next);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title="All Engineering Subjects Catalogue"
        description="Browse every canonical subject across Computer Science, AI & Data Science, Programming, Electronics, Mathematics, Management, and Laboratories."
        path="/learning/subjects"
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          { label: 'All Subjects' },
        ]}
      />

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.35rem' }, fontWeight: 900, color: tokens.textPrimary }}>
            Complete Subject Catalogue ({total})
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
            Unified dynamic subject directory loading directly from the verified syllabus database.
          </Typography>
        </Box>
      </Stack>

      <Paper sx={{ ...tokens.cardSx, p: 2.5, mb: 4 }}>
        <TextField
          fullWidth
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Filter subjects by name or topic summary..."
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search size={18} color={tokens.textMuted} />
              </InputAdornment>
            ),
            sx: { borderRadius: '12px', mb: 2 },
          }}
        />

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Chip
                key={cat}
                label={cat}
                clickable
                onClick={() => handleCategoryChange(cat)}
                sx={{
                  fontWeight: 700,
                  bgcolor: active
                    ? tokens.isDark
                      ? 'rgba(42,255,255,0.16)'
                      : 'rgba(37,99,235,0.12)'
                    : 'transparent',
                  color: active ? tokens.accent : tokens.textSecondary,
                  border: `1px solid ${active ? tokens.accent : tokens.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}`,
                }}
              />
            );
          })}
        </Stack>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <BookOpen size={34} color={tokens.textMuted} />
          <Typography variant="h6" sx={{ fontWeight: 800, mt: 1.5 }}>
            No matching subjects found
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
            Try clearing the filter or searching across all categories.
          </Typography>
        </Paper>
      ) : (
        <>
          <Grid container spacing={2.25}>
            {items.map((subj) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={subj.slug}>
                <SubjectCard subject={subj} />
              </Grid>
            ))}
          </Grid>

          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_, next) => {
                  setPage(next);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                color="primary"
              />
            </Box>
          )}
        </>
      )}
    </PublicPageLayout>
  );
}
