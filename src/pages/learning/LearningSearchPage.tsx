import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowRight, Search } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { LearningSubjectSummary, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

export default function LearningSearchPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [unit, setUnit] = useState(searchParams.get('unit') || '');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || '');
  const [contentType, setContentType] = useState(searchParams.get('type') || 'all');

  const [subjectList, setSubjectList] = useState<LearningSubjectSummary[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    learningAPI.getSubjects({ limit: 200 }).then((r) => {
      if (!r?.error) setSubjectList(r.items || []);
    });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    learningAPI
      .search({
        q: q.trim() || undefined,
        subject: subject || undefined,
        unit: unit || undefined,
        difficulty: difficulty || undefined,
        type: contentType || 'all',
        limit: 40,
      })
      .then((res) => {
        if (active && !res?.error) {
          setResults(res.items || []);
          setTotal(Number(res.total || 0));
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, subject, unit, difficulty, contentType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (subject) next.set('subject', subject);
    if (unit) next.set('unit', unit);
    if (difficulty) next.set('difficulty', difficulty);
    if (contentType && contentType !== 'all') next.set('type', contentType);
    setSearchParams(next, { replace: true });
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Search Learning Hub"
        description="Search across subjects, syllabus units, topics, subtopics, MCQs, lab manuals, and coding challenges."
        path="/learning/search"
        noIndex
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          { label: 'Search' },
        ]}
      />

      <Typography variant="h1" sx={{ fontSize: { xs: '1.65rem', md: '2.2rem' }, fontWeight: 900, mb: 2, color: tokens.textPrimary }}>
        Global Curriculum &amp; Practice Search
      </Typography>

      {/* Section 3 Compliant Filters ONLY: Subject, Unit, Difficulty, Content Type */}
      <Paper component="form" onSubmit={handleSubmit} sx={{ ...tokens.cardSx, p: 2.5, mb: 3.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mb: 2 }}>
          <TextField
            fullWidth
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search topic names, algorithms, SQL, pointers, MCQs, or labs..."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} color={tokens.textMuted} />
                </InputAdornment>
              ),
              sx: { borderRadius: '12px' },
            }}
          />
          <Button type="submit" variant="contained" sx={{ borderRadius: '12px', px: 3, textTransform: 'none', fontWeight: 800 }}>
            Search
          </Button>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flexWrap="wrap" useFlexGap>
          <FormControl size="small" sx={{ minWidth: 210, flex: 1 }}>
            <InputLabel>Subject</InputLabel>
            <Select value={subject} label="Subject" onChange={(e) => setSubject(e.target.value)}>
              <MenuItem value="">All Subjects</MenuItem>
              {subjectList.map((s) => (
                <MenuItem key={s.slug} value={s.slug}>{s.title}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Unit</InputLabel>
            <Select value={unit} label="Unit" onChange={(e) => setUnit(e.target.value)}>
              <MenuItem value="">All Units</MenuItem>
              {[1, 2, 3, 4, 5].map((u) => (
                <MenuItem key={u} value={String(u)}>Unit {u}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Difficulty</InputLabel>
            <Select value={difficulty} label="Difficulty" onChange={(e) => setDifficulty(e.target.value)}>
              <MenuItem value="">All Levels</MenuItem>
              <MenuItem value="Beginner">Beginner</MenuItem>
              <MenuItem value="Intermediate">Intermediate</MenuItem>
              <MenuItem value="Advanced">Advanced</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Content Type</InputLabel>
            <Select value={contentType} label="Content Type" onChange={(e) => setContentType(e.target.value)}>
              <MenuItem value="all">All Results</MenuItem>
              <MenuItem value="subject">Subjects</MenuItem>
              <MenuItem value="topic">Topics</MenuItem>
              <MenuItem value="mcq">Practice / MCQs</MenuItem>
              <MenuItem value="coding">Coding Problems</MenuItem>
              <MenuItem value="lab">Lab Experiments</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : results.length === 0 ? (
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>No matching learning resources found</Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mt: 0.5 }}>
            Try broader keywords or clear the Subject/Unit filter.
          </Typography>
        </Paper>
      ) : (
        <>
          <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted, display: 'block', mb: 1.5 }}>
            Showing {results.length} of {total} results
          </Typography>
          <Stack spacing={1.25}>
            {results.map((r, idx) => (
              <Paper
                key={`${r.result_type}-${r.id}-${idx}`}
                component={Link}
                to={r.url}
                variant="outlined"
                sx={{
                  ...tokens.cardSx,
                  p: 2,
                  textDecoration: 'none',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 2,
                  '&:hover': { borderColor: tokens.accent },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                    <Chip size="small" label={r.result_type.toUpperCase()} color="primary" variant="outlined" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800 }} />
                    {r.badge && <Chip size="small" label={r.badge} sx={{ height: 20, fontSize: '0.68rem' }} />}
                    {r.has_full_content ? <Chip size="small" label="Full Tutorial" color="success" variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} /> : null}
                  </Stack>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                    {r.title}
                  </Typography>
                  {r.snippet && (
                    <Typography variant="body2" noWrap sx={{ color: tokens.textSecondary }}>
                      {r.snippet}
                    </Typography>
                  )}
                </Box>
                <ArrowRight size={16} color={tokens.accent} />
              </Paper>
            ))}
          </Stack>
        </>
      )}
    </PublicPageLayout>
  );
}
