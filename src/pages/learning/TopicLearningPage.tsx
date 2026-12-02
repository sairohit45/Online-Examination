import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Code2,
  Flag,
  HelpCircle,
  Lightbulb,
  Menu,
  Printer,
  Share2,
} from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import TopicSidebarTree from '@/components/learning/TopicSidebarTree';
import TopicRightToc from '@/components/learning/TopicRightToc';
import MermaidOrDiagramBlock from '@/components/learning/MermaidOrDiagramBlock';
import CodeExampleRunner from '@/components/learning/CodeExampleRunner';
import TopicPracticeInline from '@/components/learning/TopicPracticeInline';
import { learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { useToast } from '@/hooks/use-toast';

export default function TopicLearningPage() {
  const { topicSlug } = useParams<{ topicSlug: string }>();
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { isAuthenticated } = useStudentAuth();
  const { refreshDbProgress, setLastVisited } = useLearningProgress();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);

  // Student local optimistic mirrors updated on DB confirm
  const [isRead, setIsRead] = useState(false);
  const [isMastered, setIsMastered] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const autoMarkedScrollRef = useRef(false);

  // Report Content Issue Dialog
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState('technical_error');
  const [reportDesc, setReportDesc] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    if (!topicSlug) return;
    let active = true;
    autoMarkedScrollRef.current = false;
    setLoading(true);
    setNotFound(false);

    learningAPI
      .getTopicDetail(topicSlug)
      .then((res) => {
        if (!active) return;
        if (res?.error) {
          setNotFound(true);
        } else {
          setData(res);
          setIsRead(Boolean(res.studentState?.isRead));
          setIsMastered(Boolean(res.studentState?.isMastered));
          setIsBookmarked(Boolean(res.studentState?.isBookmarked));
          setLastVisited(`/learning/topic/${res.topic.slug}`, `${res.topic.title} — ${res.topic.subject_title}`);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [topicSlug, isAuthenticated, setLastVisited]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      const pct = total <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)));
      setScrollPct(pct);

      if (
        pct >= 65 &&
        !autoMarkedScrollRef.current &&
        isAuthenticated &&
        data?.topic?.id &&
        !isRead
      ) {
        autoMarkedScrollRef.current = true;
        learningAPI.markTopicRead({ topicId: data.topic.id, scrollPct: pct }).then((r) => {
          if (r?.state?.is_read) {
            setIsRead(true);
            refreshDbProgress();
          }
        });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isAuthenticated, data?.topic?.id, isRead, refreshDbProgress]);

  const handleToggleRead = async () => {
    if (!isAuthenticated) {
      toast({ title: 'Sign in required', description: 'Please log in as a student to save reading progress.' });
      return;
    }
    const nextVal = !isRead;
    const res = await learningAPI.markTopicRead({ topicId: data.topic.id, scrollPct: Math.max(scrollPct, 65), manualMark: nextVal });
    if (!res?.error) {
      setIsRead(Boolean(res.state?.is_read));
      setIsMastered(Boolean(res.state?.is_mastered));
      refreshDbProgress();
    }
  };

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      toast({ title: 'Sign in required', description: 'Sign in as a student to bookmark topics.' });
      return;
    }
    const res = await learningAPI.toggleBookmark(data.topic.id);
    if (!res?.error) {
      setIsBookmarked(Boolean(res.bookmarked));
      toast({ title: res.bookmarked ? 'Topic Bookmarked' : 'Bookmark Removed' });
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: 'Link Copied', description: 'Shareable topic URL copied to clipboard.' });
  };

  const handleSubmitReport = async () => {
    if (!data?.topic?.id || reportDesc.trim().length < 5) return;
    setSubmittingReport(true);
    try {
      const res = await learningAPI.submitIssueReport({
        topicId: data.topic.id,
        reportType,
        description: reportDesc.trim(),
      });
      if (!res?.error) {
        toast({ title: 'Thank you!', description: 'Your report has been logged for review.' });
        setReportOpen(false);
        setReportDesc('');
      } else {
        toast({ title: 'Failed', description: res.message, variant: 'destructive' });
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  const tocSections = useMemo(() => {
    const c = data?.content;
    return [
      { id: 'overview', label: 'Introduction & Objectives', visible: true },
      { id: 'explanation', label: 'Detailed Explanation', visible: Boolean(c?.detailedExplanation) },
      { id: 'step-by-step', label: 'Step-by-Step Guide', visible: Boolean(c?.stepByStepExplanation) },
      { id: 'diagrams', label: 'Visual Diagrams', visible: Boolean(c?.diagramSpecs?.length) },
      { id: 'examples', label: 'Worked & Code Examples', visible: Boolean(data?.examples?.length) },
      { id: 'mistakes-points', label: 'Mistakes & Exam Points', visible: Boolean(c?.commonMistakes?.length || c?.importantPoints?.length) },
      { id: 'practice-inline', label: 'MCQs & Practice', visible: Boolean(data?.practiceQuestions?.length) },
      { id: 'coding-section', label: 'Coding Challenges', visible: Boolean(data?.codingProblems?.length) },
      { id: 'revision-summary', label: 'Revision Notes & Summary', visible: Boolean(c?.revisionNotes || c?.summary) },
    ];
  }, [data]);

  if (loading) {
    return (
      <PublicPageLayout maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      </PublicPageLayout>
    );
  }

  if (notFound || !data?.topic) {
    return (
      <PublicPageLayout maxWidth="md">
        <SeoHead title="Topic Not Found" description="Requested syllabus topic was not found." noIndex />
        <Paper sx={{ ...tokens.cardSx, p: 5, textAlign: 'center' }}>
          <Typography variant="h4" sx={{ fontWeight: 900, mb: 1.5 }}>
            Topic Not Found
          </Typography>
          <Button component={Link} to="/learning" variant="contained" sx={{ borderRadius: '10px', textTransform: 'none' }}>
            Return to Learning Hub
          </Button>
        </Paper>
      </PublicPageLayout>
    );
  }

  const { topic, content, subtopics, examples, practiceQuestions, codingProblems, labExperiment, sidebarTree, prevTopic, nextTopic, relatedTopics } =
    data;

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title={`${topic.title} — ${topic.subject_title}`}
        description={content?.introduction || topic.unit_summary || `Study notes and practice for ${topic.title}.`}
        path={`/learning/topic/${topic.slug}`}
        ogType="article"
      />

      <Box className="no-print">
        <PublicBreadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Learning Hub', to: '/learning' },
            { label: topic.subject_title, to: `/learning/subject/${topic.subject_slug}` },
            { label: `Unit ${topic.unit_number}`, to: `/learning/subject/${topic.subject_slug}` },
            { label: topic.title },
          ]}
        />
      </Box>

      {/* Mobile Sidebar Trigger */}
      <Box className="no-print" sx={{ display: { xs: 'flex', lg: 'none' }, justifyContent: 'space-between', mb: 2, gap: 1 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<Menu size={16} />}
          onClick={() => setMobileTreeOpen(true)}
          sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
        >
          Unit Topics
        </Button>
        <Chip size="small" label={isMastered ? 'Mastered' : isRead ? 'Read' : topic.difficulty} color={isMastered ? 'success' : 'default'} />
      </Box>

      <Drawer anchor="left" open={mobileTreeOpen} onClose={() => setMobileTreeOpen(false)} PaperProps={{ sx: { width: 310, p: 1.5 } }}>
        <TopicSidebarTree
          subjectSlug={topic.subject_slug}
          subjectTitle={topic.subject_title}
          currentTopicSlug={topic.slug}
          currentSubtopics={subtopics}
          units={sidebarTree}
          onNavigate={() => setMobileTreeOpen(false)}
        />
      </Drawer>

      {/* Desktop Three-Column Layout */}
      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        {/* LEFT COLUMN */}
        <Box
          className="no-print"
          sx={{
            display: { xs: 'none', lg: 'block' },
            width: 280,
            flexShrink: 0,
            position: 'sticky',
            top: 82,
            maxHeight: 'calc(100vh - 96px)',
            overflowY: 'auto',
          }}
        >
          <TopicSidebarTree
            subjectSlug={topic.subject_slug}
            subjectTitle={topic.subject_title}
            currentTopicSlug={topic.slug}
            currentSubtopics={subtopics}
            units={sidebarTree}
          />
        </Box>

        {/* CENTER CANVAS */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 2.5, md: 4 }, mb: 3 }}>
            {/* Topic Header & Action Toolbar */}
            <Box id="overview" sx={{ mb: 3 }}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                <Chip size="small" label={`Unit ${topic.unit_number}: ${topic.unit_title}`} sx={{ fontWeight: 700, color: tokens.accent }} />
                {isMastered && <Chip size="small" icon={<CheckCircle2 size={13} />} label="Mastered" color="success" />}
                {isRead && !isMastered && <Chip size="small" label="Read Complete" color="info" variant="outlined" />}
              </Stack>

              <Typography variant="h1" sx={{ fontSize: { xs: '1.65rem', md: '2.2rem' }, fontWeight: 900, color: tokens.textPrimary, mb: 2 }}>
                {topic.title}
              </Typography>

              <Stack className="no-print" direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ pb: 2.5, borderBottom: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <Button
                  size="small"
                  variant={isRead ? 'contained' : 'outlined'}
                  color={isRead ? 'success' : 'primary'}
                  startIcon={<CheckCircle2 size={15} />}
                  onClick={handleToggleRead}
                  sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                >
                  {isRead ? 'Completed' : 'Mark as Read'}
                </Button>
                <Button
                  size="small"
                  variant={isBookmarked ? 'contained' : 'outlined'}
                  startIcon={isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                  onClick={handleToggleBookmark}
                  sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                >
                  {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                </Button>
                <Button size="small" variant="outlined" startIcon={<Printer size={15} />} onClick={() => window.print()} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Print Notes
                </Button>
                <Button size="small" variant="outlined" startIcon={<Share2 size={15} />} onClick={handleShare} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Share
                </Button>
                <Button size="small" variant="text" color="warning" startIcon={<Flag size={15} />} onClick={() => setReportOpen(true)} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Report Issue
                </Button>
              </Stack>
            </Box>

            {/* Full 25-Section Reviewed Content vs Official Syllabus Outline */}
            {content ? (
              <Stack spacing={4}>
                {/* Intro & Learning Objectives & Prerequisites */}
                <Box>
                  <Typography variant="body1" sx={{ fontSize: '1.05rem', lineHeight: 1.8, color: tokens.textPrimary, mb: 2.5 }}>
                    {content.introduction}
                  </Typography>

                  {content.learningObjectives?.length > 0 && (
                    <Paper variant="outlined" sx={{ p: 2.25, borderRadius: '14px', bgcolor: tokens.surfaceSubtle, mb: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent, mb: 1 }}>
                        LEARNING OBJECTIVES
                      </Typography>
                      <Stack spacing={0.5}>
                        {content.learningObjectives.map((obj: string, i: number) => (
                          <Typography key={i} variant="body2" sx={{ color: tokens.textPrimary }}>
                            ✓ {obj}
                          </Typography>
                        ))}
                      </Stack>
                    </Paper>
                  )}

                  {content.prerequisites?.length > 0 && (
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>
                        PREREQUISITES:
                      </Typography>
                      {content.prerequisites.map((pre: string, i: number) => (
                        <Chip key={i} size="small" label={pre} variant="outlined" />
                      ))}
                    </Stack>
                  )}
                </Box>

                {/* Detailed Explanation + Definitions + Key Concepts */}
                <Box id="explanation">
                  <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                    Detailed Concept Explanation
                  </Typography>
                  <Typography variant="body1" sx={{ lineHeight: 1.85, color: tokens.textPrimary, whiteSpace: 'pre-line', mb: 2.5 }}>
                    {content.detailedExplanation}
                  </Typography>

                  {content.importantDefinitions?.length > 0 && (
                    <Box sx={{ mb: 2.5 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1, color: tokens.textPrimary }}>
                        Key Definitions
                      </Typography>
                      <Stack spacing={1}>
                        {content.importantDefinitions.map((def: any, idx: number) => (
                          <Paper key={idx} variant="outlined" sx={{ p: 1.5, borderRadius: '10px' }}>
                            <Typography variant="body2" sx={{ color: tokens.textPrimary }}>
                              <strong>{def.term}:</strong> {def.definition}
                            </Typography>
                          </Paper>
                        ))}
                      </Stack>
                    </Box>
                  )}

                  {content.keyConcepts?.length > 0 && (
                    <Alert icon={<Lightbulb size={18} />} severity="info" sx={{ borderRadius: '12px' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
                        Core Key Concepts
                      </Typography>
                      {content.keyConcepts.map((kc: string, i: number) => (
                        <Typography key={i} variant="body2" sx={{ lineHeight: 1.6 }}>
                          • {kc}
                        </Typography>
                      ))}
                    </Alert>
                  )}
                </Box>

                {/* Step by Step + Visual Diagrams + Real-World Apps */}
                {content.stepByStepExplanation && (
                  <Box id="step-by-step">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.25, color: tokens.textPrimary }}>
                      Step-by-Step Procedure &amp; Applications
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 2.25, borderRadius: '12px', whiteSpace: 'pre-line', lineHeight: 1.75, mb: 2 }}>
                      {content.stepByStepExplanation}
                    </Paper>
                    {content.realWorldApplications?.length > 0 && (
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        {content.realWorldApplications.map((app: string, idx: number) => (
                          <Chip key={idx} label={`Real-World: ${app}`} size="small" color="primary" variant="outlined" />
                        ))}
                      </Stack>
                    )}
                  </Box>
                )}

                {content.diagramSpecs?.length > 0 && (
                  <Box id="diagrams">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Visual Diagrams &amp; Memory/Architecture Illustrations
                    </Typography>
                    <Stack spacing={2}>
                      {content.diagramSpecs.map((diag: any, idx: number) => (
                        <MermaidOrDiagramBlock key={idx} diagram={diag} />
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Worked / Code / Numerical Examples */}
                {examples.length > 0 && (
                  <Box id="examples">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Worked Examples &amp; Code Walkthroughs
                    </Typography>
                    <Stack spacing={2}>
                      {examples.map((ex: any, i: number) => (
                        <CodeExampleRunner key={ex.id || i} example={ex} />
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Common Mistakes & Important Exam Points */}
                {(content.commonMistakes?.length > 0 || content.importantPoints?.length > 0) && (
                  <Box id="mistakes-points">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Common Pitfalls &amp; Exam Focus Points
                    </Typography>
                    <Stack spacing={1.5}>
                      {content.commonMistakes?.length > 0 && (
                        <Alert icon={<AlertTriangle size={18} />} severity="warning" sx={{ borderRadius: '12px' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
                            Common Mistakes to Avoid
                          </Typography>
                          {content.commonMistakes.map((m: string, i: number) => (
                            <Typography key={i} variant="body2">• {m}</Typography>
                          ))}
                        </Alert>
                      )}
                      {content.importantPoints?.length > 0 && (
                        <Paper variant="outlined" sx={{ p: 2, borderRadius: '12px' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent, mb: 0.75 }}>
                            Key Takeaways
                          </Typography>
                          {content.importantPoints.map((pt: string, i: number) => (
                            <Typography key={i} variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65 }}>
                              • {pt}
                            </Typography>
                          ))}
                        </Paper>
                      )}
                    </Stack>
                  </Box>
                )}
              </Stack>
            ) : (
              /* Honest Syllabus Topic View for Topics Not Yet Enriched with Full Content Batch */
              <Stack spacing={2.5}>
                <Alert severity="info" sx={{ borderRadius: '12px' }}>
                  <strong>Verified Official Syllabus Topic</strong> — Detailed long-form notes for this topic are queued in our Faculty &amp; Editorial review pipeline. Official unit syllabus scope and subtopics are presented below.
                </Alert>

                <Paper variant="outlined" sx={{ p: 2.5, borderRadius: '14px', bgcolor: tokens.surfaceSubtle }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent, mb: 1 }}>
                    UNIT CONTEXT &amp; SYLLABUS COVERAGE
                  </Typography>
                  <Typography variant="body1" sx={{ color: tokens.textPrimary, lineHeight: 1.75 }}>
                    {topic.unit_summary}
                  </Typography>
                </Paper>

                {subtopics.length > 0 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.25, color: tokens.textPrimary }}>
                      Official Syllabus Subtopics Covered
                    </Typography>
                    <Stack spacing={1}>
                      {subtopics.map((sub: any) => (
                        <Paper key={sub.id} variant="outlined" sx={{ p: 1.5, borderRadius: '10px', display: 'flex', alignItems: 'center', gap: 1 }}>
                          <BookOpen size={15} color={tokens.accent} />
                          <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.textPrimary }}>
                            {sub.title}
                          </Typography>
                        </Paper>
                      ))}
                    </Stack>
                  </Box>
                )}

                {labExperiment && (
                  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: '14px' }}>
                    <Chip size="small" color="success" label={`${labExperiment.experiment_number} • Official Lab Module`} sx={{ mb: 1, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>{labExperiment.title}</Typography>
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 1.5 }}>{labExperiment.objective}</Typography>
                    <Button component={Link} to={`/learning/labs/${topic.subject_slug}`} variant="contained" size="small" sx={{ textTransform: 'none', borderRadius: '9px' }}>
                      Open Full Laboratory Workbench
                    </Button>
                  </Paper>
                )}
              </Stack>
            )}

            {/* Inline MCQs, Written Practice & Interview Q&As */}
            {practiceQuestions.length > 0 && (
              <Box id="practice-inline" sx={{ mt: 4, pt: 3, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <TopicPracticeInline questions={practiceQuestions} />
                <Box className="no-print" sx={{ mt: 2 }}>
                  <Button
                    component={Link}
                    to={`/learning/topic/${topic.slug}/practice`}
                    variant="contained"
                    startIcon={<HelpCircle size={16} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 800 }}
                  >
                    Launch Full Topic Practice &amp; Assessment Mode
                  </Button>
                </Box>
              </Box>
            )}

            {/* Linked Coding Challenges */}
            {codingProblems.length > 0 && (
              <Box id="coding-section" sx={{ mt: 4, pt: 3, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                  Hands-On Coding Practice
                </Typography>
                <Stack spacing={1.5}>
                  {codingProblems.map((cp: any) => (
                    <Paper key={cp.slug} variant="outlined" sx={{ p: 2, borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>{cp.title}</Typography>
                        <Typography variant="caption" sx={{ color: tokens.textSecondary }}>
                          {cp.difficulty} • Engine: {cp.execution_engine === 'ml_sandbox' ? 'Python ML Sandbox' : 'Judge0 Multi-Language'}
                        </Typography>
                      </Box>
                      <Button
                        component={Link}
                        to={`/learning/coding?problem=${encodeURIComponent(cp.slug)}`}
                        variant="contained"
                        size="small"
                        startIcon={<Code2 size={15} />}
                        sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                      >
                        Solve Problem
                      </Button>
                    </Paper>
                  ))}
                </Stack>
              </Box>
            )}

            {/* Revision Notes & Summary */}
            {(content?.revisionNotes || content?.summary) && (
              <Box id="revision-summary" sx={{ mt: 4, pt: 3, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.25, color: tokens.textPrimary }}>
                  Quick Revision Cheat Sheet &amp; Summary
                </Typography>
                {content.revisionNotes && (
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle, mb: 1.5 }}>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', color: tokens.textPrimary }}>
                      {content.revisionNotes}
                    </Typography>
                  </Paper>
                )}
                {content.summary && (
                  <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.75 }}>
                    {content.summary}
                  </Typography>
                )}
              </Box>
            )}

            <Divider sx={{ my: 4 }} />

            {/* Previous & Next Topic Navigation */}
            <Stack className="no-print" direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5}>
              {prevTopic ? (
                <Button
                  component={Link}
                  to={`/learning/topic/${prevTopic.slug}`}
                  variant="outlined"
                  startIcon={<ArrowLeft size={16} />}
                  sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700, justifyContent: 'flex-start' }}
                >
                  Previous: {prevTopic.title}
                </Button>
              ) : (
                <Box />
              )}
              {nextTopic && (
                <Button
                  component={Link}
                  to={`/learning/topic/${nextTopic.slug}`}
                  variant="contained"
                  endIcon={<ArrowRight size={16} />}
                  sx={{ borderRadius: '12px', textTransform: 'none', fontWeight: 700, justifyContent: 'flex-end' }}
                >
                  Next: {nextTopic.title}
                </Button>
              )}
            </Stack>
          </Paper>
        </Box>

        {/* RIGHT COLUMN */}
        <Box
          className="no-print"
          sx={{
            display: { xs: 'none', md: 'block' },
            width: 260,
            flexShrink: 0,
            position: 'sticky',
            top: 82,
          }}
        >
          <TopicRightToc
            topicSlug={topic.slug}
            difficulty={topic.difficulty}
            estimatedReadMins={topic.estimated_read_mins || 12}
            scrollPct={scrollPct}
            sections={tocSections}
            hasPractice={practiceQuestions.length > 0}
            hasCoding={codingProblems.length > 0}
            relatedTopics={relatedTopics || []}
          />
        </Box>
      </Box>

      {/* Report Content Issue Modal */}
      <Dialog open={reportOpen} onClose={() => setReportOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Report Content or Technical Issue</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            select
            fullWidth
            label="Issue Category"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            sx={{ mt: 1, mb: 2 }}
          >
            <MenuItem value="technical_error">Technical / Concept Clarification</MenuItem>
            <MenuItem value="wrong_answer">Wrong MCQ / Numerical Answer</MenuItem>
            <MenuItem value="broken_code">Broken Code Snippet</MenuItem>
            <MenuItem value="typo">Typo / Formatting</MenuItem>
            <MenuItem value="missing_topic">Missing Syllabus Subtopic</MenuItem>
          </TextField>
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Describe the issue clearly"
            value={reportDesc}
            onChange={(e) => setReportDesc(e.target.value)}
            placeholder="Explain what needs correction or improvement..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setReportOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={submittingReport || reportDesc.trim().length < 5}
            onClick={handleSubmitReport}
          >
            Submit Report
          </Button>
        </DialogActions>
      </Dialog>
    </PublicPageLayout>
  );
}
