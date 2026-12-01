import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  FormControl,
  Grid,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowRight, History, Search, X } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import {
  SEARCH_CATEGORIES,
  SEARCH_SUGGESTIONS,
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  searchCatalog,
  type SearchCategory,
} from '@/lib/globalSearchIndex';
import { SUBJECT_PAGES } from '@/data/subjectCatalog';
import type { DifficultyLevel } from '@/data/interactivePracticeData';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';

export default function SearchPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState<SearchCategory>('All');
  const [difficulty, setDifficulty] = useState<'All' | DifficultyLevel>('All');
  const [subjectId, setSubjectId] = useState<string>('ALL');
  const [recent, setRecent] = useState<string[]>(() => getRecentSearches());

  const results = useMemo(
    () => searchCatalog({ query, category, difficulty, subjectId }),
    [query, category, difficulty, subjectId]
  );

  const commitSearch = (term: string) => {
    setQuery(term);
    setSearchParams(term.trim() ? { q: term.trim() } : {}, { replace: true });
    if (term.trim().length >= 2) {
      setRecent(addRecentSearch(term));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitSearch(query);
  };

  const handleClear = () => {
    setQuery('');
    setCategory('All');
    setDifficulty('All');
    setSubjectId('ALL');
    setSearchParams({}, { replace: true });
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Search Educational Resources"
        description="Search across GNITS Portal Computer Science subjects, articles, C/C++/Java/Python lessons, MCQ practice, coding challenges, and interview preparation Q&A."
        path="/search"
        noIndex
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />

      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Typography variant="h1" sx={{ fontSize: { xs: '1.8rem', md: '2.35rem' }, fontWeight: 900, mb: 1.5 }}>
          Search Computer Science Portal
        </Typography>
        <Typography variant="body1" sx={{ color: tokens.textSecondary, mb: 3 }}>
          Instantly search 100+ articles, dedicated subjects, programming lessons, MCQ topics, coding challenges, and interview questions.
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ mb: 2.5 }}>
          <TextField
            fullWidth
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search e.g. pointers, SQL joins, sliding window, polymorphism, deadlock..."
            aria-label="Global educational search"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={19} />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <Button
                    type="button"
                    size="small"
                    onClick={handleClear}
                    startIcon={<X size={15} />}
                    sx={{ textTransform: 'none', fontWeight: 700 }}
                  >
                    Clear
                  </Button>
                </InputAdornment>
              ) : undefined,
              sx: { borderRadius: '14px' },
            }}
          />
        </Box>

        <Grid container spacing={2} sx={{ mb: 2.5 }}>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="search-cat-label">Category</InputLabel>
              <Select
                labelId="search-cat-label"
                value={category}
                label="Category"
                onChange={(e) => setCategory(e.target.value as SearchCategory)}
              >
                {SEARCH_CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="search-subj-label">Subject</InputLabel>
              <Select
                labelId="search-subj-label"
                value={subjectId}
                label="Subject"
                onChange={(e) => setSubjectId(e.target.value)}
              >
                <MenuItem value="ALL">All Subjects</MenuItem>
                {SUBJECT_PAGES.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.shortTitle}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="search-diff-label">Difficulty (Exercises)</InputLabel>
              <Select
                labelId="search-diff-label"
                value={difficulty}
                label="Difficulty (Exercises)"
                onChange={(e) => setDifficulty(e.target.value as 'All' | DifficultyLevel)}
              >
                <MenuItem value="All">All Levels</MenuItem>
                <MenuItem value="Easy">Easy</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="Hard">Hard</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        {/* Suggestions & Recent Searches */}
        <Stack spacing={1.2}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>
              Suggestions:
            </Typography>
            {SEARCH_SUGGESTIONS.map((s) => (
              <Chip
                key={s}
                label={s}
                size="small"
                clickable
                onClick={() => commitSearch(s)}
                sx={{ fontWeight: 700 }}
              />
            ))}
          </Stack>

          {recent.length > 0 && (
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <History size={14} color={tokens.textMuted} />
              <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>
                Recent:
              </Typography>
              {recent.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  size="small"
                  variant="outlined"
                  clickable
                  onClick={() => commitSearch(r)}
                />
              ))}
              <Button
                size="small"
                onClick={() => {
                  clearRecentSearches();
                  setRecent([]);
                }}
                sx={{ textTransform: 'none', fontSize: '0.72rem' }}
              >
                Clear History
              </Button>
            </Stack>
          )}
        </Stack>
      </Paper>

      <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2, color: tokens.textMuted }}>
        Showing {results.length} matching resource{results.length === 1 ? '' : 's'}
      </Typography>

      {results.length === 0 ? (
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
            No Educational Content Found
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2 }}>
            Try broader terms like &ldquo;Java&rdquo;, &ldquo;Pointers&rdquo;, &ldquo;SQL&rdquo;, or reset active filters.
          </Typography>
          <Button variant="outlined" onClick={handleClear} sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            Reset Search &amp; Filters
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2.5}>
          {results.slice(0, 48).map((item) => (
            <Grid item xs={12} md={6} key={item.id}>
              <Paper
                component={Link}
                to={item.to}
                sx={{
                  ...tokens.cardSx,
                  p: 2.75,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  textDecoration: 'none',
                  color: 'inherit',
                  '&:hover': { borderColor: tokens.accent },
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <Chip label={item.category} size="small" sx={{ fontWeight: 800, color: tokens.accent }} />
                  {item.difficulty && <Chip label={item.difficulty} size="small" variant="outlined" />}
                </Stack>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.75 }}>
                  {item.title}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.6, mb: 1.5, flex: 1 }}>
                  {item.description}
                </Typography>
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: tokens.accent }}>
                  <Typography variant="caption" sx={{ fontWeight: 800 }}>
                    Open Resource
                  </Typography>
                  <ArrowRight size={14} />
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </PublicPageLayout>
  );
}
