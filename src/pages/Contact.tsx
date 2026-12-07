import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Stack,
  Chip,
} from '@mui/material';
import {
  Mail,
  Phone,
  Clock,
  HelpCircle,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import StudentFeedbackForm from '@/components/StudentFeedbackForm';
import { useThemeContext } from '@/context/ThemeContext';
import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from '@/config/siteConfig';

export default function Contact() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const cardSx = {
    p: { xs: 3, md: 4 },
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
    height: '100%',
  };

  return (
    <PublicPageLayout maxWidth="lg">
      <SeoHead
        title="Contact Us & Student Support"
        description="Contact GNITS Portal support for academic study content feedback, student login or examination inquiries, technical reports, and privacy requests."
        path="/contact"
      />

      <PublicBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />

      <Paper sx={{ ...cardSx, height: 'auto', mb: 4 }}>
        <Chip
          label="Support & Editorial Desk"
          size="small"
          sx={{
            mb: 2,
            fontWeight: 700,
            bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.1)',
            color: isDark ? '#2affff' : '#2563eb',
          }}
        />
        <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' }, fontWeight: 900, mb: 1.5 }}>
          Contact Us
        </Typography>
        <Typography variant="body1" sx={{ color: isDark ? 'rgba(255,255,255,0.74)' : 'rgba(15,23,42,0.74)', lineHeight: 1.75 }}>
          Use this page to reach {SITE_NAME} support for student account assistance, reporting errors in Computer Science
          articles or sample code, privacy or cookie consent requests, and institutional exam-portal inquiries.
        </Typography>
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Stack spacing={3} sx={{ height: '100%' }}>
            <Paper sx={{ ...cardSx, height: 'auto' }}>
              <Stack spacing={2.5}>
                <Typography variant="h2" sx={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  Direct Support Channels
                </Typography>

                <Box>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 0.75 }}>
                    <Mail size={18} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Official Support Email
                    </Typography>
                  </Stack>
                  <Typography
                    component="a"
                    href={`mailto:${SUPPORT_EMAIL}`}
                    sx={{
                      color: isDark ? '#2affff' : '#2563eb',
                      fontWeight: 700,
                      textDecoration: 'none',
                      wordBreak: 'break-word',
                    }}
                  >
                    {SUPPORT_EMAIL}
                  </Typography>
                  <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: isDark ? 'rgba(255,255,255,0.58)' : 'rgba(15,23,42,0.58)' }}>
                    Best for detailed bug reports, screenshots, study resource corrections, and data-rights requests.
                  </Typography>
                </Box>

                <Box>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 0.75 }}>
                    <Phone size={18} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Phone Support
                    </Typography>
                  </Stack>
                  <Typography
                    component="a"
                    href={`tel:${SUPPORT_PHONE.replace(/\s+/g, '')}`}
                    sx={{
                      color: isDark ? '#f8fafc' : '#0f172a',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    {SUPPORT_PHONE}
                  </Typography>
                  <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: isDark ? 'rgba(255,255,255,0.58)' : 'rgba(15,23,42,0.58)' }}>
                    Available for urgent examination-window connectivity issues Monday–Saturday, 9:00 AM – 6:00 PM IST.
                  </Typography>
                </Box>

                <Box>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 0.75 }}>
                    <Clock size={18} color={isDark ? '#2affff' : '#2563eb'} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Response Expectations
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)', lineHeight: 1.7 }}>
                    Standard email inquiries and editorial corrections are typically reviewed within{' '}
                    <strong>24 to 48 hours</strong> on business days (IST). During live proctored exams, notify your class
                    faculty coordinator immediately first.
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            <Paper sx={{ ...cardSx, height: 'auto' }}>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <HelpCircle size={18} color={isDark ? '#2affff' : '#2563eb'} />
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                    What to Include for Faster Help
                  </Typography>
                </Stack>
                <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)', lineHeight: 1.7 }}>
                  &bull; Registered Roll Number or Institutional Email (if asking about Student Portal access)
                  <br />
                  &bull; Exact page URL or Exam/Article title
                  <br />
                  &bull; Browser name, device type, and a short summary of what happened
                </Typography>
              </Stack>
            </Paper>
          </Stack>
        </Grid>

        <Grid item xs={12} md={7}>
          <StudentFeedbackForm
            title="Student Feedback Form"
            subtitle="Submit your roll number, student name, department, year, section, and message directly to IT Admin."
          />
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
