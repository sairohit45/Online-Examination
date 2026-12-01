import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Box, Container, Typography, Stack, Button } from '@mui/material';
import gnitsLogo from '@/assets/gnits-logo.webp';
import { ThemeToggle } from '@/components/ThemeToggle';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import { useThemeContext } from '@/context/ThemeContext';
import { useBranding } from '@/context/BrandingContext';
import { useCookieConsent } from '@/context/CookieConsentContext';
import { SITE_NAME } from '@/config/siteConfig';

interface PublicPageLayoutProps {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Learn', path: '/learn' },
  { label: 'Programming', path: '/programming' },
  { label: 'Computer Science', path: '/computer-science' },
  { label: 'Coding Practice', path: '/coding-practice' },
  { label: 'Study Resources', path: '/resources' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

const FOOTER_LEGAL_LINKS = [
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms & Conditions', path: '/terms-and-conditions' },
  { label: 'Disclaimer', path: '/disclaimer' },
];

/**
 * Shared responsive shell for public educational, informational, and legal pages.
 * Maintains the dark navy and cyan visual identity, full navigation, and cookie banner.
 */
export default function PublicPageLayout({ children, maxWidth = 'lg' }: PublicPageLayoutProps) {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const location = useLocation();
  const { settings } = useBranding();
  const { openPreferences } = useCookieConsent();
  const isHome = location.pathname === '/';

  const brandTitle = settings.login_header_title || SITE_NAME;
  const brandSubtitle = settings.login_header_subtitle || 'ONLINE EXAMINATION SYSTEM';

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
          bgcolor: isDark ? 'rgba(11, 18, 32, 0.88)' : 'rgba(248, 250, 252, 0.9)',
          borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1.5}
            sx={{ py: 1.4 }}
          >
            {/* Brand */}
            <Box
              component={Link}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                textDecoration: 'none',
                color: 'inherit',
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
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
                  alt={`${brandTitle} logo`}
                  sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </Box>
              <Box>
                <Typography
                  sx={{
                    fontWeight: 900,
                    fontSize: '0.96rem',
                    letterSpacing: '-0.02em',
                    color: isDark ? '#fff' : '#0f172a',
                    lineHeight: 1.15,
                  }}
                >
                  {brandTitle}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    color: isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)',
                    letterSpacing: 1.2,
                  }}
                >
                  {brandSubtitle}
                </Typography>
              </Box>
            </Box>

            {/* Desktop Nav Links */}
            <Stack
              component="nav"
              aria-label="Primary navigation"
              direction="row"
              spacing={0.4}
              alignItems="center"
              sx={{ display: { xs: 'none', lg: 'flex' } }}
            >
              {NAV_LINKS.map((item) => {
                const active =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname === item.path ||
                      location.pathname.startsWith(`${item.path}/`);
                return (
                  <Button
                    key={item.path}
                    component={Link}
                    to={item.path}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: active ? 800 : 600,
                      fontSize: '0.82rem',
                      px: 1.1,
                      py: 0.7,
                      minWidth: 'auto',
                      whiteSpace: 'nowrap',
                      borderRadius: '10px',
                      color: active
                        ? (isDark ? '#2affff' : '#2563eb')
                        : (isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)'),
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
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
              {!isHome && (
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
                    whiteSpace: 'nowrap',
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
              )}
              <ThemeToggle variant="default" />
            </Stack>
          </Stack>

          {/* Compact Nav for tablet & mobile */}
          <Stack
            component="nav"
            aria-label="Mobile navigation"
            direction="row"
            spacing={0.8}
            sx={{
              display: { xs: 'flex', lg: 'none' },
              pb: 1.2,
              overflowX: 'auto',
              '&::-webkit-scrollbar': { display: 'none' },
            }}
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname === item.path ||
                    location.pathname.startsWith(`${item.path}/`);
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
                    px: 1.1,
                    borderRadius: '8px',
                    color: active
                      ? (isDark ? '#2affff' : '#2563eb')
                      : (isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)'),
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
          bgcolor: isDark ? 'rgba(11, 18, 32, 0.75)' : 'rgba(255, 255, 255, 0.75)',
          py: 4,
          mt: 'auto',
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Typography
              variant="body2"
              sx={{ color: isDark ? 'rgba(255,255,255,0.58)' : 'rgba(0,0,0,0.6)', fontWeight: 600 }}
            >
              {settings.login_footer_text || `© ${new Date().getFullYear()} ${brandTitle} — Educational & Examination Platform`}
            </Typography>
            <Stack direction="row" spacing={2.5} flexWrap="wrap" justifyContent="center" alignItems="center" useFlexGap>
              {FOOTER_LEGAL_LINKS.map((link) => (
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
                    color: isDark ? 'rgba(255,255,255,0.52)' : 'rgba(0,0,0,0.58)',
                    '&:hover': { color: isDark ? '#2affff' : '#2563eb' },
                  }}
                >
                  {link.label}
                </Typography>
              ))}
              <Typography
                component="button"
                type="button"
                onClick={openPreferences}
                variant="caption"
                sx={{
                  background: 'none',
                  border: 'none',
                  p: 0,
                  cursor: 'pointer',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: isDark ? 'rgba(255,255,255,0.52)' : 'rgba(0,0,0,0.58)',
                  '&:hover': { color: isDark ? '#2affff' : '#2563eb' },
                }}
              >
                Cookie Preferences
              </Typography>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <CookieConsentBanner />
    </Box>
  );
}
