import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box } from '@mui/material';
import gnitsLogo from '@/assets/gnits-logo.webp';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useThemeContext } from '@/context/ThemeContext';
import ContactDialog from '@/components/ContactDialog';

interface LoginLayoutProps {
  children: React.ReactNode;
}

const LoginLayout: React.FC<LoginLayoutProps> = ({ children }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.volume = 0;
    vid.play().catch(() => {});
  }, []);

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        width: '100vw',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* ── Background Video / Gradient (HD Ken Burns) ── */}
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          overflow: 'hidden',
          '&:after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: isDark
              ? 'linear-gradient(135deg, rgba(5,10,30,0.55) 0%, rgba(15,20,50,0.65) 100%)'
              : 'linear-gradient(135deg, rgba(230,240,255,0.45) 0%, rgba(210,230,255,0.55) 100%)',
            zIndex: 1,
          },
          '@keyframes kenBurns': {
            '0%':   { transform: 'scale(1.08) translate(0%, 0%)' },
            '50%':  { transform: 'scale(1.18) translate(-2%, -1.5%)' },
            '100%': { transform: 'scale(1.08) translate(0%, 0%)' },
          },
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'saturate(1.15) contrast(1.08) brightness(1.05)',
            animation: 'kenBurns 30s ease-in-out infinite',
            transformOrigin: 'center center',
          }}
        >
          <source src="/platform-guide.mp4" type="video/mp4" />
        </video>

        {/* Animated gradient orbs */}
        <Box sx={{
          position: 'absolute', inset: 0, zIndex: 0,
          background: isDark
            ? `
              radial-gradient(ellipse 600px 500px at 10% 20%, rgba(42, 255, 255, 0.06) 0%, transparent 70%),
              radial-gradient(ellipse 700px 600px at 90% 80%, rgba(99, 102, 241, 0.08) 0%, transparent 70%),
              radial-gradient(ellipse 500px 400px at 50% 50%, rgba(42, 255, 255, 0.03) 0%, transparent 70%)
            `
            : `
              radial-gradient(ellipse 600px 500px at 10% 20%, rgba(42, 180, 255, 0.12) 0%, transparent 70%),
              radial-gradient(ellipse 700px 600px at 90% 80%, rgba(99, 102, 241, 0.1) 0%, transparent 70%)
            `,
        }} />

        {/* Grid / circuit lines overlay */}
        <Box sx={{
          position: 'absolute', inset: 0, zIndex: 0, opacity: isDark ? 0.03 : 0.04,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }} />
      </Box>

      {/* ── Top Bar: Logo + Theme Toggle ── */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: { xs: 3, md: 6 },
          pt: 3,
          pb: 1,
        }}
      >
        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#ffffff',
              border: `2px solid ${isDark ? 'rgba(42,255,255,0.4)' : 'rgba(42,180,255,0.4)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0,
              p: '4px',
            }}
          >
            <Box
              component="img"
              src={gnitsLogo}
              alt="Logo"
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          </Box>
          <Box>
            <Box
              component="span"
              sx={{
                display: 'block',
                fontWeight: 900,
                fontSize: '1rem',
                letterSpacing: '-0.02em',
                color: isDark ? '#fff' : '#0f172a',
                fontFamily: "'Poppins', sans-serif",
              }}
            >
              GNITS Portal
            </Box>
            <Box
              component="span"
              sx={{
                display: 'block',
                fontSize: '0.65rem',
                fontWeight: 600,
                color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
                letterSpacing: 1.5,
              }}
            >
              EXAMINATION SYSTEM
            </Box>
          </Box>
        </Box>

        {/* Theme Toggle */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: 2,
            py: 1,
            borderRadius: '50px',
            bgcolor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
            backdropFilter: 'blur(10px)',
          }}
        >
          <Box
            component="span"
            sx={{
              fontSize: '0.7rem',
              fontWeight: 700,
              color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)',
              letterSpacing: 0.5,
            }}
          >
            {isDark ? 'DARK' : 'LIGHT'}
          </Box>
          <ThemeToggle variant="header" />
        </Box>
      </Box>

      {/* ── Main Content: Centered Card ── */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          py: 4,
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 480,
            animation: 'loginFadeUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards',
            '@keyframes loginFadeUp': {
              from: { opacity: 0, transform: 'translateY(24px)' },
              to: { opacity: 1, transform: 'translateY(0)' },
            },
          }}
        >
          {children}
        </Box>
      </Box>

      {/* Bottom Footer Links */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          pb: 4,
          display: 'flex',
          justifyContent: 'center',
          gap: { xs: 2.5, sm: 4 },
          px: 2,
          flexWrap: 'wrap'
        }}
      >
        {[
          { label: 'Privacy Policy', path: '/privacy-policy' },
          { label: 'Terms & Conditions', path: '/terms-and-conditions' },
          { label: 'Contact', path: '#contact', action: () => setContactOpen(true) },
          { label: 'About', path: '/about' }
        ].map((link) => {
          const commonSx = {
            color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)',
            fontSize: '0.7rem',
            fontWeight: 800,
            textDecoration: 'none',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            '&:hover': {
              color: isDark ? '#2affff' : '#3b82f6',
              transform: 'translateY(-1px)'
            }
          } as const;
          if (link.action) {
            return (
              <Box key={link.label} component="span" onClick={link.action} sx={commonSx}>
                {link.label}
              </Box>
            );
          }
          return (
            <Box key={link.path} component={Link} to={link.path} sx={commonSx}>
              {link.label}
            </Box>
          );
        })}
      </Box>
      <ContactDialog open={contactOpen} onClose={() => setContactOpen(false)} />
    </Box>
  );
};

export default LoginLayout;
