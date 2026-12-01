import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Terminal,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { PROGRAMMING_TRACKS } from '@/data/programmingCurriculum';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';
import { useLearningProgress } from '@/context/LearningProgressContext';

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
  const tokens = getSurfaceTokens(mode);
  const { progress, toggleCompleteTopic } = useLearningProgress();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialLang = (searchParams.get('lang') || 'c').toLowerCase();
  const validLang = PROGRAMMING_TRACKS.some((t) => t.id === initialLang) ? initialLang : 'c';

  const [activeTrackId, setActiveTrackId] = useState<'c' | 'cpp' | 'java' | 'python'>(
    validLang as 'c' | 'cpp' | 'java' | 'python'
  );
  const [topicIdx, setTopicIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const activeTrack = useMemo(
    () => PROGRAMMING_TRACKS.find((t) => t.id === activeTrackId) || PROGRAMMING_TRACKS[0],
    [activeTrackId]
  );

  const safeTopicIdx = Math.min(topicIdx, activeTrack.topics.length - 1);
  const activeTopic = activeTrack.topics[safeTopicIdx];
  const topicKey = `${activeTrack.id}:${activeTopic.id}`;
  const isTopicCompleted = progress.completedTopics.includes(topicKey);

  const selectTrack = (langId: 'c' | 'cpp' | 'java' | 'python') => {
    setActiveTrackId(langId);
    setTopicIdx(0);
    setSearchParams({ lang: langId }, { replace: true });
    setCopied(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeTopic.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Programming Tutorials — Complete C, C++, Java & Python Tracks"
        description="Interactive 60-topic programming curriculum covering C (12 topics), C++ (13 topics), Java (17 topics), and Python (18 topics) with verified code examples and expected outputs."
        path="/programming"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Programming' }]} />

      <Box sx={{ mb: 4 }}>
        <Typography variant="h1" sx={{ fontSize: { xs: '1.9rem', md: '2.5rem' }, fontWeight: 900, mb: 1.5 }}>
          Programming Tutorials: C, C++, Java &amp; Python
        </Typography>
        <Typography variant="body1" sx={{ maxWidth: 820, lineHeight: 1.75, color: tokens.textSecondary }}>
          Structured, topic-by-topic lessons covering C (12 topics), C++ &amp; STL (13 topics), Java &amp; JDBC
          (17 topics), and Python + Data Foundations (18 topics)—every lesson includes verified code examples,
          expected output, and common exam pitfalls.
        </Typography>
      </Box>

      {/* Language Tabs */}
      <Paper sx={{ ...tokens.cardSx, p: 1.5, mb: 3 }}>
        <Tabs
          value={activeTrackId}
          onChange={(_, val) => selectTrack(val)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Select programming language curriculum"
        >
          {PROGRAMMING_TRACKS.map((track) => (
            <Tab
              key={track.id}
              value={track.id}
              label={track.shortLabel}
              sx={{ textTransform: 'none', fontWeight: 800, minHeight: 44 }}
            />
          ))}
        </Tabs>
      </Paper>

      {/* Interactive Track Explorer */}
      <Grid container spacing={3} sx={{ mb: 6 }}>
        {/* Topic Selector List */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ ...tokens.cardSx, p: 2, height: '100%' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 1, pb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
                {activeTrack.label}
              </Typography>
              <Chip label={`${activeTrack.topicCount} Topics`} size="small" sx={{ fontWeight: 800 }} />
            </Stack>
            <Typography variant="caption" sx={{ display: 'block', px: 1, pb: 1.5, color: tokens.textSecondary }}>
              {activeTrack.tagline}
            </Typography>
            <List
              dense
              sx={{ maxHeight: { md: 540 }, overflowY: 'auto', pr: 0.5 }}
              aria-label={`${activeTrack.label} topic list`}
            >
              {activeTrack.topics.map((topic, index) => {
                const selected = index === safeTopicIdx;
                const itemDone = progress.completedTopics.includes(`${activeTrack.id}:${topic.id}`);
                return (
                  <ListItemButton
                    key={topic.id}
                    selected={selected}
                    onClick={() => {
                      setTopicIdx(index);
                      setCopied(false);
                    }}
                    sx={{
                      borderRadius: '10px',
                      mb: 0.5,
                      border: selected ? tokens.accentBorder : '1px solid transparent',
                    }}
                  >
                    <ListItemText
                      primary={`${index + 1}. ${topic.title}`}
                      primaryTypographyProps={{
                        fontSize: '0.86rem',
                        fontWeight: selected ? 800 : 600,
                      }}
                    />
                    {itemDone && (
                      <CheckCircle2
                        size={14}
                        color={tokens.isDark ? '#34d399' : '#16a34a'}
                        aria-label="Completed"
                        style={{ flexShrink: 0, marginLeft: 6 }}
                      />
                    )}
                  </ListItemButton>
                );
              })}
            </List>
          </Paper>
        </Grid>

        {/* Active Topic Lesson Panel */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 2.5, md: 4 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
              <Chip
                icon={<Code2 size={14} />}
                label={`${activeTrack.label} • Lesson ${safeTopicIdx + 1} of ${activeTrack.topics.length}`}
                size="small"
                sx={{
                  fontWeight: 800,
                  bgcolor: tokens.isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                  color: tokens.accent,
                }}
              />
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Button
                  variant={isTopicCompleted ? 'contained' : 'outlined'}
                  color={isTopicCompleted ? 'success' : 'primary'}
                  size="small"
                  startIcon={<CheckCircle2 size={14} />}
                  onClick={() => toggleCompleteTopic(topicKey)}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  {isTopicCompleted ? 'Completed' : 'Mark Complete'}
                </Button>
                <Button
                  component={Link}
                  to={`/playground?lang=${activeTrack.id}`}
                  size="small"
                  variant="outlined"
                  startIcon={<Terminal size={14} />}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  Try in Playground
                </Button>
                <Button
                  component={Link}
                  to={`/subjects/${activeTrack.subjectSlug}`}
                  size="small"
                  endIcon={<ArrowRight size={14} />}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  Full Subject Guide
                </Button>
              </Stack>
            </Stack>

            <Typography variant="h2" sx={{ fontSize: { xs: '1.45rem', md: '1.85rem' }, fontWeight: 900, mb: 1 }}>
              {activeTopic.title}
            </Typography>
            <Typography variant="subtitle1" sx={{ color: tokens.accent, fontWeight: 700, mb: 2 }}>
              {activeTopic.summary}
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.8, mb: 3 }}>
              {activeTopic.explanation}
            </Typography>

            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                Key Takeaways
              </Typography>
              <Stack spacing={0.8}>
                {activeTopic.keyPoints.map((pt) => (
                  <Stack key={pt} direction="row" spacing={1} alignItems="flex-start">
                    <CheckCircle2 size={15} color={tokens.isDark ? '#34d399' : '#16a34a'} style={{ marginTop: 4, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                      {pt}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>

            {/* Code Example */}
            <Box sx={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(42,255,255,0.2)', mb: 2.5 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ px: 2, py: 1, bgcolor: '#0b1326', color: '#e2e8f0' }}
              >
                <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                  {activeTrack.label} Example
                </Typography>
                <Button
                  size="small"
                  onClick={handleCopy}
                  startIcon={copied ? <Check size={14} /> : <Copy size={14} />}
                  sx={{ color: '#2affff', textTransform: 'none', fontWeight: 700, fontSize: '0.75rem' }}
                >
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </Stack>
              <Box
                component="pre"
                sx={{
                  p: 2,
                  m: 0,
                  bgcolor: '#060a14',
                  color: '#f8fafc',
                  fontFamily: 'monospace',
                  fontSize: '0.84rem',
                  lineHeight: 1.55,
                  overflowX: 'auto',
                }}
              >
                {activeTopic.code}
              </Box>
              <Box sx={{ px: 2, py: 1.5, bgcolor: '#0d172d', color: '#cbd5e1', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <Typography variant="caption" sx={{ display: 'block', fontWeight: 800, color: '#34d399', mb: 0.4 }}>
                  EXPECTED OUTPUT
                </Typography>
                <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.82rem', overflowX: 'auto' }}>
                  {activeTopic.output}
                </Box>
              </Box>
            </Box>

            <Alert severity="warning" sx={{ mb: 3, borderRadius: '12px' }}>
              <strong>Common Pitfall:</strong> {activeTopic.pitfall}
            </Alert>

            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mt: 'auto', pt: 2, borderTop: tokens.border }}
            >
              <Button
                variant="outlined"
                size="small"
                disabled={safeTopicIdx === 0}
                onClick={() => setTopicIdx((i) => Math.max(0, i - 1))}
                startIcon={<ArrowLeft size={15} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                Previous Topic
              </Button>
              <Button
                variant="contained"
                size="small"
                disabled={safeTopicIdx >= activeTrack.topics.length - 1}
                onClick={() => setTopicIdx((i) => Math.min(activeTrack.topics.length - 1, i + 1))}
                endIcon={<ArrowRight size={15} />}
                sx={{
                  borderRadius: '10px',
                  textTransform: 'none',
                  fontWeight: 800,
                  bgcolor: tokens.accent,
                  color: tokens.accentTextOnFill,
                }}
              >
                Next Topic
              </Button>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <AdBanner />

      {/* Language Comparison */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mt: 4 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2.5 }}>
          <Terminal size={22} color={tokens.accent} />
          <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900 }}>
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
                  bgcolor: tokens.surfaceSubtle,
                  border: tokens.border,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 900 }}>
                    {row.language}
                  </Typography>
                  <Chip label={row.paradigm} size="small" />
                </Stack>
                <Typography variant="body2" sx={{ mb: 1, color: tokens.textSecondary }}>
                  <strong>Strength:</strong> {row.strength}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.accent }}>
                  <strong>Exam tip:</strong> {row.examTip}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
          <Button
            component={Link}
            to="/learn"
            variant="outlined"
            startIcon={<BookOpen size={16} />}
            sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700 }}
          >
            Browse Full Technical Articles
          </Button>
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
            Explore Coding Practice Curriculum
          </Button>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
