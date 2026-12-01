import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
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
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Target,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import AdBanner from '@/components/AdBanner';
import { getNextSubjectPage, getSubjectPageById } from '@/data/subjectCatalog';
import { getArticleBySlug } from '@/data/learningContent';
import { CANONICAL_ORIGIN, SITE_NAME } from '@/config/siteConfig';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useThemeContext } from '@/context/ThemeContext';
import { useLearningProgress } from '@/context/LearningProgressContext';

export default function SubjectDetail() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const subject = getSubjectPageById(subjectId);
  const { progress, toggleCompleteSubject } = useLearningProgress();
  const isSubjectDone = subject ? progress.completedSubjects.includes(subject.id) : false;

  const [revealedPractice, setRevealedPractice] = useState<Record<number, boolean>>({});
  const [copiedCode, setCopiedCode] = useState(false);

  if (!subject) {
    return (
      <PublicPageLayout maxWidth="md">
        <SeoHead
          title="Subject Not Found"
          description="The requested Computer Science subject guide could not be found."
          noIndex
        />
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 900, mb: 1.5 }}>
            Subject Guide Not Found
          </Typography>
          <Typography variant="body1" sx={{ color: tokens.textSecondary, mb: 3 }}>
            Explore all 12 dedicated Computer Science subject pages without login.
          </Typography>
          <Button
            component={Link}
            to="/computer-science"
            variant="contained"
            startIcon={<ArrowLeft size={16} />}
            sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700 }}
          >
            View All 12 CS Subjects
          </Button>
        </Paper>
      </PublicPageLayout>
    );
  }

  const nextSubject = getNextSubjectPage(subject);
  const relatedArticles = subject.relatedArticleSlugs
    .map((slug) => getArticleBySlug(slug))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const canonicalPath = `/subjects/${subject.slug}`;
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: subject.title,
      description: subject.introduction,
      provider: {
        '@type': 'EducationalOrganization',
        name: SITE_NAME,
        sameAs: `${CANONICAL_ORIGIN}/`,
      },
      isAccessibleForFree: true,
      url: `${CANONICAL_ORIGIN}${canonicalPath}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${CANONICAL_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Computer Science', item: `${CANONICAL_ORIGIN}/computer-science` },
        { '@type': 'ListItem', position: 3, name: subject.title, item: `${CANONICAL_ORIGIN}${canonicalPath}` },
      ],
    },
  ];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(subject.codeExample.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title={`${subject.title} — Syllabus, Code Examples & Interview Prep`}
        description={subject.introduction}
        path={canonicalPath}
        structuredData={structuredData}
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Computer Science', to: '/computer-science' },
          { label: subject.shortTitle },
        ]}
      />

      {/* Hero Banner */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 5 }, mb: 4 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
          <Chip
            label={subject.track}
            size="small"
            sx={{
              fontWeight: 800,
              bgcolor: tokens.isDark ? 'rgba(42,255,255,0.12)' : 'rgba(37,99,235,0.1)',
              color: tokens.accent,
            }}
          />
          <Chip
            label="Free Public Subject Guide"
            size="small"
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        </Stack>

        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: '1.9rem', md: '2.65rem' },
            fontWeight: 900,
            lineHeight: 1.15,
            mb: 2,
          }}
        >
          {subject.title}
        </Typography>

        <Typography
          variant="body1"
          sx={{ fontSize: '1.05rem', color: tokens.textSecondary, lineHeight: 1.8, mb: 3 }}
        >
          {subject.introduction}
        </Typography>

        {subject.detailedExplanation.map((para, i) => (
          <Typography
            key={i}
            variant="body1"
            sx={{ color: tokens.textSecondary, lineHeight: 1.8, mb: i === subject.detailedExplanation.length - 1 ? 0 : 1.5 }}
          >
            {para}
          </Typography>
        ))}

        <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 3 }}>
          <Button
            variant={isSubjectDone ? 'contained' : 'outlined'}
            size="small"
            color={isSubjectDone ? 'success' : 'primary'}
            startIcon={<CheckCircle2 size={15} />}
            onClick={() => toggleCompleteSubject(subject.id)}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            {isSubjectDone ? 'Subject Completed' : 'Mark Subject Complete'}
          </Button>
          <Button
            component={Link}
            to="/mcq-practice"
            size="small"
            variant="outlined"
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            Practice MCQs
          </Button>
          <Button
            component={Link}
            to="/playground"
            size="small"
            variant="outlined"
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
          >
            Open Coding Playground
          </Button>
        </Stack>
      </Paper>

      {/* Learning Objectives & Prerequisites */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={7}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 3.5 }, height: '100%' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
              <Target size={20} color={tokens.accent} />
              <Typography variant="h2" sx={{ fontSize: '1.25rem', fontWeight: 800 }}>
                Learning Objectives
              </Typography>
            </Stack>
            <Stack component="ul" spacing={1.2} sx={{ pl: 2.2, m: 0 }}>
              {subject.learningObjectives.map((obj) => (
                <Typography
                  key={obj}
                  component="li"
                  variant="body2"
                  sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}
                >
                  {obj}
                </Typography>
              ))}
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={5}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 3.5 }, height: '100%' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
              <Compass size={20} color={tokens.accent} />
              <Typography variant="h2" sx={{ fontSize: '1.25rem', fontWeight: 800 }}>
                Prerequisites
              </Typography>
            </Stack>
            <Stack component="ul" spacing={1.2} sx={{ pl: 2.2, m: 0, mb: 2 }}>
              {subject.prerequisites.map((pre) => (
                <Typography
                  key={pre}
                  component="li"
                  variant="body2"
                  sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}
                >
                  {pre}
                </Typography>
              ))}
            </Stack>
            <Button
              component={Link}
              to="/programming"
              size="small"
              variant="outlined"
              endIcon={<ArrowRight size={14} />}
              sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
            >
              Review Programming Fundamentals
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Topic-wise Syllabus */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2.5 }}>
          <Layers size={22} color={tokens.accent} />
          <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900 }}>
            Topic-Wise Syllabus
          </Typography>
        </Stack>
        <Grid container spacing={2.5}>
          {subject.syllabus.map((mod) => (
            <Grid item xs={12} md={6} key={mod.unit}>
              <Box
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderRadius: '14px',
                  bgcolor: tokens.surfaceSubtle,
                  border: tokens.border,
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.accent, mb: 1 }}>
                  {mod.unit}
                </Typography>
                <Stack spacing={0.8}>
                  {mod.topics.map((t) => (
                    <Stack key={t} direction="row" spacing={1} alignItems="flex-start">
                      <CheckCircle2 size={15} color={tokens.isDark ? '#34d399' : '#16a34a'} style={{ marginTop: 4, flexShrink: 0 }} />
                      <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                        {t}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Visual Architecture Diagram & Code Example */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1.5 }}>
          <Code2 size={22} color={tokens.accent} />
          <Typography variant="h2" sx={{ fontSize: '1.45rem', fontWeight: 900 }}>
            Practical Concept, Diagram &amp; Verified Code
          </Typography>
        </Stack>
        <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 3 }}>
          <strong>Practical Scenario:</strong> {subject.practicalExample}
        </Typography>

        {/* Architecture Diagram */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, color: tokens.accent }}>
            Architecture Diagram — {subject.diagramTitle}
          </Typography>
          <Box
            component="pre"
            aria-label={subject.diagramTitle}
            sx={{
              p: 2.5,
              m: 0,
              borderRadius: '14px',
              bgcolor: '#080e1c',
              color: '#7dd3fc',
              border: '1px solid rgba(42,255,255,0.22)',
              fontFamily: 'monospace',
              fontSize: '0.84rem',
              lineHeight: 1.55,
              overflowX: 'auto',
            }}
          >
            {subject.diagramAscii}
          </Box>
        </Box>

        {/* Verified Code Block */}
        <Box sx={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(42,255,255,0.2)' }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ px: 2.5, py: 1.2, bgcolor: '#0b1326', color: '#e2e8f0' }}
          >
            <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
              {subject.codeExample.filename} ({subject.codeExample.language.toUpperCase()})
            </Typography>
            <Button
              size="small"
              onClick={handleCopyCode}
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
              bgcolor: '#060a14',
              color: '#f8fafc',
              fontFamily: 'monospace',
              fontSize: '0.86rem',
              lineHeight: 1.6,
              overflowX: 'auto',
            }}
          >
            {subject.codeExample.code}
          </Box>
          <Box sx={{ px: 2.5, py: 2, bgcolor: '#0d172d', color: '#cbd5e1', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <Typography variant="caption" sx={{ display: 'block', fontWeight: 800, color: '#34d399', mb: 0.6 }}>
              EXPECTED OUTPUT
            </Typography>
            <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.84rem', overflowX: 'auto' }}>
              {subject.codeExample.expectedOutput}
            </Box>
          </Box>
        </Box>

        <Alert severity="info" sx={{ mt: 2.5, borderRadius: '12px' }}>
          <strong>How it works:</strong> {subject.codeExample.explanation}
        </Alert>
      </Paper>

      <AdBanner />

      {/* Common Mistakes */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2 }}>
          <AlertTriangle size={22} color="#f59e0b" />
          <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900 }}>
            Common Mistakes to Avoid
          </Typography>
        </Stack>
        <Stack spacing={1.2}>
          {subject.commonMistakes.map((mistake) => (
            <Box
              key={mistake}
              sx={{
                p: 2,
                borderRadius: '12px',
                bgcolor: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.25)',
              }}
            >
              <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}>
                {mistake}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Paper>

      {/* Practice & Interview Questions */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 3.5 }, height: '100%' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <BookOpen size={20} color={tokens.accent} />
              <Typography variant="h2" sx={{ fontSize: '1.25rem', fontWeight: 900 }}>
                Practice Self-Check Questions
              </Typography>
            </Stack>
            <Stack spacing={2}>
              {subject.practiceQuestions.map((pq, idx) => {
                const open = Boolean(revealedPractice[idx]);
                return (
                  <Box
                    key={pq.question}
                    sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, border: tokens.border }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                      Q{idx + 1}. {pq.question}
                    </Typography>
                    <Button
                      size="small"
                      onClick={() => setRevealedPractice((p) => ({ ...p, [idx]: !p[idx] }))}
                      startIcon={open ? <EyeOff size={14} /> : <Eye size={14} />}
                      sx={{ textTransform: 'none', fontWeight: 700, p: 0 }}
                    >
                      {open ? 'Hide Solution' : 'Reveal Answer'}
                    </Button>
                    {open && (
                      <Typography variant="body2" sx={{ mt: 1, color: tokens.textSecondary, lineHeight: 1.65 }}>
                        {pq.answer}
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 3.5 }, height: '100%' }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <HelpCircle size={20} color={tokens.accent} />
              <Typography variant="h2" sx={{ fontSize: '1.25rem', fontWeight: 900 }}>
                Technical Interview Questions
              </Typography>
            </Stack>
            <Stack spacing={2}>
              {subject.interviewQuestions.map((iq) => (
                <Box
                  key={iq.question}
                  sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, border: tokens.border }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.6 }}>
                    {iq.question}
                  </Typography>
                  <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65 }}>
                    {iq.answer}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* FAQs */}
      {subject.faqs.length > 0 && (
        <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
          <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 2 }}>
            Frequently Asked Questions
          </Typography>
          <Stack spacing={2} divider={<Divider />}>
            {subject.faqs.map((faq) => (
              <Box key={faq.question}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
                  {faq.question}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}>
                  {faq.answer}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}

      {/* Related Articles & Next Learning Steps */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 } }}>
        <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 2 }}>
          Related Articles &amp; Next Learning Steps
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {relatedArticles.map((art) => (
            <Grid item xs={12} md={6} key={art.slug}>
              <Paper
                component={Link}
                to={`/learn/${art.slug}`}
                sx={{
                  p: 2.5,
                  display: 'block',
                  textDecoration: 'none',
                  color: 'inherit',
                  borderRadius: '14px',
                  bgcolor: tokens.surfaceSubtle,
                  border: tokens.border,
                  '&:hover': { borderColor: tokens.accent },
                }}
              >
                <Chip label={art.readingTime} size="small" sx={{ mb: 1, fontWeight: 700 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.5 }}>
                  {art.title}
                </Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                  {art.meaningAndIntro}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'center' }}>
          <Button
            component={Link}
            to="/computer-science"
            variant="outlined"
            startIcon={<ArrowLeft size={16} />}
            sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700 }}
          >
            All 12 CS Subjects
          </Button>
          {nextSubject && (
            <Button
              component={Link}
              to={`/subjects/${nextSubject.slug}`}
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
              Next Subject: {nextSubject.shortTitle}
            </Button>
          )}
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
