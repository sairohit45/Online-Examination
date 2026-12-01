import { Link, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { getArticleBySlug, getRelatedArticles } from '@/data/learningContent';
import { CANONICAL_ORIGIN, SITE_NAME } from '@/config/siteConfig';
import { useThemeContext } from '@/context/ThemeContext';

export default function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const article = getArticleBySlug(slug);

  if (!article) {
    return (
      <PublicPageLayout maxWidth="md">
        <SeoHead
          title="Learning Guide Not Found"
          description="The requested educational guide could not be found."
          noIndex
        />
        <Paper sx={{ p: 5, borderRadius: '24px', textAlign: 'center' }}>
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 1.5 }}>
            Article Not Found
          </Typography>
          <Typography variant="body1" sx={{ mb: 3, opacity: 0.75 }}>
            The requested tutorial could not be found. Browse all available Computer Science guides
            in our Learning Hub.
          </Typography>
          <Button component={Link} to="/learn" variant="contained">
            Browse Learning Hub
          </Button>
        </Paper>
      </PublicPageLayout>
    );
  }

  const related = getRelatedArticles(article);

  const cardSx = {
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.meaningAndIntro,
      articleSection: article.category,
      mainEntityOfPage: `${CANONICAL_ORIGIN}/learn/${article.slug}`,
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
        {
          '@type': 'ListItem',
          position: 3,
          name: article.title,
          item: `${CANONICAL_ORIGIN}/learn/${article.slug}`,
        },
      ],
    },
  ];

  return (
    <PublicPageLayout maxWidth="md">
      <SeoHead
        title={article.title}
        description={article.meaningAndIntro}
        path={`/learn/${article.slug}`}
        ogType="article"
        structuredData={jsonLd}
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learn', to: '/learn' },
          { label: article.category },
        ]}
      />

      <Box component="article">
        <Paper sx={{ ...cardSx, p: { xs: 3, md: 5 }, mb: 4 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" sx={{ mb: 2 }}>
            <Chip
              label={article.category}
              size="small"
              sx={{
                fontWeight: 800,
                bgcolor: isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
                color: isDark ? '#2affff' : '#2563eb',
              }}
            />
            <Stack direction="row" spacing={0.6} alignItems="center">
              <Clock size={15} opacity={0.7} />
              <Typography variant="caption" sx={{ fontWeight: 600, opacity: 0.75 }}>
                {article.readingTime}
              </Typography>
            </Stack>
          </Stack>

          <Typography
            variant="h3"
            component="h1"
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

          {/* Meaning & Introduction */}
          <Box component="section" sx={{ mb: 4 }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, mb: 1.2 }}>
              Meaning and Introduction
            </Typography>
            <Typography
              variant="body1"
              sx={{
                lineHeight: 1.8,
                color: isDark ? 'rgba(255,255,255,0.82)' : 'rgba(15,23,42,0.8)',
              }}
            >
              {article.meaningAndIntro}
            </Typography>
          </Box>

          {/* Detailed Explanation */}
          <Box component="section" sx={{ mb: 4 }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, mb: 1.2 }}>
              Detailed Explanation
            </Typography>
            <Typography
              variant="body1"
              sx={{
                lineHeight: 1.85,
                color: isDark ? 'rgba(255,255,255,0.78)' : 'rgba(15,23,42,0.78)',
              }}
            >
              {article.detailedExplanation}
            </Typography>
          </Box>

          {/* Important Concepts */}
          <Box component="section" sx={{ mb: 4 }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, mb: 2 }}>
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
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 800, mb: 0.6, color: isDark ? '#2affff' : '#2563eb' }}
                    >
                      {concept.name}
                    </Typography>
                    <Typography variant="body2" sx={{ lineHeight: 1.65, opacity: 0.85 }}>
                      {concept.description}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Practical & Code Example */}
          <Box component="section" sx={{ mb: 4 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.2 }}>
              <Code2 size={22} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
                Practical Example &amp; Code Walkthrough
              </Typography>
            </Stack>
            <Typography variant="body1" sx={{ lineHeight: 1.75, mb: 2, opacity: 0.85 }}>
              {article.practicalExample}
            </Typography>

            <Box
              component="pre"
              sx={{
                p: 2.5,
                borderRadius: '14px',
                overflowX: 'auto',
                bgcolor: '#020617',
                color: '#e2e8f0',
                border: '1px solid rgba(42,255,255,0.18)',
                fontFamily: "'JetBrains Mono', Consolas, monospace",
                fontSize: '0.84rem',
                lineHeight: 1.6,
                mb: 2,
              }}
            >
              <code>{article.codeExample.code}</code>
            </Box>

            <Box
              sx={{
                p: 2,
                borderRadius: '14px',
                bgcolor: isDark ? 'rgba(16,185,129,0.08)' : 'rgba(22,163,74,0.06)',
                border: `1px solid ${isDark ? 'rgba(52,211,153,0.25)' : 'rgba(22,163,74,0.2)'}`,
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

            <Typography variant="body2" sx={{ lineHeight: 1.7, opacity: 0.85 }}>
              <strong>Output explanation:</strong> {article.codeExample.outputExplanation}
            </Typography>
          </Box>

          <AdBanner />

          {/* Real-world Applications & Common Mistakes */}
          <Grid container spacing={2.5} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <Box
                component="section"
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderRadius: '16px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <Compass size={18} color={isDark ? '#2affff' : '#2563eb'} />
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>
                    Real-World Applications
                  </Typography>
                </Stack>
                <Stack spacing={1}>
                  {article.realWorldApplications.map((app) => (
                    <Stack key={app} direction="row" spacing={1} alignItems="flex-start">
                      <CheckCircle2 size={15} color="#22c55e" style={{ marginTop: 4, flexShrink: 0 }} />
                      <Typography variant="body2" sx={{ lineHeight: 1.65 }}>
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
                  bgcolor: isDark ? 'rgba(245,158,11,0.06)' : 'rgba(245,158,11,0.06)',
                  border: '1px solid rgba(245,158,11,0.22)',
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                  <AlertTriangle size={18} color="#f59e0b" />
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>
                    Common Mistakes
                  </Typography>
                </Stack>
                <Stack spacing={1}>
                  {article.commonMistakes.map((mistake) => (
                    <Typography key={mistake} variant="body2" sx={{ lineHeight: 1.65 }}>
                      • {mistake}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            </Grid>
          </Grid>

          {/* FAQs */}
          <Box component="section" sx={{ mb: 4 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <HelpCircle size={20} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
                Frequently Asked Questions
              </Typography>
            </Stack>
            <Stack spacing={2}>
              {article.faqs.map((faq) => (
                <Box
                  key={faq.question}
                  sx={{
                    p: 2.2,
                    borderRadius: '14px',
                    bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.6 }}>
                    {faq.question}
                  </Typography>
                  <Typography variant="body2" sx={{ lineHeight: 1.65, opacity: 0.85 }}>
                    {faq.answer}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>

          {/* Key Takeaways */}
          <Box
            component="section"
            sx={{
              p: 2.5,
              borderRadius: '16px',
              bgcolor: isDark ? 'rgba(42,255,255,0.06)' : 'rgba(37,99,235,0.05)',
              border: `1px solid ${isDark ? 'rgba(42,255,255,0.2)' : 'rgba(37,99,235,0.16)'}`,
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.2 }}>
              <Lightbulb size={18} color={isDark ? '#2affff' : '#2563eb'} />
              <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>
                Key Takeaways
              </Typography>
            </Stack>
            <Stack spacing={0.8}>
              {article.keyTakeaways.map((point) => (
                <Stack key={point} direction="row" spacing={1} alignItems="flex-start">
                  <CheckCircle2
                    size={15}
                    color={isDark ? '#2affff' : '#2563eb'}
                    style={{ marginTop: 4, flexShrink: 0 }}
                  />
                  <Typography variant="body2" sx={{ lineHeight: 1.65 }}>
                    {point}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          <Divider sx={{ my: 4 }} />

          {/* Related Learning Resources */}
          {related.length > 0 && (
            <Box component="section" sx={{ mb: 3 }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 2 }}>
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
                        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                        border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                        '&:hover': {
                          borderColor: isDark ? '#2affff' : '#2563eb',
                        },
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#2affff' : '#2563eb' }}>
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

          <Button
            component={Link}
            to="/learn"
            startIcon={<ArrowLeft size={16} />}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Back to All Learning Articles
          </Button>
        </Paper>
      </Box>
    </PublicPageLayout>
  );
}
