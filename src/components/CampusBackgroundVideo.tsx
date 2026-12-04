import { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import { useBranding } from '@/context/BrandingContext';
import collegeVideo from '@/assets/college-login-background.mp4.asset.json';

interface CampusBackgroundVideoProps {
  opacity?: number;
}

/**
 * Ambient campus video layer with graceful source cascading:
 * 1. Admin-configured `settings.hero_video_url`
 * 2. Local static `/college-campus.mp4` in public/
 * 3. Bundled campus asset reference
 * Automatically falls back to a smooth animated CSS mesh backdrop if video fails to load.
 */
export default function CampusBackgroundVideo({ opacity = 1 }: CampusBackgroundVideoProps) {
  const { settings } = useBranding();
  const [sourceIdx, setSourceIdx] = useState(0);

  const candidates = useMemo(() => {
    const raw = [settings.hero_video_url, '/college-campus.mp4', collegeVideo?.url];
    const unique: string[] = [];
    for (const item of raw) {
      const trimmed = String(item || '').trim();
      if (trimmed && !unique.includes(trimmed)) {
        unique.push(trimmed);
      }
    }
    return unique;
  }, [settings.hero_video_url]);

  useEffect(() => {
    setSourceIdx(0);
  }, [candidates]);

  const activeSrc = candidates[sourceIdx];

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        background:
          'radial-gradient(circle at 18% 22%, rgba(37, 99, 235, 0.36) 0%, transparent 48%), radial-gradient(circle at 82% 76%, rgba(14, 165, 233, 0.28) 0%, transparent 45%), linear-gradient(135deg, #071329 0%, #0f2952 55%, #0b1630 100%)',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '-25%',
          background:
            'radial-gradient(circle at 35% 40%, rgba(56, 189, 248, 0.14) 0%, transparent 45%), radial-gradient(circle at 70% 55%, rgba(59, 130, 246, 0.18) 0%, transparent 45%)',
          animation: 'gnitsAmbientShift 16s ease-in-out infinite alternate',
        },
        '@keyframes gnitsAmbientShift': {
          '0%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '100%': { transform: 'translate3d(-3%, 2%, 0) scale(1.06)' },
        },
      }}
    >
      {activeSrc && (
        <Box
          key={activeSrc}
          component="video"
          src={activeSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onError={() => setSourceIdx((idx) => idx + 1)}
          sx={{
            position: 'relative',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            opacity,
          }}
        />
      )}
    </Box>
  );
}
