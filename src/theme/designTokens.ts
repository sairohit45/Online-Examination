/**
 * Centralized design tokens for GNITS Portal.
 * Unifies dark navy & cyan educational identity, spacing, typography,
 * borders, shadows, breakpoints, and reduced-motion transitions.
 */

export const COLORS = {
  brand: {
    navyBg: '#0B1220',
    navySurface: '#0F172A',
    navyElevated: '#1E293B',
    cyan: '#2AFFFF',
    cyanHover: '#00E5E5',
    cyanAccessibleLight: '#0E7490',
    bluePrimary: '#2563EB',
    blueHover: '#1D4ED8',
    indigo: '#6366F1',
    indigoDark: '#4F46E5',
  },
  semantic: {
    success: '#22C55E',
    successDark: '#16A34A',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceSubtle: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#64748B',
    border: 'rgba(15, 23, 42, 0.1)',
    borderStrong: 'rgba(15, 23, 42, 0.2)',
  },
  dark: {
    background: '#0B1220',
    surface: 'rgba(15, 23, 42, 0.78)',
    surfaceSolid: '#111827',
    surfaceElevated: '#1F2937',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    border: 'rgba(255, 255, 255, 0.1)',
    borderStrong: 'rgba(42, 255, 255, 0.35)',
  },
} as const;

export const TYPOGRAPHY = {
  fontFamilySans: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  fontFamilyHeading: '"Poppins", "Inter", system-ui, sans-serif',
  fontFamilyMono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace',
  scale: {
    h1: { xs: '1.9rem', md: '2.75rem' },
    h2: { xs: '1.45rem', md: '1.95rem' },
    h3: { xs: '1.15rem', md: '1.35rem' },
    body: '1rem',
    bodySm: '0.875rem',
    caption: '0.78rem',
  },
} as const;

export const SPACING = {
  sectionY: { xs: 5, md: 8 },
  cardPadding: { xs: 2.5, md: 3.5 },
  gridGap: 3,
} as const;

export const RADII = {
  sm: '10px',
  md: '14px',
  lg: '20px',
  xl: '24px',
  pill: '9999px',
} as const;

export const SHADOWS = {
  lightCard: '0 10px 28px rgba(15, 23, 42, 0.06)',
  darkCard: '0 12px 32px rgba(0, 0, 0, 0.38)',
  cyanGlow: '0 8px 24px rgba(42, 255, 255, 0.18)',
  blueGlow: '0 8px 24px rgba(37, 99, 235, 0.2)',
} as const;

export const BORDERS = {
  light: '1px solid rgba(15, 23, 42, 0.09)',
  dark: '1px solid rgba(255, 255, 255, 0.09)',
  cyanAccent: '1px solid rgba(42, 255, 255, 0.32)',
  blueAccent: '1px solid rgba(37, 99, 235, 0.28)',
} as const;

export const BREAKPOINTS = {
  xs: 0,
  sm: 600,
  md: 900,
  lg: 1200,
  xl: 1536,
} as const;

export const TRANSITIONS = {
  fast: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
  standard: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

export function getSurfaceTokens(mode: 'light' | 'dark') {
  const isDark = mode === 'dark';
  return {
    isDark,
    bg: isDark ? COLORS.dark.background : COLORS.light.background,
    surface: isDark ? COLORS.dark.surface : COLORS.light.surface,
    surfaceSubtle: isDark ? 'rgba(255, 255, 255, 0.03)' : COLORS.light.surfaceSubtle,
    textPrimary: isDark ? COLORS.dark.textPrimary : COLORS.light.textPrimary,
    textSecondary: isDark ? COLORS.dark.textSecondary : COLORS.light.textSecondary,
    textMuted: isDark ? COLORS.dark.textMuted : COLORS.light.textMuted,
    accent: isDark ? COLORS.brand.cyan : COLORS.brand.bluePrimary,
    accentTextOnFill: isDark ? '#0B1220' : '#FFFFFF',
    border: isDark ? BORDERS.dark : BORDERS.light,
    accentBorder: isDark ? BORDERS.cyanAccent : BORDERS.blueAccent,
    shadow: isDark ? SHADOWS.darkCard : SHADOWS.lightCard,
    cardSx: {
      borderRadius: RADII.lg,
      bgcolor: isDark ? COLORS.dark.surface : COLORS.light.surface,
      border: isDark ? BORDERS.dark : BORDERS.light,
      boxShadow: isDark ? SHADOWS.darkCard : SHADOWS.lightCard,
      transition: TRANSITIONS.fast,
    },
  };
}
