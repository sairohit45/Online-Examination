import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Box, Container, Typography, Stack, Button, Divider } from '@mui/material';
import gnitsLogo from '@/assets/gnits-logo.webp';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useThemeContext } from '@/context/ThemeContext';
import { useBranding } from '@/context/BrandingContext';

interface PublicPageLayoutProps {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms', path: '/terms-and-conditions' },
];

/**
 * Shared responsive shell for public landing, informational, and legal pages.
 * Provides consistent branding, theme toggle, navigation links, and footer.
 */
export default function PublicPageLayout({ children, maxWidth = 'lg' }: PublicPageLayoutProps) {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const location = useLocation();
  const { settings } = useBranding();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: isDark ? '#0B1220' : '#f8fafc',
        color: isDark ? '#f8fafc' : '#0f172a',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      {/* Subtle ambient background glow */}
      <Box
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          background: isDark
            ? `
              radial-gradient(ellipse 700px 500px at 10% 10%, rgba(42, 255, 255, 0.06) 0%, transparent 70%),
              radial-gradient(ellipse 700px 600px at 90% 85%, rgba(99, 102, 241, 0.08) 0%, transparent 70%)
            `
            : `
              radial-gradient(ellipse 700px 500px at 10% 10%, rgba(59, 130, 246, 0.08) 0%, transparent 70%),
              radial-gradient(ellipse 700px 600px at 90% 85%, rgba(99, 102, 241, 0.08) 0%, transparent 70%)
            `,
        }}
      />

      {/* Top Navigation */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          bgcolor: isDark ? 'rgba(11, 18, 32, 0.85)' : 'rgba(248, 250, 252, 0.88)',
          borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
            sx={{ py: 1.5 }}
          >
            {/* Brand */}
            <Box
              component={Link}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                textDecoration: 'none',
                color: 'inherit',
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: '#ffffff',
                  border: `2px solid ${isDark ? 'rgba(42,255,255,0.4)' : 'rgba(59,130,246,0.35)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  p: '3px',
                }}
              >
                <Box
                  component="img"
                  src={settings.login_logo || gnitsLogo}
                  alt="Online Examination Logo"
                  sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </Box>
              <Box>
                <Typography
                  sx={{
                    fontWeight: 900,
                    fontSize: '0.98rem',
                    letterSpacing: '-0.02em',
                    color: isDark ? '#fff' : '#0f172a',
                    lineHeight: 1.15,
                  }}
                >
                  {settings.login_header_title || 'GNITS Portal'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)',
                    letterSpacing: 1.4,
                  }}
                >
                  {settings.login_header_subtitle || 'EXAMINATION SYSTEM'}
                </Typography>
              </Box>
            </Box>

            {/* Desktop Nav Links */}
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ display: { xs: 'none', md: 'flex' } }}
            >
              {NAV_LINKS.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Button
                    key={item.path}
                    component={Link}
                    to={item.path}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: active ? 800 : 600,
                      fontSize: '0.85rem',
                      px: 1.5,
                      borderRadius: '10px',
                      color: active
                        ? (isDark ? '#2affff' : '#2563eb')
                        : (isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)'),
                      bgcolor: active
                        ? (isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.08)')
                        : 'transparent',
                      '&:hover': {
                        color: isDark ? '#2affff' : '#2563eb',
                        bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Stack>

            {/* Actions */}
            <Stack direction="row" spacing={1.2} alignItems="center">
              <Button
                component={Link}
                to="/student/login"
                variant="outlined"
                size="small"
                sx={{
                  display: { xs: 'none', sm: 'inline-flex' },
                  borderRadius: '10px',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderColor: isDark ? 'rgba(42,255,255,0.35)' : 'rgba(37,99,235,0.35)',
                  color: isDark ? '#2affff' : '#2563eb',
                  '&:hover': {
                    borderColor: isDark ? '#2affff' : '#2563eb',
                    bgcolor: isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.06)',
                  },
                }}
              >
                Portal Login
              </Button>
              <ThemeToggle variant="default" />
            </Stack>
          </Stack>

          {/* Mobile Quick Nav */}
          <Stack
            direction="row"
            spacing={1}
            sx={{
              display: { xs: 'flex', md: 'none' },
              pb: 1.2,
              overflowX: 'auto',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Button
                  key={item.path}
                  component={Link}
                  to={item.path}
                  size="small"
                  sx={{
                    flexShrink: 0,
                    textTransform: 'none',
                    fontWeight: active ? 800 : 600,
                    fontSize: '0.78rem',
                    px: 1.2,
                    borderRadius: '8px',
                    color: active
                      ? (isDark ? '#2affff' : '#2563eb')
                      : (isDark ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.7)'),
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Stack>
        </Container>
      </Box>

      {/* Main Page Content */}
      <Box component="main" sx={{ position: 'relative', zIndex: 1, flex: 1, py: { xs: 4, md: 6 } }}>
        <Container maxWidth={maxWidth}>{children}</Container>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          position: 'relative',
          zIndex: 1,
          borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
          bgcolor: isDark ? 'rgba(11, 18, 32, 0.7)' : 'rgba(255, 255, 255, 0.7)',
          py: 4,
          mt: 'auto',
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)', fontWeight: 600 }}>
              {settings.login_footer_text || 'Online Examination & Coding Practice Portal'}
            </Typography>
            <Stack direction="row" spacing={2.5} flexWrap="wrap" justifyContent="center" useFlexGap>
              {[
                ...NAV_LINKS,
                { label: 'Student Login', path: '/student/login' },
                { label: 'Register', path: '/student/register' },
              ].map((link) => (
                <Typography
                  key={link.path}
                  component={Link}
                  to={link.path}
                  variant="caption"
                  sx={{
                    textDecoration: 'none',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.55)',
                    '&:hover': { color: isDark ? '#2affff' : '#2563eb' },
                  }}
                >
                  {link.label}
                </Typography>
              ))}
            </Stack>
          </Stack>
          <Divider sx={{ my: 2, borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }} />
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              textAlign: 'center',
              color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)',
            }}
          >
            © {new Date().getFullYear()} Online Examination Portal. For academic practice, quizzes, and coding assessments.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
