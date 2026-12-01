import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Stack,
  Button,
  TextField,
  MenuItem,
  Alert,
  Chip,
} from '@mui/material';
import {
  Mail,
  Phone,
  Clock,
  HelpCircle,
  Send,
  Copy,
  CheckCircle2,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { useThemeContext } from '@/context/ThemeContext';
import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from '@/config/siteConfig';

const TOPIC_OPTIONS = [
  'Student Account / Exam Login Issue',
  'Study Article or Code Snippet Correction',
  'Coding Practice Environment Inquiry',
  'Privacy, Cookie Consent & Data Rights',
  'General Platform Feedback',
];

export default function Contact() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPIC_OPTIONS[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedDraft, setSubmittedDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cardSx = {
    p: { xs: 3, md: 4 },
    borderRadius: '20px',
    bgcolor: isDark ? 'rgba(15, 23, 42, 0.72)' : '#ffffff',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
    boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.35)' : '0 10px 30px rgba(15,23,42,0.05)',
    height: '100%',
  };

  const validateAndPrepare = (e: React.FormEvent) => {
    e.preventDefault();
    setCopied(false);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address so we can reply to you.');
      return;
    }
    if (trimmedSubject.length < 4) {
      setError('Please enter a concise subject (at least 4 characters).');
      return;
    }
    if (trimmedMessage.length < 12) {
      setError('Please describe your question or feedback in at least 12 characters.');
      return;
    }

    setError(null);
    const formatted = [
      `[${SITE_NAME} Support Inquiry]`,
      `Topic: ${topic}`,
      `From: ${trimmedName} <${trimmedEmail}>`,
      `Subject: ${trimmedSubject}`,
      '',
      trimmedMessage,
    ].join('\n');
    setSubmittedDraft(formatted);
  };

  const mailtoHref = submittedDraft
    ? `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[${SITE_NAME}] ${subject.trim()} (${topic})`)}&body=${encodeURIComponent(submittedDraft)}`
    : `mailto:${SUPPORT_EMAIL}`;

  const handleCopy = async () => {
    if (!submittedDraft) return;
    try {
      await navigator.clipboard.writeText(submittedDraft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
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
          <Paper sx={cardSx}>
            <Typography variant="h2" sx={{ fontSize: '1.25rem', fontWeight: 800, mb: 0.75 }}>
              Send a Structured Support Inquiry
            </Typography>
            <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.65)', mb: 3 }}>
              Fill out the form below to validate and compose your inquiry directly in your email client or copy it to send to{' '}
              {SUPPORT_EMAIL}.
            </Typography>

            <Box component="form" onSubmit={validateAndPrepare} noValidate>
              <Stack spacing={2.25}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      required
                      label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Ananya Sharma"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      required
                      type="email"
                      label="Your Email Address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </Grid>
                </Grid>

                <TextField
                  select
                  fullWidth
                  label="Inquiry Category"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  {TOPIC_OPTIONS.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  fullWidth
                  required
                  label="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your question or feedback"
                />

                <TextField
                  fullWidth
                  required
                  multiline
                  rows={5}
                  label="Message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Provide details such as article link, question topic, or student roll number..."
                />

                {error && <Alert severity="warning">{error}</Alert>}

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<Send size={16} />}
                    sx={{
                      borderRadius: '12px',
                      fontWeight: 700,
                      px: 3,
                      py: 1.25,
                      bgcolor: isDark ? '#2affff' : '#2563eb',
                      color: isDark ? '#0B1220' : '#ffffff',
                      '&:hover': { bgcolor: isDark ? '#00e5e5' : '#1d4ed8' },
                    }}
                  >
                    Prepare Support Message
                  </Button>
                </Stack>

                {submittedDraft && (
                  <Box
                    sx={{
                      p: 2.5,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <CheckCircle2 size={18} color="#10b981" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                        Inquiry Ready — Choose How to Send
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)', mb: 2 }}>
                      To avoid silent email drops, messages are sent from your own email inbox rather than an anonymous
                      webmail relay. Click below to open your email app or copy the formatted message.
                    </Typography>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                      <Button
                        component="a"
                        href={mailtoHref}
                        variant="contained"
                        size="small"
                        startIcon={<Mail size={15} />}
                        sx={{
                          borderRadius: '10px',
                          fontWeight: 700,
                          bgcolor: '#10b981',
                          color: '#ffffff',
                          '&:hover': { bgcolor: '#059669' },
                        }}
                      >
                        Open Email App to Send
                      </Button>
                      <Button
                        type="button"
                        variant="outlined"
                        size="small"
                        onClick={handleCopy}
                        startIcon={<Copy size={15} />}
                        sx={{ borderRadius: '10px', fontWeight: 700 }}
                      >
                        {copied ? 'Copied Inquiry!' : 'Copy Message Text'}
                      </Button>
                    </Stack>
                  </Box>
                )}
              </Stack>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
