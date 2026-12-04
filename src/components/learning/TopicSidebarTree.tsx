import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Collapse, List, ListItemButton, Stack, Typography } from '@mui/material';
import { BookOpen, CheckCircle2, ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

export interface SidebarTopicNode {
  id: number;
  unit_id: number;
  slug: string;
  title: string;
  has_full_content: number | boolean;
}

export interface SidebarUnitNode {
  id: number;
  unit_number: number;
  slug: string;
  title: string;
  approx_hours?: string | null;
  topics: SidebarTopicNode[];
}

interface TopicSidebarTreeProps {
  subjectSlug: string;
  subjectTitle: string;
  currentTopicSlug: string;
  currentSubtopics?: { id: number; slug: string; title: string }[];
  units: SidebarUnitNode[];
  onNavigate?: () => void;
}

export default function TopicSidebarTree({
  subjectSlug,
  subjectTitle,
  currentTopicSlug,
  currentSubtopics = [],
  units,
  onNavigate,
}: TopicSidebarTreeProps) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);

  const handleSelectSubtopic = (sub: { slug?: string; title: string }) => {
    const cleanSlug =
      sub.slug ||
      sub.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const anchorId = `subtopic-${cleanSlug}`;
    try {
      window.history.replaceState(null, '', `#${anchorId}`);
    } catch {
      // ignore history errors
    }
    window.dispatchEvent(new CustomEvent('gnits:select-subtopic', { detail: { anchorId, title: sub.title } }));
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onNavigate?.();
  };

  const activeUnitId = units.find((u) => u.topics.some((t) => t.slug === currentTopicSlug))?.id ?? units[0]?.id;
  const [openUnits, setOpenUnits] = useState<Record<number, boolean>>(() =>
    activeUnitId ? { [activeUnitId]: true } : {}
  );

  const toggleUnit = (uid: number) => {
    setOpenUnits((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: '16px',
        bgcolor: tokens.isDark ? 'rgba(15, 23, 42, 0.78)' : '#ffffff',
        border: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
      }}
    >
      <Typography
        component={Link}
        to={`/learning/subject/${subjectSlug}`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontWeight: 900,
          fontSize: '0.92rem',
          color: tokens.accent,
          textDecoration: 'none',
          pb: 1.5,
          mb: 1.5,
          borderBottom: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}`,
        }}
      >
        <BookOpen size={16} />
        <span>{subjectTitle}</span>
      </Typography>

      <List disablePadding dense>
        {units.map((unit) => {
          const isOpen = openUnits[unit.id] ?? unit.id === activeUnitId;
          return (
            <Box key={unit.id} sx={{ mb: 1 }}>
              <ListItemButton
                onClick={() => toggleUnit(unit.id)}
                sx={{
                  borderRadius: '10px',
                  px: 1,
                  py: 0.75,
                  bgcolor: tokens.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)',
                }}
              >
                <Box sx={{ mr: 0.75, display: 'flex', color: tokens.textMuted }}>
                  {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textPrimary, lineHeight: 1.35 }}>
                  Unit {unit.unit_number}: {unit.title}
                </Typography>
              </ListItemButton>

              <Collapse in={isOpen} timeout="auto" unmountOnExit>
                <Stack spacing={0.25} sx={{ pl: 1.5, pt: 0.5 }}>
                  {unit.topics.map((t) => {
                    const isCurrent = t.slug === currentTopicSlug;
                    return (
                      <Box key={t.id}>
                        <ListItemButton
                          component={Link}
                          to={`/learning/topic/${t.slug}`}
                          onClick={onNavigate}
                          sx={{
                            borderRadius: '8px',
                            py: 0.65,
                            px: 1.25,
                            bgcolor: isCurrent
                              ? tokens.isDark
                                ? 'rgba(42,255,255,0.12)'
                                : 'rgba(37,99,235,0.1)'
                              : 'transparent',
                            borderLeft: isCurrent ? `3px solid ${tokens.accent}` : '3px solid transparent',
                          }}
                        >
                          <Box sx={{ mr: 0.9, display: 'flex', color: t.has_full_content ? '#22c55e' : tokens.textMuted }}>
                            {t.has_full_content ? <CheckCircle2 size={13} /> : <FileText size={13} />}
                          </Box>
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: isCurrent ? 800 : 600,
                              color: isCurrent ? tokens.accent : tokens.textSecondary,
                              lineHeight: 1.35,
                            }}
                          >
                            {t.title}
                          </Typography>
                        </ListItemButton>

                        {isCurrent && currentSubtopics.length > 0 && (
                          <Stack spacing={0.35} sx={{ pl: 2.5, py: 0.45 }}>
                            {currentSubtopics.map((sub) => (
                              <ListItemButton
                                key={sub.id}
                                onClick={() => handleSelectSubtopic(sub)}
                                sx={{
                                  py: 0.35,
                                  px: 1,
                                  borderRadius: '6px',
                                  '&:hover': {
                                    bgcolor: tokens.isDark ? 'rgba(56,189,248,0.12)' : 'rgba(37,99,235,0.08)',
                                  },
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{
                                    fontSize: '0.72rem',
                                    color: tokens.textSecondary,
                                    fontWeight: 600,
                                    lineHeight: 1.35,
                                    '&:hover': { color: tokens.accent },
                                  }}
                                >
                                  • {sub.title}
                                </Typography>
                              </ListItemButton>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              </Collapse>
            </Box>
          );
        })}
      </List>
    </Box>
  );
}
