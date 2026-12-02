import { Link } from 'react-router-dom';
import { Box, Button, Chip, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import { ArrowRight, CheckCircle2, Code2, HelpCircle } from 'lucide-react';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

interface TocSection {
  id: string;
  label: string;
  visible: boolean;
}

interface TopicRightTocProps {
  topicSlug: string;
  difficulty: string;
  estimatedReadMins: number;
  scrollPct: number;
  sections: TocSection[];
  hasPractice: boolean;
  hasCoding: boolean;
  relatedTopics: { slug: string; title: string; difficulty: string }[];
}

export default function TopicRightToc({
  topicSlug,
  difficulty,
  estimatedReadMins,
  scrollPct,
  sections,
  hasPractice,
  hasCoding,
  relatedTopics,
}: TopicRightTocProps) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);

  return (
    <Stack spacing={2}>
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: '16px',
          bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.78)' : '#ffffff',
          borderColor: tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Chip size="small" label={difficulty} sx={{ fontWeight: 700, fontSize: '0.72rem' }} />
          <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>
            ~{estimatedReadMins} min read
          </Typography>
        </Stack>

        <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textSecondary }}>
            Reading Progress
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent }}>
            {scrollPct}%
          </Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={scrollPct}
          sx={{
            height: 6,
            borderRadius: 99,
            mb: 2,
            bgcolor: tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
            '& .MuiLinearProgress-bar': { bgcolor: tokens.accent },
          }}
        />

        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 0.7, color: tokens.textMuted, display: 'block', mb: 1 }}>
          ON THIS PAGE
        </Typography>
        <Stack spacing={0.6}>
          {sections
            .filter((s) => s.visible)
            .map((sec) => (
              <Box
                key={sec.id}
                component="a"
                href={`#${sec.id}`}
                sx={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: tokens.textSecondary,
                  textDecoration: 'none',
                  py: 0.25,
                  '&:hover': { color: tokens.accent },
                }}
              >
                {sec.label}
              </Box>
            ))}
        </Stack>

        <Stack spacing={1} sx={{ mt: 2, pt: 1.5, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
          {hasPractice && (
            <Button
              component={Link}
              to={`/learning/topic/${topicSlug}/practice`}
              size="small"
              variant="contained"
              startIcon={<HelpCircle size={15} />}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
            >
              Open Full Practice & Quiz
            </Button>
          )}
          {hasCoding && (
            <Button
              component={Link}
              to={`/learning/coding?topic=${encodeURIComponent(topicSlug)}`}
              size="small"
              variant="outlined"
              startIcon={<Code2 size={15} />}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
            >
              Solve Coding Challenge
            </Button>
          )}
        </Stack>
      </Paper>

      {relatedTopics.length > 0 && (
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: '16px',
            bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.78)' : '#ffffff',
            borderColor: tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 0.7, color: tokens.textMuted, display: 'block', mb: 1 }}>
            RELATED TOPICS
          </Typography>
          <Stack spacing={0.85}>
            {relatedTopics.map((rt) => (
              <Box
                key={rt.slug}
                component={Link}
                to={`/learning/topic/${rt.slug}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  textDecoration: 'none',
                  color: tokens.textPrimary,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  '&:hover': { color: tokens.accent },
                }}
              >
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
                  <CheckCircle2 size={13} color={tokens.accent} />
                  <Typography variant="caption" noWrap sx={{ fontWeight: 600, color: 'inherit' }}>
                    {rt.title}
                  </Typography>
                </Stack>
                <ArrowRight size={13} />
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
