import { Box, Typography, Paper, Stack, Chip } from '@mui/material';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { useThemeContext } from '@/context/ThemeContext';
import { SITE_NAME, SUPPORT_EMAIL } from '@/config/siteConfig';

export default function TermsAndConditions() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const cardSx = {
    p: { xs: 3, md: 5 },
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
  };

  const headingSx = {
    fontWeight: 800,
    fontSize: '1.22rem',
    color: isDark ? '#ffffff' : '#0f172a',
    mb: 1.25,
  };

  const textSx = {
    color: isDark ? 'rgba(255,255,255,0.76)' : 'rgba(15,23,42,0.78)',
    lineHeight: 1.8,
  };

  return (
    <PublicPageLayout maxWidth="md">
      <SeoHead
        title="Terms and Conditions"
        description="Terms and Conditions for GNITS Portal covering website usage, student/admin account responsibilities, online examination rules, intellectual property, acceptable use, and liability."
        path="/terms-and-conditions"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Terms & Conditions' }]} />

      <Paper sx={cardSx}>
        <Stack spacing={4}>
          <Box>
            <Chip
              icon={<FileText size={14} />}
              label="Terms of Service"
              size="small"
              sx={{
                mb: 2,
                fontWeight: 700,
                bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.1)',
                color: isDark ? '#2affff' : '#2563eb',
              }}
            />
            <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, fontWeight: 900, mb: 1 }}>
              Terms and Conditions
            </Typography>
            <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.55)' }}>
              Last Updated: December 2026 &bull; Governing access to {SITE_NAME}
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              1. Acceptance and Website Usage
            </Typography>
            <Typography sx={textSx}>
              By accessing public educational content or logging into the student/administrator portals of {SITE_NAME}, you agree
              to follow these Terms and Conditions and applicable institutional guidelines. You are granted a limited,
              non-exclusive, non-transferable license to view public Computer Science articles and study materials for personal,
              non-commercial academic preparation.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              2. Account Responsibilities
            </Typography>
            <Typography sx={textSx}>
              Students and faculty granted access to private portals must provide accurate registration details (including valid
              institutional roll numbers and email addresses) and safeguard login credentials. Sharing accounts, impersonating
              another candidate, or permitting unauthorized users to submit assessments on your behalf is strictly prohibited.
              Report suspected credential compromise immediately to{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                {SUPPORT_EMAIL}
              </a>
              .
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              3. Examination Rules and Academic Integrity
            </Typography>
            <Typography sx={textSx}>
              During scheduled quizzes and coding examinations on {SITE_NAME}, candidates must comply with all proctoring,
              browser-window, and timing constraints communicated by faculty coordinators. Copying exam questions, seeking
              external assistance, automating answers, tampering with timers or API requests, or bypassing submission rules may
              result in automated disqualification, score invalidation, and institutional disciplinary action.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              4. Intellectual Property Rights
            </Typography>
            <Typography sx={textSx}>
              Platform design, branding, original Computer Science educational articles, study guides, structured question banks,
              and assessment software belong to {SITE_NAME} and respective academic authors. Small code examples published inside
              public tutorials may be practiced freely for individual study, but bulk republishing, mirror scraping, or
              commercial resale of site content is not permitted.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              5. Acceptable Use and Security Conduct
            </Typography>
            <Typography sx={textSx}>
              Users must not attempt to probe, overload, inject malicious payloads into coding sandboxes, scrape site routes with
              automated bots against `robots.txt` policies, interfere with legitimate student assessments, or generate fraudulent
              interactions or invalid clicks on advertisements when present.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              6. Limitation of Liability
            </Typography>
            <Typography sx={textSx}>
              {SITE_NAME} provides educational materials and assessment software on an &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo; basis. To the fullest extent permitted by law, {SITE_NAME} and its maintainers shall not be liable
              for indirect, incidental, or consequential damages arising from temporary hosting outages, local internet failures,
              or third-party code execution delays. Please also review our{' '}
              <Link to="/disclaimer" style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                Platform Disclaimer
              </Link>
              .
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              7. Changes to Terms
            </Typography>
            <Typography sx={textSx}>
              We may revise these Terms and Conditions as new academic modules, security controls, or regulatory requirements are
              introduced. Updated terms become effective upon posting on this page with a revised &ldquo;Last Updated&rdquo; date.
              Continued use of the website following updates constitutes acceptance of the revised terms.
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
