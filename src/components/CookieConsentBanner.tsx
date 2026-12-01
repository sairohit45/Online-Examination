import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { Cookie, ShieldCheck } from 'lucide-react';
import { useCookieConsent } from '@/context/CookieConsentContext';
import { useThemeContext } from '@/context/ThemeContext';

/**
 * Displays a non-intrusive cookie consent bar on public pages when the user has not
 * yet recorded a preference, plus a preferences dialog reachable from the footer.
 */
export default function CookieConsentBanner() {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const {
    consent,
    preferencesOpen,
    openPreferences,
    closePreferences,
    acceptAll,
    rejectOptional,
    savePreferences,
  } = useCookieConsent();

  const [draftAdvertising, setDraftAdvertising] = useState(consent.advertising);
  const [draftAnalytics, setDraftAnalytics] = useState(consent.analytics);

  useEffect(() => {
    setDraftAdvertising(consent.advertising);
    setDraftAnalytics(consent.analytics);
  }, [consent.advertising, consent.analytics, preferencesOpen]);

  return (
    <>
      {!consent.responded && (
        <Box
          role="region"
          aria-label="Cookie and privacy consent"
          sx={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            right: 16,
            zIndex: 50,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Paper
            elevation={8}
            sx={{
              pointerEvents: 'auto',
              width: '100%',
              maxWidth: 960,
              p: { xs: 2.2, md: 2.5 },
              borderRadius: '18px',
              bgcolor: isDark ? 'rgba(11, 18, 32, 0.96)' : 'rgba(255, 255, 255, 0.98)',
              border: `1px solid ${isDark ? 'rgba(42,255,255,0.22)' : 'rgba(37,99,235,0.2)'}`,
              backdropFilter: 'blur(16px)',
              boxShadow: isDark
                ? '0 20px 50px rgba(0,0,0,0.65)'
                : '0 20px 50px rgba(15,23,42,0.14)',
            }}
          >
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              alignItems={{ xs: 'stretch', md: 'center' }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ flex: 1 }}>
                <Cookie
                  size={20}
                  color={isDark ? '#2affff' : '#2563eb'}
                  style={{ marginTop: 3, flexShrink: 0 }}
                />
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.4 }}>
                    Cookies &amp; Privacy Preferences
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      lineHeight: 1.55,
                      color: isDark ? 'rgba(255,255,255,0.72)' : 'rgba(15,23,42,0.72)',
                    }}
                  >
                    We use essential browser storage for login sessions, theme preferences, and exam
                    state recovery. Optional advertising cookies (such as Google AdSense when
                    enabled on public study pages) are only used with your consent. Read our{' '}
                    <Box
                      component={Link}
                      to="/privacy-policy"
                      sx={{
                        color: isDark ? '#2affff' : '#2563eb',
                        fontWeight: 700,
                        textDecoration: 'underline',
                      }}
                    >
                      Privacy Policy
                    </Box>
                    .
                  </Typography>
                </Box>
              </Stack>

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{ flexShrink: 0 }}
              >
                <Button
                  size="small"
                  variant="text"
                  onClick={openPreferences}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 700,
                    color: isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)',
                  }}
                >
                  Manage Preferences
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={rejectOptional}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 700,
                    borderRadius: '10px',
                    borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.2)',
                    color: isDark ? '#fff' : '#0f172a',
                  }}
                >
                  Reject Optional
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  onClick={acceptAll}
                  sx={{
                    textTransform: 'none',
                    fontWeight: 800,
                    borderRadius: '10px',
                    background: isDark
                      ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
                      : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                    color: isDark ? '#0f172a' : '#fff',
                  }}
                >
                  Accept All
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </Box>
      )}

      {/* Cookie Preferences Modal */}
      <Dialog
        open={preferencesOpen}
        onClose={closePreferences}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '20px',
            bgcolor: isDark ? '#0F172A' : '#ffffff',
            color: isDark ? '#f8fafc' : '#0f172a',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)'}`,
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 900, display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <ShieldCheck size={22} color={isDark ? '#2affff' : '#2563eb'} />
          Cookie &amp; Privacy Preferences
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Typography
              variant="body2"
              sx={{ color: isDark ? 'rgba(255,255,255,0.75)' : 'rgba(15,23,42,0.75)', lineHeight: 1.65 }}
            >
              Choose how optional storage and cookies may be used on public educational pages. You
              can update these preferences anytime from the footer.
            </Typography>

            <Box
              sx={{
                p: 2,
                borderRadius: '14px',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box sx={{ pr: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                    Essential Storage (Always Active)
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: isDark ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.65)' }}
                  >
                    Required for student/admin authentication, theme choice, and safeguarding
                    active examination progress.
                  </Typography>
                </Box>
                <Switch
                  checked
                  disabled
                  inputProps={{ 'aria-label': 'Essential storage (always active)' }}
                />
              </Stack>
            </Box>

            <Box
              sx={{
                p: 2,
                borderRadius: '14px',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box sx={{ pr: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                    Advertising Cookies (Google AdSense)
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: isDark ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.65)' }}
                  >
                    Allows Google AdSense to display relevant ads on eligible public learning pages
                    once approved. Never enabled on exam, login, or dashboard screens.
                  </Typography>
                </Box>
                <Switch
                  checked={draftAdvertising}
                  onChange={(e) => setDraftAdvertising(e.target.checked)}
                  inputProps={{ 'aria-label': 'Toggle advertising cookies preference' }}
                />
              </Stack>
            </Box>

            <Box
              sx={{
                p: 2,
                borderRadius: '14px',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box sx={{ pr: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                    Performance &amp; Analytics Preferences
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: isDark ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.65)' }}
                  >
                    Controls optional aggregate page-performance telemetry if enabled in the future.
                    No third-party behavioral analytics tracker is currently installed.
                  </Typography>
                </Box>
                <Switch
                  checked={draftAnalytics}
                  onChange={(e) => setDraftAnalytics(e.target.checked)}
                  inputProps={{ 'aria-label': 'Toggle performance and analytics preference' }}
                />
              </Stack>
            </Box>

            <Divider />
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              View full details in our{' '}
              <Box
                component={Link}
                to="/privacy-policy"
                onClick={closePreferences}
                sx={{ color: isDark ? '#2affff' : '#2563eb', fontWeight: 700 }}
              >
                Privacy Policy
              </Box>
              .
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={rejectOptional} color="inherit" sx={{ textTransform: 'none', fontWeight: 700 }}>
            Reject Optional
          </Button>
          <Button
            variant="contained"
            onClick={() =>
              savePreferences({ advertising: draftAdvertising, analytics: draftAnalytics })
            }
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '10px',
              background: isDark
                ? 'linear-gradient(135deg, #2affff 0%, #00c8c8 100%)'
                : 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
              color: isDark ? '#0f172a' : '#fff',
            }}
          >
            Save Preferences
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
