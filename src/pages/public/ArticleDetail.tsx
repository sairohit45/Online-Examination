import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Copy,
  HelpCircle,
  Lightbulb,
  Printer,
  Share2,
  Terminal,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { LEARNING_ARTICLES, getArticleBySlug, getRelatedArticles } from '@/data/learningContent';
import { getSubjectPageById } from '@/data/subjectCatalog';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { CANONICAL_ORIGIN, SITE_NAME } from '@/config/siteConfig';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';

const TOC_ITEMS = [
  { id: 'overview', label: 'Introduction & Objectives' },
  { id: 'explanation', label: 'Detailed Explanation' },
  { id: 'concepts', label: 'Important Concepts' },
  { id: 'code-walkthrough', label: 'Code & Expected Output' },
  { id: 'applications', label: 'Applications & Mistakes' },
  { id: 'faqs', label: 'FAQs & Key Takeaways' },
];

export default function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const {
    progress,
    toggleBookmarkArticle,
    toggleCompleteArticle,
    setLastVisited,
  } = useLearningProgress();

  const article = getArticleBySlug(slug);
  const [scrollPct, setScrollPct] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!article) return;
    setLastVisited(`/learn/${article.slug}`, article.title);
  }, [article, setLastVisited]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setScrollPct(100);
        return;
      }
      setScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100))));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [slug]);

  if (!article) {
    return (
      <PublicPageLayout maxWidth="md">
        <SeoHead
          title="Learning Guide Not Found"
          description="The requested educational guide could not be found."
          noIndex
        />
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 900, mb: 1.5 }}>
            Article Not Found
          </Typography>
          <Typography variant="body1" sx={{ mb: 3, color: tokens.textSecondary }}>
            The requested tutorial could not be found. Browse all available Computer Science guides in our Learning Hub.
          </Typography>
          <Button component={Link} to="/learn" variant="contained" sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700 }}>
            Browse Learning Hub
          </Button>
        </Paper>
      </PublicPageLayout>
    );
  }

  const related = getRelatedArticles(article);
  const subject = getSubjectPageById(article.subjectId);
  const currentIdx = LEARNING_ARTICLES.findIndex((a) => a.slug === article.slug);
  const prevArticle = currentIdx > 0 ? LEARNING_ARTICLES[currentIdx - 1] : null;
  const nextArticle = currentIdx >= 0 && currentIdx < LEARNING_ARTICLES.length - 1 ? LEARNING_ARTICLES[currentIdx + 1] : null;

  const isBookmarked = progress.bookmarkedArticles.includes(article.slug);
  const isCompleted = progress.completedArticles.includes(article.slug);

  const playgroundLangMap: Record<string, string> = {
    c: 'c',
    cpp: 'cpp',
    java: 'java',
    python: 'python',
    javascript: 'js',
    js: 'js',
  };
  const playgroundLang = playgroundLangMap[article.codeExample.language.toLowerCase()];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.meaningAndIntro,
      articleSection: article.category,
      mainEntityOfPage: `${CANONICAL_ORIGIN}/learn/${article.slug}`,
      author: {
        '@type': 'Organization',
        name: `${SITE_NAME} Educational Content Team`,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: CANONICAL_ORIGIN,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${CANONICAL_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Learn', item: `${CANONICAL_ORIGIN}/learn` },
        { '@type': 'ListItem', position: 3, name: article.title, item: `${CANONICAL_ORIGIN}/learn/${article.slug}` },
      ],
    },
  ];

  const handleShare = async () => {
    const shareUrl = `${CANONICAL_ORIGIN}/learn/${article.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title, url: shareUrl });
        return;
      } catch {
        // Fall through to clipboard copy if user cancels
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(article.codeExample.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <PublicPageLayout maxWidth="md">
      <SeoHead
        title={article.title}
        description={article.meaningAndIntro}
        path={`/learn/${article.slug}`}
        ogType="article"
        structuredData={jsonLd}
      />

      {/* Reading Progress Indicator */}
      <Box
        className="no-print"
        sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, pointerEvents: 'none' }}
      >
        <LinearProgress
          variant="determinate"
          value={scrollPct}
          aria-label="Article reading progress"
          sx={{
            height: 3,
            bgcolor: 'transparent',
            '& .MuiLinearProgress-bar': {
              bgcolor: tokens.accent,
            },
          }}
        />
      </Box>

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: article.category },
        ]}
      />

      <Box component="article">
        <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 5 }, mb: 4 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
              <Chip
                label={article.category}
                size="small"
                sx={{
                  fontWeight: 800,
                  bgcolor: tokens.isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                  color: tokens.accent,
                }}
              />
              <Stack direction="row" spacing={0.6} alignItems="center">
                <Clock size={15} opacity={0.75} />
                <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>
                  {article.readingTime}
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 600 }}>
                &bull; Prepared by {SITE_NAME} Editorial Team
              </Typography>
            </Stack>

            {/* Interactive Article Actions */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap className="no-print">
              <Button
                size="small"
                variant={isBookmarked ? 'contained' : 'outlined'}
                onClick={() => toggleBookmarkArticle(article.slug)}
                startIcon={isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                {isBookmarked ? 'Bookmarked' : 'Bookmark'}
              </Button>
              <Button
                size="small"
                variant={isCompleted ? 'contained' : 'outlined'}
                color={isCompleted ? 'success' : 'primary'}
                onClick={() => toggleCompleteArticle(article.slug)}
                startIcon={<CheckCircle2 size={15} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                {isCompleted ? 'Completed' : 'Mark Complete'}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={handleShare}
                startIcon={copiedLink ? <Check size={15} /> : <Share2 size={15} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                {copiedLink ? 'Link Copied' : 'Share'}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => window.print()}
                startIcon={<Printer size={15} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                Print
              </Button>
            </Stack>
          </Stack>

          <Typography
            variant="h1"
            sx={{
              fontWeight: 900,
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              mb: 3,
              fontSize: { xs: '1.75rem', md: '2.35rem' },
            }}
          >
            {article.title}
          </Typography>

          {/* Table of Contents */}
          <Box
            component="nav"
            aria-label="Table of contents"
            className="no-print"
            sx={{
              p: 2.25,
              mb: 4,
              borderRadius: '14px',
              bgcolor: tokens.surfaceSubtle,
              border: tokens.border,
            }}
          >
            <Typography variant="caption" sx={{ display: 'block', fontWeight: 800, color: tokens.accent, mb: 1 }}>
              ON THIS PAGE
            </Typography>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              {TOC_ITEMS.map((item, idx) => (
                <Typography
                  key={item.id}
                  component="a"
                  href={`#${item.id}`}
                  variant="caption"
                  sx={{
                    textDecoration: 'none',
                    fontWeight: 700,
                    color: tokens.textSecondary,
                    '&:hover': { color: tokens.accent, textDecoration: 'underline' },
                  }}
                >
                  {idx + 1}. {item.label}
                </Typography>
              ))}
            </Stack>
          </Box>

          {/* Meaning & Introduction + Learning Objectives */}
          <Box component="section" id="overview" sx={{ mb: 4, scrollMarginTop: 90 }}>
            <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 800, mb: 1.2 }}>
              Meaning, Introduction &amp; Learning Objectives
            </Typography>
            <Typography variant="body1" sx={{ lineHeight: 1.8, color: tokens.textSecondary, mb: 2 }}>
              {article.meaningAndIntro}
            </Typography>
            {subject && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={7}>
                  <Box sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, border: tokens.border, height: '100%' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.8 }}>
                      Learning Objectives
                    </Typography>
                    {subject.learningObjectives.slice(0, 3).map((obj) => (
                      <Typography key={obj} variant="body2" sx={{ color: tokens.textSecondary, mb: 0.5 }}>
                        &bull; {obj}
                      </Typography>
                    ))}
                  </Box>
                </Grid>
                <Grid item xs={12} sm={5}>
                  <Box sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, border: tokens.border, height: '100%' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.8 }}>
                      Prerequisites
                    </Typography>
                    {subject.prerequisites.map((pre) => (
                      <Typography key={pre} variant="body2" sx={{ color: tokens.textSecondary, mb: 0.8 }}>
                        {pre}
                      </Typography>
                    ))}
                    <Button
                      component={Link}
                      to={`/subjects/${subject.slug}`}
                      size="small"
                      endIcon={<ArrowRight size={14} />}
                      sx={{ p: 0, textTransform: 'none', fontWeight: 800 }}
                    >
                      Open {subject.shortTitle} Syllabus
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            )}
          </Box>

          {/* Detailed Explanation */}
          <Box component="section" id="explanation" sx={{ mb: 4, scrollMarginTop: 90 }}>
            <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 800, mb: 1.2 }}>
              Detailed Explanation
            </Typography>
            <Typography variant="body1" sx={{ lineHeight: 1.85, color: tokens.textSecondary }}>
              {article.detailedExplanation}
            </Typography>
          </Box>

          {/* Important Concepts */}
          <Box component="section" id="concepts" sx={{ mb: 4, scrollMarginTop: 90 }}>
            <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 800, mb: 2 }}>
              Important Concepts
            </Typography>
            <Grid container spacing={2}>
              {article.importantConcepts.map((concept) => (
                <Grid item xs={12} sm={6} key={concept.name}>
                  <Box
                    sx={{
                      p: 2.2,
                      height: '100%',
                      borderRadius: '14px',
                      bgcolor: tokens.surfaceSubtle,
                      border: tokens.border,
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.6, color: tokens.accent }}>
                      {concept.name}
                    </Typography>
                    <Typography variant="body2" sx={{ lineHeight: 1.65, color: tokens.textSecondary }}>
                      {concept.description}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Practical & Code Example */}
          <Box component="section" id="code-walkthrough" sx={{ mb: 4, scrollMarginTop: 90 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1.2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Code2 size={22} color={tokens.accent} />
                <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 800 }}>
                  Practical Example &amp; Code Walkthrough
                </Typography>
              </Stack>
              {playgroundLang && (
                <Button
                  component={Link}
                  to={`/playground?lang=${playgroundLang}`}
                  size="small"
                  variant="outlined"
                  startIcon={<Terminal size={14} />}
                  className="no-print"
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
                >
                  Open {playgroundLang.toUpperCase()} Playground
                </Button>
              )}
            </Stack>

            <Typography variant="body1" sx={{ lineHeight: 1.75, mb: 2, color: tokens.textSecondary }}>
              {article.practicalExample}
            </Typography>

            <Box sx={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(42,255,255,0.18)', mb: 2 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ px: 2, py: 1, bgcolor: '#0b1326', color: '#e2e8f0' }}
              >
                <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                  {article.codeExample.language.toUpperCase()} Walkthrough
                </Typography>
                <Button
                  size="small"
                  onClick={handleCopyCode}
                  className="no-print"
                  startIcon={copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  sx={{ color: '#2affff', textTransform: 'none', fontWeight: 700, fontSize: '0.75rem' }}
                >
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </Button>
              </Stack>
              <Box
                component="pre"
                sx={{
                  p: 2.5,
                  m: 0,
                  overflowX: 'auto',
                  bgcolor: '#020617',
                  color: '#e2e8f0',
                  fontFamily: "'JetBrains Mono', Consolas, monospace",
                  fontSize: '0.84rem',
                  lineHeight: 1.6,
                }}
              >
                <code>{article.codeExample.code}</code>
              </Box>
            </Box>

            <Box
              sx={{
                p: 2,
                borderRadius: '14px',
                bgcolor: tokens.isDark ? 'rgba(16,185,129,0.08)' : 'rgba(22,163,74,0.06)',
                border: `1px solid ${tokens.isDark ? 'rgba(52,211,153,0.25)' : 'rgba(22,163,74,0.2)'}`,
                mb: 1.5,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
                Sample Output
              </Typography>
              <Box
                component="pre"
                sx={{
                  mt: 0.8,
                  mb: 0,
                  fontFamily: "'JetBrains Mono', Consolas, monospace",
                  fontSize: '0.83rem',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {article.codeExample.sampleOutput}
              </Box>
            </Box>

            <Typography variant="body2" sx={{ lineHeight: 1.7, color: tokens.textSecondary }}>
              <strong>Output explanation:</strong> {article.codeExample.outputExplanation}
            </Typography>
          </Box>

          <AdBanner />

          {/* Real-world Applications & Common Mistakes */}
          <Grid container spacing={2.5} id="applications" sx={{ mb: 4, scrollMarginTop: 90 }}>
            <Grid item xs={12} md={6}>
              <Box
                component="section"
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderRadius: '16px',
                  bgcolor: tokens.surfaceSubtle,
                  border: tokens.border,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <Compass size={18} color={tokens.accent} />
                  <Typography variant="h2" sx={{ fontSize: '1.15rem', fontWeight: 800 }}>
                    Real-World Applications
                  </Typography>
                </Stack>
                <Stack spacing={1}>
                  {article.realWorldApplications.map((app) => (
                    <Stack key={app} direction="row" spacing={1} alignItems="flex-start">
                      <CheckCircle2 size={15} color="#22c55e" style={{ marginTop: 4, flexShrink: 0 }} />
                      <Typography variant="body2" sx={{ lineHeight: 1.65, color: tokens.textSecondary }}>
                        {app}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box
                component="section"
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderRadius: '16px',
                  bgcolor: 'rgba(245,158,11,0.06)',
                  border: '1px solid rgba(245,158,11,0.22)',
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <AlertTriangle size={18} color="#f59e0b" />
                  <Typography variant="h2" sx={{ fontSize: '1.15rem', fontWeight: 800 }}>
                    Common Mistakes
                  </Typography>
                </Stack>
                <Stack spacing={1}>
                  {article.commonMistakes.map((mistake) => (
                    <Typography key={mistake} variant="body2" sx={{ lineHeight: 1.65, color: tokens.textSecondary }}>
                      &bull; {mistake}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            </Grid>
          </Grid>

          {/* FAQs */}
          <Box component="section" id="faqs" sx={{ mb: 4, scrollMarginTop: 90 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <HelpCircle size={20} color={tokens.accent} />
              <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 800 }}>
                Frequently Asked Questions
              </Typography>
            </Stack>
            <Stack spacing={2}>
              {article.faqs.map((faq) => (
                <Box
                  key={faq.question}
                  sx={{ p: 2.2, borderRadius: '14px', bgcolor: tokens.surfaceSubtle, border: tokens.border }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.6 }}>
                    {faq.question}
                  </Typography>
                  <Typography variant="body2" sx={{ lineHeight: 1.65, color: tokens.textSecondary }}>
                    {faq.answer}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>

          {/* Key Takeaways */}
          <Box
            component="section"
            id="takeaways"
            sx={{
              p: 2.5,
              borderRadius: '16px',
              bgcolor: tokens.isDark ? 'rgba(42,255,255,0.06)' : 'rgba(37,99,235,0.05)',
              border: tokens.accentBorder,
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.2 }}>
              <Lightbulb size={18} color={tokens.accent} />
              <Typography variant="h2" sx={{ fontSize: '1.15rem', fontWeight: 800 }}>
                Key Takeaways &amp; Practice Next Steps
              </Typography>
            </Stack>
            <Stack spacing={0.8} sx={{ mb: 2 }}>
              {article.keyTakeaways.map((point) => (
                <Stack key={point} direction="row" spacing={1} alignItems="flex-start">
                  <CheckCircle2 size={15} color={tokens.accent} style={{ marginTop: 4, flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ lineHeight: 1.65 }}>
                    {point}
                  </Typography>
                </Stack>
              ))}
            </Stack>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap className="no-print">
              <Button
                component={Link}
                to={`/mcq-practice?subject=${article.subjectId}`}
                variant="contained"
                size="small"
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 800, bgcolor: tokens.accent, color: tokens.accentTextOnFill }}
              >
                Practice MCQs on This Topic
              </Button>
              <Button
                component={Link}
                to="/interview-preparation"
                variant="outlined"
                size="small"
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
              >
                Interview Questions
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ my: 4 }} />

          {/* Related Learning Resources */}
          {related.length > 0 && (
            <Box component="section" sx={{ mb: 3 }}>
              <Typography variant="h2" sx={{ fontSize: '1.2rem', fontWeight: 800, mb: 2 }}>
                Related Learning Resources
              </Typography>
              <Grid container spacing={2}>
                {related.map((rel) => (
                  <Grid item xs={12} sm={4} key={rel.slug}>
                    <Paper
                      component={Link}
                      to={`/learn/${rel.slug}`}
                      sx={{
                        display: 'block',
                        p: 2,
                        height: '100%',
                        borderRadius: '14px',
                        textDecoration: 'none',
                        color: 'inherit',
                        bgcolor: tokens.surfaceSubtle,
                        border: tokens.border,
                        '&:hover': { borderColor: tokens.accent },
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.accent }}>
                        {rel.category}
                      </Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, mt: 0.5, mb: 1 }}>
                        {rel.title}
                      </Typography>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          Read article
                        </Typography>
                        <ArrowRight size={13} />
                      </Stack>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* Previous / Next Article Navigation */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ sm: 'center' }}
            spacing={1.5}
            className="no-print"
            sx={{ pt: 2, borderTop: tokens.border }}
          >
            {prevArticle ? (
              <Button
                component={Link}
                to={`/learn/${prevArticle.slug}`}
                startIcon={<ArrowLeft size={16} />}
                sx={{ textTransform: 'none', fontWeight: 700, justifyContent: 'flex-start' }}
              >
                Prev: {prevArticle.category}
              </Button>
            ) : (
              <Button
                component={Link}
                to="/learn"
                startIcon={<ArrowLeft size={16} />}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                All Learning Articles
              </Button>
            )}

            {nextArticle && (
              <Button
                component={Link}
                to={`/learn/${nextArticle.slug}`}
                endIcon={<ArrowRight size={16} />}
                sx={{ textTransform: 'none', fontWeight: 800, color: tokens.accent }}
              >
                Next: {nextArticle.category}
              </Button>
            )}
          </Stack>
        </Paper>
      </Box>
    </PublicPageLayout>
  );
}
