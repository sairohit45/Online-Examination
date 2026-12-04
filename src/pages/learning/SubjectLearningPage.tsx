import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  Download,
  FileText,
  FlaskConical,
  HelpCircle,
  Play,
  Sparkles,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import {
  LearningCodingProblem,
  LearningMaterialItem,
  LearningOfferingMeta,
  LearningSubjectSummary,
  LearningUnitItem,
  LEARNING_API_BASE,
  learningAPI,
} from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useStudentAuth } from '@/context/StudentAuthContext';

export default function SubjectLearningPage() {
  const { subjectSlug } = useParams<{ subjectSlug: string }>();
  const navigate = useNavigate();
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { isAuthenticated } = useStudentAuth();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    subject: any;
    offerings?: LearningOfferingMeta[];
    materials?: LearningMaterialItem[];
    materialCounts?: {
      notesCount: number;
      pptCount: number;
      videoCount: number;
      previousPaperCount: number;
      assignmentsCount: number;
    };
    units: LearningUnitItem[];
    practiceCounts: any;
    codingProblems: LearningCodingProblem[];
    labExperiments: any[];
    relatedSubjects: LearningSubjectSummary[];
  } | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!subjectSlug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    learningAPI
      .getSubjectDetail(subjectSlug)
      .then((res) => {
        if (!active) return;
        if (res?.error) {
          setNotFound(true);
        } else {
          setData(res);
          if (isAuthenticated) {
            learningAPI.recordSubjectView(subjectSlug).catch(() => {});
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [subjectSlug, isAuthenticated]);

  if (loading) {
    return (
      <PublicPageLayout maxWidth="lg">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      </PublicPageLayout>
    );
  }

  if (notFound || !data?.subject) {
    return (
      <PublicPageLayout maxWidth="md">
        <SeoHead title="Subject Not Found" description="Requested syllabus subject was not found." noIndex />
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 1.5 }}>
            Subject Not Found
          </Typography>
          <Button component={Link} to="/learning/subjects" variant="contained" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            Browse All Subjects
          </Button>
        </Paper>
      </PublicPageLayout>
    );
  }

  const { subject, offerings = [], materials = [], materialCounts, units, practiceCounts, codingProblems, labExperiments, relatedSubjects } = data;
  const allTopics = units.flatMap((u) => u.topics || []);
  const firstTopicSlug = allTopics[0]?.slug;
  const readCount = allTopics.filter((t) => t.progress?.isRead).length;
  const masteredCount = allTopics.filter((t) => t.progress?.isMastered).length;
  const progressPct = allTopics.length > 0 ? Math.round((readCount / allTopics.length) * 100) : 0;
  const totalPracticeCount =
    practiceCounts.mcqCount + practiceCounts.shortCount + practiceCounts.longCount + practiceCounts.numericalCount;

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title={`${subject.title} — Units, Notes & Practice`}
        description={subject.introduction || `Complete unit-wise study hub for ${subject.title}.`}
        path={`/learning/subject/${subject.slug}`}
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          { label: subject.browse_category, to: `/learning/subjects?category=${encodeURIComponent(subject.browse_category)}` },
          { label: subject.title },
        ]}
      />

      {/* Subject Hero */}
      <Paper sx={{ ...tokens.cardSx, p: { xs: 3, md: 4 }, mb: 4 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} lg={8}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
              <Chip size="small" label={subject.browse_category} sx={{ fontWeight: 800, color: tokens.accent }} />
              <Chip size="small" label={`${units.length} ${units.length === 1 ? 'Module' : 'Units'}`} variant="outlined" />
              <Chip size="small" label={`${allTopics.length} Topics`} variant="outlined" />
              {offerings.slice(0, 3).map((off, idx) => (
                <Chip
                  key={`${off.departmentCode}-${off.courseCode}-${idx}`}
                  size="small"
                  color={off.isElective ? 'secondary' : 'primary'}
                  variant="outlined"
                  label={`${off.departmentCode} ${off.semesterCode} • ${off.courseCode}${off.isElective ? ` (${off.electiveBucket || 'Elective'})` : ''}`}
                  sx={{ fontWeight: 700 }}
                />
              ))}
            </Stack>

            <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.45rem' }, fontWeight: 900, color: tokens.textPrimary, mb: 1.5 }}>
              {subject.title}
            </Typography>

            <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.75, mb: 2 }}>
              {subject.overview || subject.introduction}
            </Typography>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              <Chip size="small" label={`${materialCounts?.notesCount || 0} Notes / PDFs`} variant="outlined" />
              <Chip size="small" label={`${materialCounts?.pptCount || 0} PPTs`} variant="outlined" />
              <Chip size="small" label={`${practiceCounts.mcqCount || 0} MCQs`} variant="outlined" />
              <Chip size="small" label={`${totalPracticeCount} Practice Qs`} variant="outlined" />
              {Number(materialCounts?.assignmentsCount || 0) > 0 && (
                <Chip size="small" label={`${materialCounts?.assignmentsCount} Assignments`} color="info" variant="outlined" />
              )}
            </Stack>

            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
              {firstTopicSlug && (
                <Button
                  component={Link}
                  to={`/learning/topic/${firstTopicSlug}`}
                  variant="contained"
                  endIcon={<ArrowRight size={16} />}
                  sx={{ borderRadius: '11px', textTransform: 'none', fontWeight: 800 }}
                >
                  Start Learning Unit 1
                </Button>
              )}
              {(practiceCounts.mcqCount > 0 || totalPracticeCount > 0) && (
                <Button
                  component={Link}
                  to={
                    practiceCounts.mcqCount > 0
                      ? `/learning/practice?subject=${encodeURIComponent(subject.slug)}&tab=quiz`
                      : `/learning/practice?subject=${encodeURIComponent(subject.slug)}`
                  }
                  variant="outlined"
                  startIcon={practiceCounts.mcqCount > 0 ? <Play size={15} /> : <HelpCircle size={16} />}
                  sx={{ borderRadius: '11px', textTransform: 'none', fontWeight: 700 }}
                >
                  {practiceCounts.mcqCount > 0
                    ? `Quiz & Practice (${totalPracticeCount || practiceCounts.mcqCount})`
                    : `Practice Questions (${totalPracticeCount})`}
                </Button>
              )}
              {codingProblems.length > 0 && (
                <Button
                  component={Link}
                  to={`/learning/coding?subject=${encodeURIComponent(subject.slug)}`}
                  variant="outlined"
                  startIcon={<Code2 size={16} />}
                  sx={{ borderRadius: '11px', textTransform: 'none', fontWeight: 700 }}
                >
                  Coding Problems ({codingProblems.length})
                </Button>
              )}
              {subject.subject_kind === 'lab' && (
                <Button
                  component={Link}
                  to={`/learning/labs/${subject.slug}`}
                  variant="contained"
                  color="success"
                  startIcon={<FlaskConical size={16} />}
                  sx={{ borderRadius: '11px', textTransform: 'none', fontWeight: 700 }}
                >
                  Open Lab Manual ({labExperiments.length})
                </Button>
              )}
            </Stack>
          </Grid>

          <Grid item xs={12} lg={4}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: '16px', bgcolor: tokens.surfaceSubtle }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.textPrimary, mb: 1.5 }}>
                Your Subject Mastery
              </Typography>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: tokens.textSecondary, fontWeight: 700 }}>
                  {isAuthenticated ? `${readCount} / ${allTopics.length} Topics Read` : 'Sign in to track mastery'}
                </Typography>
                <Typography variant="caption" sx={{ color: tokens.accent, fontWeight: 800 }}>
                  {progressPct}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={progressPct}
                sx={{ height: 8, borderRadius: 99, mb: 2 }}
              />
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip size="small" icon={<Award size={13} />} label={`${masteredCount} Mastered`} color="success" variant="outlined" />
                <Chip size="small" label={`${practiceCounts.interviewCount || 0} Interview Qs`} variant="outlined" />
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={3}>
        {/* Main Unit-Wise Syllabus Tree */}
        <Grid item xs={12} lg={8}>
          <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 2, color: tokens.textPrimary }}>
            Unit-Wise Syllabus &amp; Learning Modules
          </Typography>

          {subject.subject_kind === 'project' || subject.subject_kind === 'seminar' ? (
            <Alert severity="info" sx={{ mb: 2.5, borderRadius: '12px' }}>
              Academic milestone guidance extracted directly from official regulations (this component has no 5-unit theory exam syllabus in the official curriculum documents).
            </Alert>
          ) : null}

          <Stack spacing={1.75}>
            {units.map((unit, uIdx) => (
              <Accordion
                key={unit.id}
                defaultExpanded={uIdx === 0 || units.length <= 5}
                disableGutters
                sx={{
                  ...tokens.cardSx,
                  '&:before': { display: 'none' },
                  overflow: 'hidden',
                }}
              >
                <AccordionSummary expandIcon={<ChevronDown size={18} color={tokens.textMuted} />}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ width: '100%', pr: 1.5 }} spacing={1}>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                        {subject.subject_kind === 'lab' ? unit.title : `Unit ${unit.unit_number}: ${unit.title}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                        {unit.topics.length} Topics {unit.approx_hours ? `• ${unit.approx_hours}` : ''}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      label={`${unit.topics.filter((t) => t.progress?.isRead).length}/${unit.topics.length}`}
                      variant="outlined"
                    />
                  </Stack>
                </AccordionSummary>

                <AccordionDetails sx={{ pt: 0 }}>
                  {unit.summary && (
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2, pb: 1.5, borderBottom: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}` }}>
                      {unit.summary}
                    </Typography>
                  )}

                  <Stack spacing={1.25}>
                    {unit.topics.map((topic) => (
                      <Paper
                        key={topic.id}
                        variant="outlined"
                        sx={{
                          p: 1.85,
                          borderRadius: '12px',
                          transition: 'border-color 0.2s ease, transform 0.15s ease',
                          '&:hover': { borderColor: tokens.accent },
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: { xs: 'flex-start', sm: 'center' },
                            flexDirection: { xs: 'column', sm: 'row' },
                            gap: 1.25,
                          }}
                        >
                          <Box
                            component={Link}
                            to={`/learning/topic/${topic.slug}`}
                            sx={{
                              minWidth: 0,
                              textDecoration: 'none',
                              flex: 1,
                              '&:hover .topic-title-text': { color: tokens.accent },
                            }}
                          >
                            <Stack direction="row" alignItems="center" spacing={1}>
                              {topic.progress?.isMastered || topic.progress?.isRead ? (
                                <CheckCircle2 size={16} color="#22c55e" />
                              ) : topic.has_full_content ? (
                                <Sparkles size={16} color={tokens.accent} />
                              ) : (
                                <FileText size={16} color={tokens.textMuted} />
                              )}
                              <Typography
                                className="topic-title-text"
                                variant="subtitle2"
                                sx={{ fontWeight: 800, color: tokens.textPrimary, transition: 'color 0.15s ease' }}
                              >
                                {topic.title}
                              </Typography>
                            </Stack>
                          </Box>

                          <Stack direction="row" spacing={0.75} flexShrink={0} flexWrap="wrap" useFlexGap>
                            {Boolean(topic.has_full_content) && (
                              <Chip size="small" label="Full Tutorial" color="success" variant="outlined" sx={{ height: 22, fontSize: '0.68rem', fontWeight: 700 }} />
                            )}
                            {Boolean(topic.has_mcq) && (
                              <Chip size="small" label="MCQs" variant="outlined" sx={{ height: 22, fontSize: '0.68rem' }} />
                            )}
                            {Boolean(topic.has_coding_problems) && (
                              <Chip size="small" label="Coding" color="primary" variant="outlined" sx={{ height: 22, fontSize: '0.68rem' }} />
                            )}
                            <Chip size="small" label={topic.difficulty} sx={{ height: 22, fontSize: '0.68rem' }} />
                          </Stack>
                        </Box>

                        {(topic.subtopics || []).length > 0 && (
                          <Stack direction="row" spacing={0.65} flexWrap="wrap" useFlexGap alignItems="center" sx={{ pl: 3, mt: 1 }}>
                            <Typography variant="caption" sx={{ color: tokens.textMuted, fontWeight: 700, mr: 0.25 }}>
                              Subtopics:
                            </Typography>
                            {topic.subtopics.map((sub) => {
                              const subSlug =
                                sub.slug ||
                                sub.title
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '-')
                                  .replace(/(^-|-$)/g, '');
                              return (
                                <Chip
                                  key={sub.id}
                                  size="small"
                                  clickable
                                  label={sub.title}
                                  onClick={() => navigate(`/learning/topic/${topic.slug}#subtopic-${subSlug}`)}
                                  sx={{
                                    height: 24,
                                    fontSize: '0.72rem',
                                    fontWeight: 600,
                                    borderRadius: '8px',
                                    bgcolor: tokens.isDark ? 'rgba(56,189,248,0.08)' : 'rgba(37,99,235,0.06)',
                                    color: tokens.textSecondary,
                                    border: `1px solid ${tokens.isDark ? 'rgba(56,189,248,0.2)' : 'rgba(37,99,235,0.18)'}`,
                                    '&:hover': {
                                      bgcolor: tokens.isDark ? 'rgba(56,189,248,0.18)' : 'rgba(37,99,235,0.14)',
                                      color: tokens.accent,
                                      borderColor: tokens.accent,
                                    },
                                  }}
                                />
                              );
                            })}
                          </Stack>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>
        </Grid>

        {/* Right Info Sidebar: Prerequisites, Outcomes, Materials, Concepts, Coding Links & Related */}
        <Grid item xs={12} lg={4}>
          <Stack spacing={2.5}>
            {(subject.prerequisites || []).length > 0 && (
              <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary }}>
                  Prerequisites
                </Typography>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  {subject.prerequisites.map((pre: string, i: number) => (
                    <Chip key={i} size="small" label={pre} variant="outlined" />
                  ))}
                </Stack>
              </Paper>
            )}

            {materials.length > 0 && (
              <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <FileText size={17} color={tokens.accent} /> Notes, PPTs &amp; Study Materials ({materials.length})
                </Typography>
                <Stack spacing={1}>
                  {materials.slice(0, 8).map((mat) => {
                    const href = mat.externalUrl || `${LEARNING_API_BASE.replace(/\/api\/learning$/, '')}${mat.downloadUrl}`;
                    return (
                      <Paper key={mat.id} variant="outlined" sx={{ p: 1.25, borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="caption" sx={{ color: tokens.accent, fontWeight: 800, display: 'block' }}>
                            {mat.materialType.replace('_', ' ').toUpperCase()} {mat.unitNumber ? `• Unit ${mat.unitNumber}` : ''}
                          </Typography>
                          <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: tokens.textPrimary }}>
                            {mat.title}
                          </Typography>
                        </Box>
                        <Button
                          component="a"
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          size="small"
                          variant="outlined"
                          startIcon={<Download size={13} />}
                          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, flexShrink: 0 }}
                        >
                          {mat.materialType === 'video' ? 'Watch' : 'Get'}
                        </Button>
                      </Paper>
                    );
                  })}
                </Stack>
              </Paper>
            )}

            {(subject.what_you_will_learn || []).length > 0 && (
              <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <BookOpen size={17} color={tokens.accent} /> What You Will Learn
                </Typography>
                <Stack spacing={0.75}>
                  {subject.what_you_will_learn.map((item: string, idx: number) => (
                    <Typography key={idx} variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.55 }}>
                      • {item}
                    </Typography>
                  ))}
                </Stack>
              </Paper>
            )}

            {(subject.important_concepts || []).length > 0 && (
              <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary }}>
                  Important Concepts
                </Typography>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  {subject.important_concepts.map((c: string, i: number) => (
                    <Chip key={i} size="small" label={c} variant="outlined" />
                  ))}
                </Stack>
              </Paper>
            )}

            {codingProblems.length > 0 && (
              <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary }}>
                  Coding Challenges ({codingProblems.length})
                </Typography>
                <Stack spacing={1}>
                  {codingProblems.map((cp) => (
                    <Button
                      key={cp.slug}
                      component={Link}
                      to={`/learning/coding?problem=${encodeURIComponent(cp.slug)}`}
                      variant="outlined"
                      size="small"
                      endIcon={<ArrowRight size={14} />}
                      sx={{ justifyContent: 'space-between', textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
                    >
                      {cp.title}
                    </Button>
                  ))}
                </Stack>
              </Paper>
            )}

            {relatedSubjects.length > 0 && (
              <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary }}>
                  Related Subjects
                </Typography>
                <Stack spacing={1}>
                  {relatedSubjects.map((rs) => (
                    <Box
                      key={rs.slug}
                      component={Link}
                      to={rs.subject_kind === 'lab' ? `/learning/labs/${rs.slug}` : `/learning/subject/${rs.slug}`}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        textDecoration: 'none',
                        color: tokens.textSecondary,
                        fontWeight: 700,
                        fontSize: '0.86rem',
                        '&:hover': { color: tokens.accent },
                      }}
                    >
                      <span>{rs.title}</span>
                      <ArrowRight size={14} />
                    </Box>
                  ))}
                </Stack>
              </Paper>
            )}
          </Stack>
        </Grid>
      </Grid>
    </PublicPageLayout>
  );
}
