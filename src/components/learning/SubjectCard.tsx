import { Link } from 'react-router-dom';
import { Box, Button, Card, CardContent, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import { ArrowRight, BookOpen, Code2, FlaskConical, FolderKanban } from 'lucide-react';
import { LearningSubjectSummary } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

const KIND_LABELS: Record<string, string> = {
  theory: 'Theory',
  theory_practical: 'Theory + Lab',
  lab: 'Laboratory',
  mandatory: 'Foundation',
  project: 'Project',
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
  const totalTopics = Math.max(0, Number(subject.topic_count || 0));
  const studentPct =
    subject.progressPct !== undefined
      ? Math.min(100, Number(subject.progressPct || 0))
      : totalTopics > 0
      ? Math.min(100, Math.round((studentRead / totalTopics) * 100))
      : 0;

  return (
    <Card
      sx={{
        ...tokens.cardSx,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        transition: 'transform 0.2s ease, border-color 0.2s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: tokens.accent,
        },
      }}
    >
      <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 1.25 }}>
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
            {subject.departmentCode && (
              <Chip
                size="small"
                label={subject.departmentCode}
                sx={{
                  fontWeight: 800,
                  fontSize: '0.7rem',
                  bgcolor: tokens.isDark ? 'rgba(42,255,255,0.14)' : 'rgba(37,99,235,0.1)',
                  color: tokens.accent,
                }}
              />
            )}
            {subject.semesterCode && (
              <Chip
                size="small"
                label={`Sem ${subject.semesterCode}`}
                variant="outlined"
                sx={{ fontSize: '0.7rem', fontWeight: 700, color: tokens.textSecondary }}
              />
            )}
            {!subject.departmentCode && (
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
            )}
          </Stack>

          <Stack direction="row" spacing={0.5} flexShrink={0}>
            {subject.courseCode && (
              <Chip
                size="small"
                label={subject.courseCode}
                sx={{ fontFamily: 'monospace', fontSize: '0.7rem', fontWeight: 800 }}
              />
            )}
            {subject.isElective !== undefined ? (
              <Chip
                size="small"
                label={subject.isElective ? subject.electiveBucket || 'Elective' : KIND_LABELS[subject.subject_kind] || 'Core'}
                color={subject.isElective ? 'secondary' : 'default'}
                variant="outlined"
                sx={{ fontSize: '0.68rem', fontWeight: 700 }}
              />
            ) : (
              <Chip
                size="small"
                label={KIND_LABELS[subject.subject_kind] || 'Subject'}
                variant="outlined"
                sx={{ fontSize: '0.68rem', fontWeight: 700, color: tokens.textSecondary }}
              />
            )}
          </Stack>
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
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: tokens.textMuted }}>
              {isLab
                ? `${subject.topic_count} Experiments`
                : `${subject.unit_count} ${subject.unit_count === 1 ? 'Module' : 'Units'} • ${subject.topic_count} Topics`}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent }}>
              {studentPct}% Progress
            </Typography>
          </Stack>

          <LinearProgress
            variant="determinate"
            value={studentPct}
            sx={{
              height: 5,
              borderRadius: 99,
              mb: 1.5,
              bgcolor: tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
              '& .MuiLinearProgress-bar': { bgcolor: tokens.accent },
            }}
          />

          <Button
            component={Link}
            to={targetUrl}
            fullWidth
            size="small"
            variant="outlined"
            endIcon={<ArrowRight size={14} />}
            sx={{
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 800,
              borderColor: tokens.isDark ? 'rgba(42,255,255,0.28)' : 'rgba(37,99,235,0.3)',
              color: tokens.accent,
              '&:hover': {
                borderColor: tokens.accent,
                bgcolor: tokens.isDark ? 'rgba(42,255,255,0.08)' : 'rgba(37,99,235,0.06)',
              },
            }}
          >
            {isLab ? 'Explore Lab' : 'Explore Subject'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
