import { Link } from 'react-router-dom';
import { Box, Card, CardContent, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import { ArrowRight, BookOpen, Code2, FlaskConical, FolderKanban } from 'lucide-react';
import { LearningSubjectSummary } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

const KIND_LABELS: Record<string, string> = {
  theory: 'Theory',
  theory_practical: 'Theory + Lab',
  lab: 'Laboratory',
  mandatory: 'Foundation',
  project: 'Project Milestone',
  seminar: 'Seminar',
};

export default function SubjectCard({ subject }: { subject: LearningSubjectSummary }) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);

  const isLab = subject.subject_kind === 'lab';
  const isProject = subject.subject_kind === 'project' || subject.subject_kind === 'seminar';
  const targetUrl = isLab ? `/learning/labs/${subject.slug}` : `/learning/subject/${subject.slug}`;

  const Icon = isLab ? FlaskConical : isProject ? FolderKanban : subject.browse_category === 'Programming' ? Code2 : BookOpen;
  const studentRead = Number(subject.studentReadCount || 0);
  const totalTopics = Math.max(1, Number(subject.topic_count || 1));
  const studentPct = Math.min(100, Math.round((studentRead / totalTopics) * 100));

  return (
    <Card
      component={Link}
      to={targetUrl}
      sx={{
        ...tokens.cardSx,
        textDecoration: 'none',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: tokens.accent,
        },
      }}
    >
      <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 1.5 }}>
          <Chip
            size="small"
            icon={<Icon size={13} />}
            label={subject.browse_category}
            sx={{
              fontWeight: 700,
              fontSize: '0.72rem',
              bgcolor: tokens.isDark ? 'rgba(42,255,255,0.1)' : 'rgba(37,99,235,0.08)',
              color: tokens.accent,
              '& .MuiChip-icon': { color: 'inherit' },
            }}
          />
          <Chip
            size="small"
            label={KIND_LABELS[subject.subject_kind] || 'Subject'}
            variant="outlined"
            sx={{ fontSize: '0.68rem', fontWeight: 700, color: tokens.textSecondary }}
          />
        </Stack>

        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            fontSize: '1.02rem',
            lineHeight: 1.35,
            color: tokens.textPrimary,
            mb: 1,
          }}
        >
          {subject.title}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: tokens.textSecondary,
            lineHeight: 1.55,
            flex: 1,
            mb: 2,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {subject.introduction || `Complete unit-wise study guide, topics, examples and assessments for ${subject.title}.`}
        </Typography>

        <Box sx={{ pt: 1.25, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'}` }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: studentRead > 0 ? 1 : 0 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>
              {isLab
                ? `${subject.topic_count} Experiments`
                : `${subject.unit_count} ${subject.unit_count === 1 ? 'Module' : 'Units'} • ${subject.topic_count} Topics`}
            </Typography>
            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: tokens.accent, fontWeight: 700, fontSize: '0.78rem' }}>
              <span>{isLab ? 'Open Lab' : 'Study'}</span>
              <ArrowRight size={14} />
            </Stack>
          </Stack>

          {studentRead > 0 && (
            <Box>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.4 }}>
                <Typography variant="caption" sx={{ fontSize: '0.68rem', fontWeight: 700, color: tokens.accent }}>
                  My Progress
                </Typography>
                <Typography variant="caption" sx={{ fontSize: '0.68rem', fontWeight: 700, color: tokens.textSecondary }}>
                  {studentPct}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={studentPct}
                sx={{
                  height: 5,
                  borderRadius: 99,
                  bgcolor: tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                  '& .MuiLinearProgress-bar': { bgcolor: tokens.accent },
                }}
              />
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
