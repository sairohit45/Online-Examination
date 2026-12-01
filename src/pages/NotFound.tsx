import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, BookOpen, Home, SearchX } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import SeoHead from '@/components/SeoHead';
import { useThemeContext } from '@/context/ThemeContext';

export default function NotFound() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const location = useLocation();

  return (
    <PublicPageLayout maxWidth="md">
      <SeoHead
        title="404 Page Not Found"
        description="The requested page could not be found on GNITS Portal. Browse our Computer Science learning hub or return to the homepage."
        noIndex
      />

      <Paper
        sx={{
          p: { xs: 4, md: 6 },
          textAlign: 'center',
          borderRadius: '24px',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.78)' : '#ffffff',
          border: `1px solid ${isDark ? 'rgba(42,255,255,0.18)' : 'rgba(37,99,235,0.14)'}`,
          boxShadow: isDark ? '0 16px 40px rgba(0,0,0,0.4)' : '0 16px 40px rgba(15,23,42,0.06)',
        }}
      >
        <Box
          sx={{
            width: 68,
            height: 68,
            mx: 'auto',
            mb: 2.5,
            borderRadius: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.1)',
            color: isDark ? '#2affff' : '#2563eb',
          }}
        >
          <SearchX size={34} />
        </Box>

        <Typography
          variant="overline"
          sx={{ fontWeight: 800, letterSpacing: '0.14em', color: isDark ? '#2affff' : '#2563eb' }}
        >
          Error 404
        </Typography>

        <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.75rem' }, fontWeight: 900, mt: 0.5, mb: 1.5 }}>
          Page Not Found
        </Typography>

        <Typography
          variant="body1"
          sx={{
            maxWidth: 520,
            mx: 'auto',
            mb: 4,
            color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.7)',
            lineHeight: 1.75,
          }}
        >
          The address <code style={{ fontWeight: 700 }}>{location.pathname}</code> does not match an active page on GNITS Portal.
          Use the links below to explore our Computer Science articles, programming tracks, or examination portal.
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
          <Button
            component={Link}
            to="/"
            variant="contained"
            startIcon={<Home size={17} />}
            sx={{
              borderRadius: '12px',
              px: 3,
              py: 1.25,
              fontWeight: 700,
              bgcolor: isDark ? '#2affff' : '#2563eb',
              color: isDark ? '#0B1220' : '#ffffff',
              '&:hover': { bgcolor: isDark ? '#00e5e5' : '#1d4ed8' },
            }}
          >
            Go to Homepage
          </Button>
          <Button
            component={Link}
            to="/learn"
            variant="outlined"
            startIcon={<BookOpen size={17} />}
            sx={{
              borderRadius: '12px',
              px: 3,
              py: 1.25,
              fontWeight: 700,
              borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.2)',
              color: isDark ? '#e2e8f0' : '#1e293b',
            }}
          >
            Browse Learning Articles
          </Button>
          <Button
            component={Link}
            to="/contact"
            variant="text"
            startIcon={<ArrowLeft size={17} />}
            sx={{
              borderRadius: '12px',
              px: 2.5,
              fontWeight: 700,
              color: isDark ? '#2affff' : '#2563eb',
            }}
          >
            Contact Support
          </Button>
        </Stack>
      </Paper>
    </PublicPageLayout>
  );
}
