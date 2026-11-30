import { Box, Container, Paper, Typography } from '@mui/material';
import PublicPageLayout from '@/components/PublicPageLayout';
import { useThemeContext } from '@/context/ThemeContext';

export default function PrivacyPolicy() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const headingSx = {
    color: isDark ? '#3B82F6' : '#2563EB',
    mt: 4,
    mb: 1.5,
    fontWeight: 700,
  };

  return (
    <PublicPageLayout maxWidth="md">
      <Container maxWidth="md" disableGutters>
        <Paper
          sx={{
            p: { xs: 3.5, md: 6 },
            borderRadius: '24px',
            bgcolor: isDark ? '#1F2937' : '#ffffff',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'}`,
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 10px 30px rgba(0,0,0,0.05)',
          }}
        >
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 900,
              mb: 1.5,
              color: isDark ? '#fff' : '#0f172a',
              letterSpacing: '-0.02em',
            }}
          >
            Privacy Policy
          </Typography>
          <Typography
            variant="body2"
            sx={{ mb: 4, color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)' }}
          >
            Last updated: December 2026
          </Typography>

          <Box sx={{ color: isDark ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.75)', lineHeight: 1.8 }}>
            <Typography variant="body1" paragraph>
              Welcome to the Online Examination Portal (https://gnitsquizexams.vercel.app). Your
              privacy is important to us. This Privacy Policy explains what information we collect
              to run online examinations and study modules, and how third-party advertising
              services such as Google AdSense may operate when enabled on eligible public pages.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              1. Information We Collect
            </Typography>
            <Typography variant="body1" paragraph>
              When you register or sign in as a student or administrator, we collect the account
              details you voluntarily provide, including your full name, roll number or staff ID,
              department, academic year and semester, email address, and your quiz or coding
              assessment submissions. Standard technical request metadata (such as IP address for
              rate limiting and error logs) may also be processed to protect platform availability
              and security.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              2. How We Use Information
            </Typography>
            <Typography variant="body1" paragraph>
              We use collected information strictly to authenticate students and administrators,
              deliver scheduled quizzes and coding examinations, score responses and display
              previous results, deliver OTP emails for password resets, and respond to support
              inquiries.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              3. Google AdSense &amp; Third-Party Advertising
            </Typography>
            <Typography variant="body1" paragraph>
              Eligible public educational pages on this website are configured for Google AdSense
              advertising (once reviewed and approved by Google). When ads are active, third-party
              vendors, including Google, use cookies or similar technologies to serve ads based on
              your prior visits to this website or other websites on the Internet.
            </Typography>
            <Typography variant="body1" paragraph>
              Google&apos;s use of advertising cookies enables it and its partners to serve ads to
              users based on their visit to this site and/or other sites on the Internet. Where
              applicable, personalized advertising and non-essential advertising cookies depend on
              regional consent requirements and your privacy preferences. Advertisements are not
              displayed on active examination, coding-exam, login, or administrative pages.
            </Typography>
            <Typography variant="body1" paragraph>
              You may opt out of personalized advertising by visiting{' '}
              <Box
                component="a"
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 600 }}
              >
                Google Ads Settings
              </Box>{' '}
              or learn more about third-party advertising choices at{' '}
              <Box
                component="a"
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 600 }}
              >
                www.aboutads.info/choices
              </Box>
              .
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              4. Cookies &amp; Browser Storage
            </Typography>
            <Typography variant="body1" paragraph>
              Our application also uses browser localStorage and session storage to remember your
              light/dark theme preference, maintain your authenticated session token, and preserve
              active exam state against accidental refreshes. You can inspect, block, or clear
              cookies and site storage through your browser settings at any time; note that
              disabling localStorage may prevent login sessions or exam recovery from working as
              intended.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              5. Data Protection &amp; Contact
            </Typography>
            <Typography variant="body1" paragraph>
              We apply technical access controls, JWT authentication, and restricted API CORS
              policies to protect student and exam records. If you have questions about this Privacy
              Policy or wish to request updates or deletion of your account information, please
              contact us at{' '}
              <Box
                component="a"
                href="mailto:sairohit4531@gmail.com"
                sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 600 }}
              >
                sairohit4531@gmail.com
              </Box>
              .
            </Typography>
          </Box>
        </Paper>
      </Container>
    </PublicPageLayout>
  );
}
