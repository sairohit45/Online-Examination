import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { useThemeContext } from '@/context/ThemeContext';

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export interface AdBannerProps {
  /** AdSense ad unit slot ID (data-ad-slot). Falls back to VITE_ADSENSE_BANNER_SLOT. */
  slot?: string;
  /** AdSense publisher client ID. Defaults to ca-pub-5986260898884554. */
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

const DEFAULT_CLIENT = 'ca-pub-5986260898884554';

/**
 * Renders a responsive Google AdSense unit when an ad slot ID is configured.
 * Returns null when no slot ID is set so unconfigured builds do not emit invalid AdSense requests.
 */
export default function AdBanner({
  slot,
  client = DEFAULT_CLIENT,
  format = 'auto',
  fullWidthResponsive = true,
  label = 'Advertisement',
  sx,
}: AdBannerProps) {
  const { mode } = useThemeContext();
  const isDark = mode === 'dark';
  const insRef = useRef<HTMLModElement>(null);

  const resolvedSlot = (slot ?? import.meta.env.VITE_ADSENSE_BANNER_SLOT ?? '').trim();

  useEffect(() => {
    if (!resolvedSlot || !insRef.current) return;
    // Guard against React StrictMode double-invocation on the same <ins> node.
    if (insRef.current.dataset.adsbygoogleStatus || insRef.current.dataset.adInitialized) {
      return;
    }
    insRef.current.dataset.adInitialized = 'true';

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense initialization errors when blocked by ad blockers or offline mode.
    }
  }, [resolvedSlot]);

  if (!resolvedSlot) {
    return null;
  }

  return (
    <Box
      aria-label={label}
      sx={{
        width: '100%',
        minWidth: 250,
        my: 3,
        p: 1.5,
        borderRadius: '16px',
        bgcolor: isDark ? 'rgba(15, 23, 42, 0.5)' : 'rgba(255, 255, 255, 0.8)',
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
        key={resolvedSlot}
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
