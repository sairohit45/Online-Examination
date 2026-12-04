import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { Menu as MenuIcon, Search, X } from 'lucide-react';
import gnitsLogo from '@/assets/gnits-logo.webp';
import { ThemeToggle } from '@/components/ThemeToggle';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import FloatingAiChatbot from '@/components/learning/FloatingAiChatbot';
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
  { label: 'Learning Hub', path: '/learning' },
  { label: 'Learn', path: '/learn' },
  { label: 'Programming', path: '/programming' },
  { label: 'Computer Science', path: '/computer-science' },
  { label: 'Coding Practice', path: '/coding-practice' },
  { label: 'Study Resources', path: '/resources' },
  { label: 'Interview Prep', path: '/interview-preparation' },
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
 * Includes full Part 4 navigation, accessible mobile drawer, skip link, and cookie banner.
 */
export default function PublicPageLayout({ children, maxWidth = 'lg' }: PublicPageLayoutProps) {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const location = useLocation();
  const { settings } = useBranding();
  const { openPreferences } = useCookieConsent();
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandTitle = settings.login_header_title || SITE_NAME;
  const brandSubtitle = settings.login_header_subtitle || 'ONLINE EXAMINATION & LEARNING';

  const isPathActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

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

      {/* Skip to main content (WCAG keyboard navigation) */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Top Navigation */}
      <Box
        component="header"
        className="no-print"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          bgcolor: isDark ? 'rgba(11, 18, 32, 0.9)' : 'rgba(248, 250, 252, 0.92)',
          borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            sx={{ py: 1.35 }}
          >
            {/* Brand */}
            <Box
              component={Link}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.2,
                textDecoration: 'none',
                color: 'inherit',
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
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
                    fontSize: '0.94rem',
                    letterSpacing: '-0.02em',
                    color: isDark ? '#fff' : '#0f172a',
                    lineHeight: 1.15,
                  }}
                >
                  {brandTitle}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.58rem',
                    fontWeight: 700,
                    color: isDark ? 'rgba(255,255,255,0.52)' : 'rgba(0,0,0,0.5)',
                    letterSpacing: 1.1,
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
              spacing={0.25}
              alignItems="center"
              sx={{ display: { xs: 'none', xl: 'flex' } }}
            >
              {NAV_LINKS.map((item) => {
                const active = isPathActive(item.path);
                return (
                  <Button
                    key={item.path}
                    component={Link}
                    to={item.path}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: active ? 800 : 600,
                      fontSize: '0.8rem',
                      px: 1.0,
                      py: 0.65,
                      minWidth: 'auto',
                      whiteSpace: 'nowrap',
                      borderRadius: '10px',
                      color: active
                        ? (isDark ? '#2affff' : '#2563eb')
                        : (isDark ? 'rgba(255,255,255,0.78)' : 'rgba(15,23,42,0.78)'),
                      bgcolor: active
                        ? (isDark ? 'rgba(42,255,255,0.09)' : 'rgba(37,99,235,0.09)')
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

            {/* Portal Actions & Mobile Trigger */}
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
              <Button
                component={Link}
                to="/student/login"
                variant="contained"
                size="small"
                sx={{
                  display: { xs: 'none', sm: 'inline-flex' },
                  borderRadius: '10px',
                  textTransform: 'none',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                  bgcolor: isDark ? '#2affff' : '#2563eb',
                  color: isDark ? '#0B1220' : '#ffffff',
                  '&:hover': { bgcolor: isDark ? '#00e5e5' : '#1d4ed8' },
                }}
              >
                Student Login
              </Button>
              <Button
                component={Link}
                to="/admin"
                variant="outlined"
                size="small"
                sx={{
                  display: { xs: 'none', md: 'inline-flex' },
                  borderRadius: '10px',
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                  borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.22)',
                  color: isDark ? '#e2e8f0' : '#0f172a',
                  '&:hover': {
                    borderColor: isDark ? '#2affff' : '#2563eb',
                    color: isDark ? '#2affff' : '#2563eb',
                  },
                }}
              >
                Admin Login
              </Button>
              <IconButton
                component={Link}
                to="/search"
                aria-label="Search educational resources"
                sx={{
                  color: isDark ? '#e2e8f0' : '#0f172a',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}`,
                  borderRadius: '10px',
                  minWidth: 44,
                  minHeight: 44,
                  '&:hover': {
                    color: isDark ? '#2affff' : '#2563eb',
                    borderColor: isDark ? '#2affff' : '#2563eb',
                  },
                }}
              >
                <Search size={18} />
              </IconButton>
              <ThemeToggle variant="default" />
              <IconButton
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                sx={{
                  display: { xs: 'inline-flex', xl: 'none' },
                  color: isDark ? '#f8fafc' : '#0f172a',
                  minWidth: 44,
                  minHeight: 44,
                }}
              >
                <MenuIcon size={22} />
              </IconButton>
            </Stack>
          </Stack>
        </Container>
      </Box>

      {/* Responsive Mobile & Tablet Drawer */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{
          sx: {
            width: 300,
            maxWidth: '85vw',
            bgcolor: isDark ? '#0B1220' : '#ffffff',
            color: isDark ? '#f8fafc' : '#0f172a',
            p: 2,
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
            {brandTitle}
          </Typography>
          <IconButton
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            sx={{ color: 'inherit', minWidth: 44, minHeight: 44 }}
          >
            <X size={20} />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 1.5 }} />
        <List component="nav" aria-label="Mobile drawer navigation">
          {NAV_LINKS.map((item) => {
            const active = isPathActive(item.path);
            return (
              <ListItemButton
                key={item.path}
                component={Link}
                to={item.path}
                selected={active}
                onClick={() => setMobileOpen(false)}
                sx={{ borderRadius: '12px', minHeight: 44, mb: 0.5 }}
              >
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontWeight: active ? 800 : 600 }}
                />
              </ListItemButton>
            );
          })}
        </List>
        <Divider sx={{ my: 2 }} />
        <Stack spacing={1.2}>
          <Stack direction="row" spacing={1}>
            <Button
              component={Link}
              to="/search"
              variant="outlined"
              fullWidth
              startIcon={<Search size={15} />}
              onClick={() => setMobileOpen(false)}
              sx={{ borderRadius: '12px', py: 1, fontWeight: 700, textTransform: 'none' }}
            >
              Search
            </Button>
            <Button
              component={Link}
              to="/progress"
              variant="outlined"
              fullWidth
              onClick={() => setMobileOpen(false)}
              sx={{ borderRadius: '12px', py: 1, fontWeight: 700, textTransform: 'none' }}
            >
              My Progress
            </Button>
          </Stack>
          <Button
            component={Link}
            to="/student/login"
            variant="contained"
            fullWidth
            onClick={() => setMobileOpen(false)}
            sx={{
              borderRadius: '12px',
              py: 1.2,
              fontWeight: 800,
              textTransform: 'none',
              bgcolor: isDark ? '#2affff' : '#2563eb',
              color: isDark ? '#0B1220' : '#ffffff',
            }}
          >
            Student Login
          </Button>
          <Button
            component={Link}
            to="/admin"
            variant="outlined"
            fullWidth
            onClick={() => setMobileOpen(false)}
            sx={{ borderRadius: '12px', py: 1.2, fontWeight: 700, textTransform: 'none' }}
          >
            Admin Login
          </Button>
        </Stack>
      </Drawer>

      {/* Main Page Content */}
      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        sx={{ position: 'relative', zIndex: 1, flex: 1, py: { xs: 4, md: 6 }, outline: 'none' }}
      >
        <Container maxWidth={maxWidth}>{children}</Container>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        className="no-print"
        sx={{
          position: 'relative',
          zIndex: 1,
          borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
          bgcolor: isDark ? 'rgba(11, 18, 32, 0.8)' : 'rgba(255, 255, 255, 0.85)',
          py: 4.5,
          mt: 'auto',
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2.5}
          >
            <Box>
              <Typography
                variant="body2"
                sx={{ color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.72)', fontWeight: 700 }}
              >
                {settings.login_footer_text || `© ${new Date().getFullYear()} ${brandTitle} — Computer Science Learning & Examination System`}
              </Typography>
              <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                {[
                  { label: 'Learn Hub', to: '/learn' },
                  { label: '12 CS Subjects', to: '/computer-science' },
                  { label: 'C / C++ / Java / Python', to: '/programming' },
                  { label: 'Coding Playground', to: '/playground' },
                  { label: 'MCQ Practice', to: '/mcq-practice' },
                  { label: 'Interview Prep', to: '/interview-preparation' },
                  { label: 'Search Portal', to: '/search' },
                  { label: 'My Progress', to: '/progress' },
                ].map((quick) => (
                  <Typography
                    key={quick.to}
                    component={Link}
                    to={quick.to}
                    variant="caption"
                    sx={{
                      textDecoration: 'none',
                      fontWeight: 600,
                      color: isDark ? 'rgba(255,255,255,0.56)' : 'rgba(15,23,42,0.62)',
                      '&:hover': { color: isDark ? '#2affff' : '#2563eb' },
                    }}
                  >
                    {quick.label}
                  </Typography>
                ))}
              </Stack>
            </Box>

            <Stack direction="row" spacing={2} flexWrap="wrap" justifyContent="flex-start" alignItems="center" useFlexGap>
              {FOOTER_LEGAL_LINKS.map((link) => (
                <Typography
                  key={link.path}
                  component={Link}
                  to={link.path}
                  variant="caption"
                  sx={{
                    textDecoration: 'none',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.62)',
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
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.62)',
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
      <FloatingAiChatbot contextLabel="Learning Portal" />
    </Box>
  );
}
