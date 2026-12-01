import { Box, Paper, Stack, Typography, Chip, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, ShieldAlert, ArrowRight } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { useThemeContext } from '@/context/ThemeContext';
import { SITE_NAME, SUPPORT_EMAIL } from '@/config/siteConfig';

export default function Disclaimer() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const cardSx = {
    p: { xs: 3, md: 5 },
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  const sectionHeadingSx = {
    fontWeight: 800,
    fontSize: '1.22rem',
    color: isDark ? '#ffffff' : '#0f172a',
    mb: 1.25,
  };

  const bodySx = {
    color: isDark ? 'rgba(255,255,255,0.76)' : 'rgba(15,23,42,0.78)',
    lineHeight: 1.8,
  };

  return (
    <PublicPageLayout maxWidth="md">
      <SeoHead
        title="Disclaimer"
        description="Read the educational purpose, content accuracy, external links, third-party advertising, and examination responsibility disclaimer for GNITS Portal."
        path="/disclaimer"
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Disclaimer' },
        ]}
      />

      <Paper sx={cardSx}>
        <Stack spacing={4}>
          <Box>
            <Chip
              icon={<ShieldAlert size={14} />}
              label="Legal & Academic Notice"
              size="small"
              sx={{
                mb: 2,
                fontWeight: 700,
                bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.1)',
                color: isDark ? '#2affff' : '#2563eb',
              }}
            />
            <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, fontWeight: 900, mb: 1 }}>
              Platform Disclaimer
            </Typography>
            <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.55)' }}>
              Last Updated: December 2026 &bull; Applies to {SITE_NAME} public learning pages and institutional examination modules
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={sectionHeadingSx}>
              1. Educational Purpose Only
            </Typography>
            <Typography sx={bodySx}>
              All articles, programming guides, computer science notes, sample problems, and study roadmaps published on the
              public sections of {SITE_NAME} are intended strictly for general educational and exam-preparation purposes.
              Studying materials on this platform does not by itself guarantee academic grades, university credit,
              professional certification, or employment placement outcomes.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={sectionHeadingSx}>
              2. Accuracy and Completeness of Learning Resources
            </Typography>
            <Typography sx={bodySx}>
              Every tutorial, code walkthrough, complexity note, and FAQ on {SITE_NAME} is authored and reviewed with care.
              However, programming languages, compiler standards (such as C11/C17, C++17/C++20, Java LTS, and Python 3),
              frameworks, and syllabi evolve over time. While we aim to keep content accurate and up to date,
              {SITE_NAME} makes no absolute warranty of completeness or error-free execution across every environment.
              Students and developers should always test code and verify production or safety-critical requirements against
              official language and institutional documentation.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={sectionHeadingSx}>
              3. External Links and Third-Party Websites
            </Typography>
            <Typography sx={bodySx}>
              Public study pages and footer resources may contain links to external documentation, third-party tools, or
              partner services. Once you leave {SITE_NAME} via an external hyperlink, we have no control over the availability,
              editorial standards, security practices, or privacy policies of those external domains. Inclusion of any external
              link does not imply institutional endorsement.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={sectionHeadingSx}>
              4. Third-Party Content and Advertising Notice
            </Typography>
            <Typography sx={bodySx}>
              When advertising via Google AdSense is enabled on eligible public educational pages, ad units are clearly
              separated from tutorials, subject indexes, and navigation controls. Third-party advertisers remain solely
              responsible for the accuracy, claims, and compliance of advertised products or services. Advertising is strictly
              disabled inside student login screens, admin login screens, student dashboards, active online examinations,
              coding assessment interfaces, and private account routes.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={sectionHeadingSx}>
              5. Examination-Related Responsibilities
            </Typography>
            <Typography sx={bodySx}>
              Public sample problems and study articles never expose confidential institutional question papers or live exam
              keys. When a registered student attends an official scheduled quiz or coding assessment through the student
              portal, it is the candidate&apos;s responsibility to verify exam timings, follow invigilator or faculty
              instructions, maintain a stable network connection and charged device, and uphold academic integrity. Technical
              incidents during a scheduled examination should be reported immediately to the assigned examination coordinator or
              via{' '}
              <Typography component="a" href={`mailto:${SUPPORT_EMAIL}`} sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                {SUPPORT_EMAIL}
              </Typography>
              .
            </Typography>
          </Box>

          <Box
            sx={{
              p: 2.5,
              borderRadius: '14px',
              bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
            }}
          >
            <Stack direction="row" spacing={1.5} alignItems="flex-start">
              <AlertTriangle size={20} color="#f59e0b" style={{ flexShrink: 0, marginTop: 3 }} />
              <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.82)' : '#78350f', lineHeight: 1.7 }}>
                Notice a factual error, broken code snippet, or syllabus update in any tutorial? Please report it through our{' '}
                <Link to="/contact" style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                  Contact page
                </Link>{' '}
                so our content maintainers can review and correct it promptly.
              </Typography>
            </Stack>
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              component={Link}
              to="/learn"
              variant="contained"
              startIcon={<BookOpen size={16} />}
              sx={{
                borderRadius: '12px',
                fontWeight: 700,
                bgcolor: isDark ? '#2affff' : '#2563eb',
                color: isDark ? '#0B1220' : '#ffffff',
                '&:hover': { bgcolor: isDark ? '#00e5e5' : '#1d4ed8' },
              }}
            >
              Browse Learning Hub
            </Button>
            <Button
              component={Link}
              to="/privacy-policy"
              variant="outlined"
              endIcon={<ArrowRight size={16} />}
              sx={{
                borderRadius: '12px',
                fontWeight: 700,
                borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.2)',
                color: isDark ? '#e2e8f0' : '#1e293b',
              }}
            >
              Read Privacy Policy
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
