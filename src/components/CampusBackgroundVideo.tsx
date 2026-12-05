import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Chip, Typography } from '@mui/material';
import { useBranding } from '@/context/BrandingContext';
import collegeVideo from '@/assets/college-login-background.mp4.asset.json';
import gnitsCampusVideo from '../../gnits video.mp4';

interface CampusBackgroundVideoProps {
  opacity?: number;
  variant?: 'ambient' | 'showcase';
}

function extractYouTubeId(rawUrl: string): string | null {
  const url = String(rawUrl || '').trim();
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

const CAMPUS_SHOWCASE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 360" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#93c5fd"/>
      <stop offset="55%" stop-color="#dbeafe"/>
      <stop offset="100%" stop-color="#eff6ff"/>
    </linearGradient>
    <linearGradient id="bldg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="lawn" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#065f46"/>
      <stop offset="50%" stop-color="#047857"/>
      <stop offset="100%" stop-color="#065f46"/>
    </linearGradient>
  </defs>
  <rect width="1440" height="360" fill="url(#sky)"/>
  <circle cx="1180" cy="78" r="44" fill="#fef08a" opacity="0.72"/>
  <path d="M0 300 Q360 278 720 296 T1440 288 L1440 360 L0 360 Z" fill="#0f2952" opacity="0.16"/>
  <rect x="190" y="130" width="290" height="175" rx="4" fill="url(#bldg)" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="184" y="120" width="302" height="14" rx="2" fill="#991b1b" opacity="0.85"/>
  <rect x="960" y="130" width="290" height="175" rx="4" fill="url(#bldg)" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="954" y="120" width="302" height="14" rx="2" fill="#991b1b" opacity="0.85"/>
  <rect x="460" y="76" width="520" height="230" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="2.5"/>
  <rect x="452" y="64" width="536" height="16" rx="3" fill="#0f2952"/>
  <polygon points="560,64 720,26 880,64" fill="#1e3a8a"/>
  <rect x="615" y="196" width="210" height="110" fill="#e2e8f0" rx="4"/>
  <path d="M678 306 L678 232 A42 42 0 0 1 762 232 L762 306 Z" fill="#1e3a8a"/>
  <rect x="595" y="124" width="16" height="182" fill="#f1f5f9" stroke="#cbd5e1"/>
  <rect x="655" y="124" width="16" height="182" fill="#f1f5f9" stroke="#cbd5e1"/>
  <rect x="769" y="124" width="16" height="182" fill="#f1f5f9" stroke="#cbd5e1"/>
  <rect x="829" y="124" width="16" height="182" fill="#f1f5f9" stroke="#cbd5e1"/>
  <g fill="#3b82f6" opacity="0.65">
    <rect x="490" y="102" width="34" height="36" rx="3"/><rect x="542" y="102" width="34" height="36" rx="3"/>
    <rect x="864" y="102" width="34" height="36" rx="3"/><rect x="916" y="102" width="34" height="36" rx="3"/>
    <rect x="490" y="160" width="34" height="36" rx="3"/><rect x="542" y="160" width="34" height="36" rx="3"/>
    <rect x="864" y="160" width="34" height="36" rx="3"/><rect x="916" y="160" width="34" height="36" rx="3"/>
    <rect x="220" y="154" width="32" height="34" rx="3"/><rect x="275" y="154" width="32" height="34" rx="3"/>
    <rect x="330" y="154" width="32" height="34" rx="3"/><rect x="385" y="154" width="32" height="34" rx="3"/>
    <rect x="220" y="212" width="32" height="34" rx="3"/><rect x="275" y="212" width="32" height="34" rx="3"/>
    <rect x="330" y="212" width="32" height="34" rx="3"/><rect x="385" y="212" width="32" height="34" rx="3"/>
    <rect x="995" y="154" width="32" height="34" rx="3"/><rect x="1050" y="154" width="32" height="34" rx="3"/>
    <rect x="1105" y="154" width="32" height="34" rx="3"/><rect x="1160" y="154" width="32" height="34" rx="3"/>
    <rect x="995" y="212" width="32" height="34" rx="3"/><rect x="1050" y="212" width="32" height="34" rx="3"/>
    <rect x="1105" y="212" width="32" height="34" rx="3"/><rect x="1160" y="212" width="32" height="34" rx="3"/>
  </g>
  <circle cx="110" cy="215" r="78" fill="#15803d" opacity="0.88"/>
  <circle cx="160" cy="245" r="56" fill="#166534" opacity="0.92"/>
  <circle cx="1330" cy="215" r="78" fill="#15803d" opacity="0.88"/>
  <circle cx="1280" cy="245" r="56" fill="#166534" opacity="0.92"/>
  <rect x="0" y="302" width="1440" height="58" fill="url(#lawn)"/>
  <polygon points="620,304 820,304 940,360 500,360" fill="#cbd5e1" opacity="0.85"/>
</svg>`;

/**
 * Campus video layer with bundled GNITS campus MP4 playback and watermark crop:
 * 1. Admin-configured `settings.hero_video_url` (supports direct .mp4/.webm OR YouTube URLs)
 * 2. Build-time `VITE_CAMPUS_VIDEO_URL`
 * 3. Bundled `gnits video.mp4` imported via Vite
 * 4. Optional `/college-campus.mp4` fallback and asset metadata reference
 */
export default function CampusBackgroundVideo({
  opacity = 1,
  variant = 'ambient',
}: CampusBackgroundVideoProps) {
  const { settings } = useBranding();
  const [sourceIdx, setSourceIdx] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const seekedRef = useRef(false);

  const candidates = useMemo(() => {
    const envUrl = import.meta.env.VITE_CAMPUS_VIDEO_URL as string | undefined;
    const raw = [
      settings.hero_video_url,
      envUrl,
      gnitsCampusVideo,
      '/college-campus.mp4',
      collegeVideo?.url,
    ];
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
    setVideoReady(false);
    seekedRef.current = false;
  }, [candidates]);

  const activeSrc = candidates[sourceIdx];
  const youtubeId = activeSrc ? extractYouTubeId(activeSrc) : null;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || youtubeId) return;
    el.defaultMuted = true;
    el.muted = true;
    el.play().catch(() => {});
  }, [activeSrc, youtubeId]);

  const showcaseUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(CAMPUS_SHOWCASE_SVG)}`;

  return (
    <Box
      aria-hidden={variant === 'ambient'}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        background:
          variant === 'showcase'
            ? '#0b1830'
            : 'radial-gradient(circle at 18% 22%, rgba(37, 99, 235, 0.36) 0%, transparent 48%), radial-gradient(circle at 82% 76%, rgba(14, 165, 233, 0.28) 0%, transparent 45%), linear-gradient(135deg, #071329 0%, #0f2952 55%, #0b1630 100%)',
      }}
    >
      {variant === 'showcase' && !videoReady && !youtubeId && (
        <>
          <Box
            component="img"
            src={showcaseUri}
            alt="GNITS Campus Banner"
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(7,19,41,0.12) 0%, rgba(7,19,41,0.08) 65%, rgba(7,19,41,0.65) 100%)',
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              left: { xs: 16, md: 32 },
              bottom: { xs: 14, md: 20 },
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              flexWrap: 'wrap',
            }}
          >
            <Chip
              size="small"
              label="GNITS Campus • Shaikpet, Hyderabad"
              sx={{
                fontWeight: 800,
                bgcolor: 'rgba(7, 19, 41, 0.78)',
                color: '#f8fafc',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(125, 211, 252, 0.35)',
              }}
            />
            <Typography variant="caption" sx={{ color: '#e2e8f0', fontWeight: 700, textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
              G. Narayanamma Institute of Technology &amp; Science
            </Typography>
          </Box>
        </>
      )}

      {youtubeId ? (
        <Box
          component="iframe"
          title="GNITS Campus Video"
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${youtubeId}&playsinline=1&rel=0&modestbranding=1`}
          allow="autoplay; encrypted-media"
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '100vw',
            height: '56.25vw',
            minWidth: '100%',
            minHeight: '100%',
            transform: 'translate(-50%, -50%) scale(1.18)',
            border: 0,
            opacity,
            pointerEvents: 'none',
          }}
        />
      ) : (
        activeSrc && (
          <Box
            key={activeSrc}
            ref={videoRef}
            component="video"
            src={activeSrc}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            tabIndex={-1}
            onLoadedMetadata={() => {
              const el = videoRef.current;
              if (!el) return;
              el.defaultMuted = true;
              el.muted = true;
              // Skip the black opening frame so the aerial campus shot shows right away
              if (!seekedRef.current && Number.isFinite(el.duration) && el.duration > 2 && el.currentTime < 0.8) {
                seekedRef.current = true;
                el.currentTime = 1.0;
              }
            }}
            onLoadedData={() => {
              setVideoReady(true);
              videoRef.current?.play().catch(() => {});
            }}
            onCanPlay={() => {
              setVideoReady(true);
              videoRef.current?.play().catch(() => {});
            }}
            onError={() => {
              setVideoReady(false);
              setSourceIdx((idx) => idx + 1);
            }}
            sx={{
              position: 'relative',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: variant === 'showcase' ? '50% 34%' : '50% 22%',
              // Scale downward from top-center so the bottom-right video watermark is cropped off across all viewports
              transform: 'scale(1.22)',
              transformOrigin: '50% 0%',
              opacity: videoReady ? opacity : 0,
              transition: 'opacity 0.35s ease',
            }}
          />
        )
      )}

      {variant === 'showcase' && videoReady && (
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 36,
            background: 'linear-gradient(180deg, transparent 0%, rgba(7, 19, 41, 0.72) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}
    </Box>
  );
}
