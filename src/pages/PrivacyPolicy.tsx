import { Box, Typography, Paper, Stack, Button, Chip } from '@mui/material';
import { Link } from 'react-router-dom';
import { ShieldCheck, Cookie } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { useThemeContext } from '@/context/ThemeContext';
import { useCookieConsent } from '@/context/CookieConsentContext';
import { CANONICAL_ORIGIN, SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from '@/config/siteConfig';

export default function PrivacyPolicy() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const { openPreferences } = useCookieConsent();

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
        title="Privacy Policy & Cookie Disclosure"
        description="Privacy Policy for GNITS Portal explaining registration data, examination records, essential storage, Google AdSense advertising cookies, consent preferences, retention, and user rights."
        path="/privacy-policy"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]} />

      <Paper sx={cardSx}>
        <Stack spacing={4}>
          <Box>
            <Chip
              icon={<ShieldCheck size={14} />}
              label="Privacy & Data Protection"
              size="small"
              sx={{
                mb: 2,
                fontWeight: 700,
                bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.1)',
                color: isDark ? '#2affff' : '#2563eb',
              }}
            />
            <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, fontWeight: 900, mb: 1 }}>
              Privacy Policy
            </Typography>
            <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.55)' }}>
              Effective Date: December 2026 &bull; Website: {CANONICAL_ORIGIN}
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              1. Scope and Overview
            </Typography>
            <Typography sx={textSx}>
              This Privacy Policy describes how {SITE_NAME} (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the platform&rdquo;)
              handles personal and technical information across both our publicly accessible educational pages (learning articles,
              programming guides, and resources) and our authenticated student/administrator examination portal. We describe
              only the data collection, cookies, and security mechanisms actually implemented on this site.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              2. Information Collected
            </Typography>
            <Typography sx={textSx}>
              Visitors may browse public educational articles without registering an account. When you register for or log in to
              an institutional examination or workshop account, or when infrastructure serves web requests, the following
              categories of information may be processed:
              <br />
              &bull; <strong>Account Registration Information:</strong> Full name, student roll number, branch/department, email
              address, and securely hashed login credentials provided during account registration.
              <br />
              &bull; <strong>Examination &amp; Student Activity Records:</strong> Quiz answers, coding assessment source code,
              auto-graded test case outcomes, timestamps, score histories, and workshop registration entries submitted while
              logged in.
              <br />
              &bull; <strong>Browser Preferences:</strong> Local theme mode (`light` or `dark`) and your cookie consent choices
              stored in browser storage.
              <br />
              &bull; <strong>Server &amp; Network Logs:</strong> Standard HTTP metadata (IP address, browser user-agent, timestamp,
              request path) processed briefly by hosting and API servers for availability, rate limiting, and security.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              3. Student Information &amp; Public Privacy Separation
            </Typography>
            <Typography sx={textSx}>
              Student examination profiles, individual quiz answers, code submissions, and scores are restricted to
              authenticated routes and accessible only to the logged-in student and authorized institutional administrators.
              Private student data is never published on public learning pages or exposed to search engines, and authenticated
              student/admin routes explicitly apply `noindex, nofollow` controls.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              4. Cookies and Browser Storage
            </Typography>
            <Typography sx={textSx}>
              {SITE_NAME} distinguishes between essential storage and optional third-party cookies:
              <br />
              &bull; <strong>Strictly Necessary Storage:</strong> Authentication tokens (`JWT`), session context, selected UI
              theme, and your saved consent record (`gnits_cookie_consent_v1`) required to keep logins working and remember
              your privacy choice.
              <br />
              &bull; <strong>Optional Advertising Cookies:</strong> When Google AdSense is enabled on eligible public educational
              pages, Google and its partners may use cookies or device identifiers according to your consent selection.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              5. Analytics Disclosure
            </Typography>
            <Typography sx={textSx}>
              At the present time, {SITE_NAME} does <strong>not</strong> load third-party behavioral website analytics trackers
              such as Google Analytics in the client application. Our Cookie Preferences dialog provides an explicit Analytics
              toggle so that if aggregate educational analytics are added in the future, they remain disabled unless you opt in.
              Standard hosting diagnostics on Vercel and backend server logs remain limited to operational reliability and security.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              6. Third-Party Services
            </Typography>
            <Typography sx={textSx}>
              To operate the web application reliably, {SITE_NAME} integrates with established infrastructure providers, each
              governed by its own privacy terms:
              <br />
              &bull; <strong>Hosting &amp; API Delivery:</strong> Vercel (frontend hosting/CDN) and Node.js backend + SQL database
              infrastructure.
              <br />
              &bull; <strong>Code Execution Sandbox:</strong> When authenticated students run coding exercises, submitted source
              code and standard input/output may be processed via configured code execution services (such as Judge0).
              <br />
              &bull; <strong>Transactional Email Services:</strong> Used solely for account verification, OTP codes, or
              examination/workshop notifications when enabled.
              <br />
              &bull; <strong>Google AdSense:</strong> Monetization script loaded for site verification and optional public-page
              display ads once approved.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              7. Google AdSense &amp; Advertising Cookies
            </Typography>
            <Typography sx={textSx}>
              {SITE_NAME} participates in Google AdSense (Publisher ID: `ca-pub-5986260898884554`). When AdSense display ads are
              active on approved public educational pages:
              <br />
              &bull; Google uses cookies to serve ads on this site and across partner properties based on prior visits or contextual
              topic relevance.
              <br />
              &bull; Visitors may opt out of personalized advertising by updating their choices in our{' '}
              <Typography
                component="button"
                type="button"
                onClick={openPreferences}
                sx={{
                  background: 'none',
                  border: 'none',
                  p: 0,
                  font: 'inherit',
                  fontWeight: 700,
                  cursor: 'pointer',
                  color: isDark ? '#2affff' : '#2563eb',
                  textDecoration: 'underline',
                }}
              >
                Cookie Preferences
              </Typography>{' '}
              panel or via{' '}
              <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                Google My Ad Center
              </a>
              .
              <br />
              &bull; Google&apos;s use of advertising data is explained further in{' '}
              <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                How Google uses data when you use partner sites
              </a>
              .
              <br />
              &bull; Advertisements are strictly never rendered on student login pages, admin login pages, student dashboards,
              active examination screens, coding test interfaces, or private account routes.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              8. Personalized Advertising &amp; Consent Management
            </Typography>
            <Typography sx={textSx}>
              First-time public visitors are shown a non-intrusive consent banner offering clear choices to{' '}
              <strong>Accept All</strong>, <strong>Reject Optional</strong>, or <strong>Manage Preferences</strong>. Until you
              explicitly grant advertising consent, our client sets `requestNonPersonalizedAds = 1` on AdSense when present and
              does not enable consent-dependent personalized ad rendering. You may withdraw or modify consent at any time.
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={openPreferences}
              startIcon={<Cookie size={16} />}
              sx={{
                mt: 1.5,
                borderRadius: '10px',
                fontWeight: 700,
                borderColor: isDark ? 'rgba(42,255,255,0.4)' : 'rgba(37,99,235,0.4)',
                color: isDark ? '#2affff' : '#2563eb',
              }}
            >
              Open Cookie Preferences
            </Button>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              9. Data Retention &amp; Data Security
            </Typography>
            <Typography sx={textSx}>
              Institutional academic records (student accounts, completed exams, and score transcripts) are retained in
              accordance with college academic verification cycles or until an authorized deletion request is processed.
              {SITE_NAME} protects data using HTTPS/TLS transport encryption, hashed passwords, signed authentication tokens,
              role-based authorization checks between student and admin endpoints, security response headers, and explicit
              origin/CORS allowlisting. No internet transmission can be guaranteed 100% immune from risk, so users should protect
              account credentials carefully.
            </Typography>
          </Box>

          <Box>
            <Typography variant="h2" sx={headingSx}>
              10. Your Privacy Rights &amp; Contact Information
            </Typography>
            <Typography sx={textSx}>
              You may request access to, correction of, or deletion of personal account records held on {SITE_NAME}, or ask
              questions about cookie choices and third-party services, by contacting our support desk:
              <br />
              &bull; <strong>Email:</strong>{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                {SUPPORT_EMAIL}
              </a>
              <br />
              &bull; <strong>Phone:</strong> {SUPPORT_PHONE}
              <br />
              &bull; <strong>Web Form:</strong>{' '}
              <Link to="/contact" style={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}>
                Contact Page
              </Link>
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
