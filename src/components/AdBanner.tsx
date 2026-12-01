import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { useThemeContext } from '@/context/ThemeContext';
import { useCookieConsent } from '@/context/CookieConsentContext';
import {
  ADSENSE_BANNER_SLOT,
  ADSENSE_CLIENT_ID,
  canRenderManualAds,
} from '@/config/adsConfig';

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export interface AdBannerProps {
  /** AdSense ad unit slot ID (data-ad-slot). Falls back to VITE_ADSENSE_BANNER_SLOT. */
  slot?: string;
  /** AdSense publisher client ID. */
  client?: string;
  /** AdSense format attribute. Defaults to "auto". */
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal' | 'vertical';
  /** Enables responsive full-width sizing. Defaults to true. */
  fullWidthResponsive?: boolean;
  /** Optional subtle caption shown above the ad unit. */
  label?: string;
  /** Optional MUI container style overrides. */
  sx?: SxProps<Theme>;
}

/**
 * Renders a responsive Google AdSense display unit only when:
 *  - Site approval is enabled (VITE_ADSENSE_APPROVED=true)
 *  - User has consented to advertising cookies
 *  - Current route is an eligible public educational page
 *  - A valid ad slot ID is provided
 *
 * Returns null without mounting an <ins> node when any check fails.
 */
export default function AdBanner({
  slot,
  client = ADSENSE_CLIENT_ID,
  format = 'auto',
  fullWidthResponsive = true,
  label = 'Advertisement',
  sx,
}: AdBannerProps) {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const { pathname } = useLocation();
  const { consent } = useCookieConsent();
  const insRef = useRef<HTMLModElement>(null);

  const resolvedSlot = (slot ?? ADSENSE_BANNER_SLOT).trim();
  const allowed = canRenderManualAds(pathname, resolvedSlot, consent.advertising);

  useEffect(() => {
    if (!allowed || !resolvedSlot || !insRef.current) return;

    const el = insRef.current;
    if (el.dataset.adsbygoogleStatus || el.dataset.adInitialized) {
      return;
    }
    el.dataset.adInitialized = 'true';

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Fail silently when blocked by extensions or network rules.
    }
  }, [allowed, resolvedSlot, pathname]);

  if (!allowed) {
    return null;
  }

  return (
    <Box
      aria-label={label}
      sx={{
        width: '100%',
        minWidth: 250,
        my: 4,
        p: 2,
        borderRadius: '16px',
        bgcolor: isDark ? 'rgba(15, 23, 42, 0.5)' : 'rgba(255, 255, 255, 0.85)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
        textAlign: 'center',
        overflow: 'hidden',
        ...sx,
      }}
    >
      {label && (
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mb: 1,
            fontSize: '0.65rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            fontWeight: 700,
            color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.4)',
          }}
        >
          {label}
        </Typography>
      )}
      <ins
        key={`${pathname}:${resolvedSlot}`}
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', minHeight: 90 }}
        data-ad-client={client}
        data-ad-slot={resolvedSlot}
        data-ad-format={format}
        data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
      />
    </Box>
  );
}
