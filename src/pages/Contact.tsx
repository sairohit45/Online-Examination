import { useState } from 'react';
import { Box, Button, Grid, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { Check, Copy, Mail, Phone, Send } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import { useThemeContext } from '@/context/ThemeContext';

export default function Contact() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText('sairohit4531@gmail.com');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PublicPageLayout maxWidth="md">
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
          Contact Us
        </Typography>
        <Typography
          variant="body1"
          sx={{
            color: isDark ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.72)',
            lineHeight: 1.75,
            mb: 4,
          }}
        >
          Have questions about student registration, scheduled quizzes, coding practice labs, or
          privacy/ad inquiries? Reach out to our support team using the details below. We typically
          respond within 24 hours.
        </Typography>

        <Grid container spacing={2.5} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6}>
            <Box
              sx={{
                p: 3,
                borderRadius: '18px',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.55)' : '#f8fafc',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                height: '100%',
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <Mail size={18} color={isDark ? '#2affff' : '#2563eb'} />
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                >
                  Email Support
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <Typography variant="body1" sx={{ fontWeight: 700, wordBreak: 'break-word' }}>
                  sairohit4531@gmail.com
                </Typography>
                <Tooltip title={copied ? 'Copied!' : 'Copy email'}>
                  <IconButton size="small" onClick={handleCopy}>
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                  </IconButton>
                </Tooltip>
              </Stack>
            </Box>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Box
              sx={{
                p: 3,
                borderRadius: '18px',
                bgcolor: isDark ? 'rgba(15, 23, 42, 0.55)' : '#f8fafc',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
                height: '100%',
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                <Phone size={18} color={isDark ? '#2affff' : '#2563eb'} />
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    color: isDark ? '#2affff' : '#2563eb',
                  }}
                >
                  Phone / Support Desk
                </Typography>
              </Stack>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>
                +91 8142445315
              </Typography>
            </Box>
          </Grid>
        </Grid>

        <Button
          variant="contained"
          startIcon={<Send size={18} />}
          href="mailto:sairohit4531@gmail.com"
          sx={{
            borderRadius: '14px',
            px: 3.5,
            py: 1.4,
            fontWeight: 800,
            textTransform: 'none',
            background: isDark
              ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
              : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
            color: isDark ? '#0f172a' : '#fff',
          }}
        >
          Send Email
        </Button>
      </Paper>
    </PublicPageLayout>
  );
}
