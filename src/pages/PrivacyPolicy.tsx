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
            Last updated: November 2026
          </Typography>

          <Box sx={{ color: isDark ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.75)', lineHeight: 1.8 }}>
            <Typography variant="body1" paragraph>
              Welcome to the Online Examination Portal. Your privacy is important to us. This
              Privacy Policy explains what information we collect, how we use it to operate online
              examinations and practice modules, and how third-party advertising services such as
              Google AdSense work on public pages.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              1. Information We Collect
            </Typography>
            <Typography variant="body1" paragraph>
              When you register or sign in as a student or administrator, we may collect account
              details you voluntarily provide, including your full name, roll number or staff ID,
              department, academic year/semester, email address, and exam or coding assessment
              submissions. Standard technical logs (such as browser type and request timestamps) may
              also be processed to maintain platform security and prevent unauthorized access.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              2. How We Use Information
            </Typography>
            <Typography variant="body1" paragraph>
              Collected information is used strictly to authenticate users, deliver scheduled quizzes
              and coding exams, calculate and display performance analytics and previous scores,
              send password-reset verification OTPs when requested, and respond to support
              inquiries.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              3. Google AdSense &amp; Advertising Cookies
            </Typography>
            <Typography variant="body1" paragraph>
              We use third-party advertising services, including Google AdSense, to display ads on
              eligible public sections of this website. Third-party vendors, including Google, use
              cookies to serve ads based on your prior visits to this website or other websites on
              the Internet.
            </Typography>
            <Typography variant="body1" paragraph>
              Google&apos;s use of advertising cookies enables it and its partners to serve ads to
              users based on their visit to this site and/or other sites on the Internet. Users may
              opt out of personalized advertising by visiting{' '}
              <Box
                component="a"
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 600 }}
              >
                Google Ads Settings
              </Box>{' '}
              or by visiting{' '}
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
              4. Cookies &amp; Local Storage
            </Typography>
            <Typography variant="body1" paragraph>
              In addition to third-party advertising cookies, our application uses browser storage
              (such as localStorage) to remember your light/dark theme preference, keep your
              authenticated session active, and safeguard active exam progress against accidental
              page refreshes. You can control or clear cookies and browser storage through your
              browser settings at any time.
            </Typography>

            <Typography variant="h6" sx={headingSx}>
              5. Data Protection &amp; Contact
            </Typography>
            <Typography variant="body1" paragraph>
              We apply reasonable technical safeguards to protect account credentials and exam
              records. If you have questions regarding this Privacy Policy or wish to request
              updates or deletion of your account information, please contact us at{' '}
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
