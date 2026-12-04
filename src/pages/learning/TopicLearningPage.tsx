import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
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
  Bot,
  CheckCircle2,
  Code2,
  Download,
  FileText,
  Flag,
  HelpCircle,
  Lightbulb,
  Menu,
  Minus,
  Plus,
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
import { LEARNING_API_BASE, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { useLearningProgress } from '@/context/LearningProgressContext';
import { useToast } from '@/hooks/use-toast';

export default function TopicLearningPage() {
  const { topicSlug } = useParams<{ topicSlug: string }>();
  const location = useLocation();
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { isAuthenticated, student } = useStudentAuth();
  const { refreshDbProgress, setLastVisited } = useLearningProgress();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);
  const [activeSubtopicAnchor, setActiveSubtopicAnchor] = useState<string>('');
  const [fontScale, setFontScale] = useState<number>(() => {
    const saved = Number(localStorage.getItem('gnits_topic_font_scale') || 1);
    return saved >= 0.85 && saved <= 1.4 ? saved : 1;
  });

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
    if (loading || !data) return;
    const rawHash = location.hash ? location.hash.replace(/^#/, '') : '';
    if (rawHash) {
      setActiveSubtopicAnchor(rawHash);
      setTimeout(() => {
        document.getElementById(rawHash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      setActiveSubtopicAnchor('');
    }
  }, [loading, data, location.hash]);

  useEffect(() => {
    const onSelectSubtopic = (ev: Event) => {
      const detail = (ev as CustomEvent<{ anchorId?: string }>).detail;
      if (detail?.anchorId) {
        setActiveSubtopicAnchor(detail.anchorId);
        setTimeout(() => {
          document.getElementById(detail.anchorId!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      }
    };
    window.addEventListener('gnits:select-subtopic', onSelectSubtopic);
    return () => window.removeEventListener('gnits:select-subtopic', onSelectSubtopic);
  }, []);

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

  useEffect(() => {
    if (!isAuthenticated || !data?.topic?.id || !data?.topic?.subject_id) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        learningAPI.recordStudySession({
          subjectId: data.topic.subject_id,
          topicId: data.topic.id,
          seconds: 30,
        }).catch(() => {});
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [isAuthenticated, data?.topic?.id, data?.topic?.subject_id]);

  const changeFontScale = (delta: number) => {
    setFontScale((prev) => {
      const next = Math.min(1.4, Math.max(0.85, Number((prev + delta).toFixed(2))));
      localStorage.setItem('gnits_topic_font_scale', String(next));
      return next;
    });
  };

  const handleDownloadNotes = () => {
    if (!data?.topic) return;
    const t = data.topic;
    const c = data.content;
    const lines = [
      `# ${t.title}`,
      `Subject: ${t.subject_title} | Unit ${t.unit_number}: ${t.unit_title}`,
      '',
      c?.introduction ? `## Introduction\n${c.introduction}\n` : '',
      c?.learningObjectives?.length ? `## Learning Objectives\n${c.learningObjectives.map((x: string) => `- ${x}`).join('\n')}\n` : '',
      c?.detailedExplanation ? `## Detailed Explanation\n${c.detailedExplanation}\n` : '',
      c?.stepByStepExplanation ? `## Step-by-Step Procedure\n${c.stepByStepExplanation}\n` : '',
      c?.advantages?.length ? `## Advantages\n${c.advantages.map((x: string) => `- ${x}`).join('\n')}\n` : '',
      c?.disadvantages?.length ? `## Disadvantages\n${c.disadvantages.map((x: string) => `- ${x}`).join('\n')}\n` : '',
      c?.revisionNotes ? `## Quick Revision Notes\n${c.revisionNotes}\n` : '',
      c?.summary ? `## Summary\n${c.summary}\n` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${t.slug}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Notes Downloaded', description: `Saved ${t.slug}-notes.md` });
  };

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
      { id: 'subtopics-guide', label: 'Subtopics & Visual Diagrams', visible: Boolean(data?.subtopicGuides?.length) },
      { id: 'explanation', label: 'Detailed Explanation', visible: Boolean(c?.detailedExplanation) },
      { id: 'step-by-step', label: 'Step-by-Step Guide', visible: Boolean(c?.stepByStepExplanation) },
      { id: 'diagrams', label: 'Visual Diagrams', visible: Boolean(c?.diagramSpecs?.length) },
      { id: 'examples', label: 'Worked & Code Examples', visible: Boolean(data?.examples?.length) },
      { id: 'pros-cons', label: 'Advantages & Disadvantages', visible: Boolean(c?.advantages?.length || c?.disadvantages?.length) },
      { id: 'mistakes-points', label: 'Mistakes & Exam Points', visible: Boolean(c?.commonMistakes?.length || c?.importantPoints?.length || c?.importantExamQuestions?.length || c?.previousExamQuestions?.length) },
      { id: 'materials-section', label: 'Notes & Downloads', visible: Boolean(data?.materials?.length) },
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

  const {
    topic,
    content,
    subtopics = [],
    subtopicGuides = [],
    offerings = [],
    materials = [],
    assignments = [],
    examples = [],
    practiceQuestions = [],
    codingProblems = [],
    labExperiment,
    sidebarTree = [],
    prevTopic,
    nextTopic,
    relatedTopics = [],
  } = data;
  const firstCodeExample = (examples || []).find((ex: any) => ex.code_snippet)?.code_snippet || '';
  const activeDepartment = String(student?.department || offerings?.[0]?.departmentCode || 'CSE').toUpperCase();

  const handleJumpToSubtopic = (anchorId: string) => {
    setActiveSubtopicAnchor(anchorId);
    try {
      window.history.replaceState(null, '', `#${anchorId}`);
    } catch {
      // ignore
    }
    document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAskGlobalAi = () => {
    const codeSnippetContext = firstCodeExample ? `\n\nReference snippet:\n${firstCodeExample.slice(0, 450)}` : '';
    window.dispatchEvent(
      new CustomEvent('gnits:open-assistant', {
        detail: {
          mode: 'general',
          prompt: `Explain "${topic.title}" (${activeDepartment} • ${topic.subject_title}, Unit ${topic.unit_number}) clearly with examples and exam points.${codeSnippetContext}`,
        },
      })
    );
  };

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
      <Box className="no-print" sx={{ display: { xs: 'flex', lg: 'none' }, justifyContent: 'space-between', mb: 2, gap: 1, flexWrap: 'wrap' }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<Menu size={16} />}
          onClick={() => setMobileTreeOpen(true)}
          sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}
        >
          Unit Topics &amp; Subtopics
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
        <Box sx={{ flex: 1, minWidth: 0, fontSize: `${fontScale}rem` }}>
          <Paper sx={{ ...tokens.cardSx, p: { xs: 2.5, md: 4 }, mb: 3 }}>
            {/* Topic Header & Action Toolbar */}
            <Box id="overview" sx={{ mb: 3 }}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                <Chip size="small" label={`Unit ${topic.unit_number}: ${topic.unit_title}`} sx={{ fontWeight: 700, color: tokens.accent }} />
                {offerings.slice(0, 2).map((o: any, idx: number) => (
                  <Chip key={idx} size="small" variant="outlined" label={`${o.departmentCode} ${o.semesterCode} • ${o.courseCode}`} />
                ))}
                {isMastered && <Chip size="small" icon={<CheckCircle2 size={13} />} label="Mastered" color="success" />}
                {isRead && !isMastered && <Chip size="small" label="Completed" color="info" variant="outlined" />}
              </Stack>

              <Typography variant="h1" sx={{ fontSize: { xs: '1.65rem', md: '2.2rem' }, fontWeight: 900, color: tokens.textPrimary, mb: 1.75 }}>
                {topic.title}
              </Typography>

              {subtopicGuides.length > 0 && (
                <Stack direction="row" spacing={0.85} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, mr: 0.5 }}>
                    SUBTOPICS IN THIS LESSON:
                  </Typography>
                  {subtopicGuides.map((guide: any) => {
                    const selected = activeSubtopicAnchor === guide.anchorId;
                    return (
                      <Chip
                        key={guide.anchorId}
                        size="small"
                        clickable
                        label={guide.title}
                        onClick={() => handleJumpToSubtopic(guide.anchorId)}
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          borderRadius: '8px',
                          bgcolor: selected
                            ? tokens.accent
                            : tokens.isDark
                              ? 'rgba(56,189,248,0.1)'
                              : 'rgba(37,99,235,0.08)',
                          color: selected ? (tokens.isDark ? '#0b1220' : '#ffffff') : tokens.textPrimary,
                          border: `1px solid ${selected ? tokens.accent : tokens.isDark ? 'rgba(56,189,248,0.28)' : 'rgba(37,99,235,0.25)'}`,
                        }}
                      />
                    );
                  })}
                </Stack>
              )}

              <Stack className="no-print" direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ pb: 2.5, borderBottom: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <Button
                  size="small"
                  variant={isRead ? 'contained' : 'outlined'}
                  color={isRead ? 'success' : 'primary'}
                  startIcon={<CheckCircle2 size={15} />}
                  onClick={handleToggleRead}
                  sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                >
                  {isRead ? 'Completed' : 'Mark as Completed'}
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
                <Button size="small" variant="outlined" startIcon={<Download size={15} />} onClick={handleDownloadNotes} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Download Notes
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<Bot size={15} />}
                  onClick={handleAskGlobalAi}
                  sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}
                >
                  Ask AI
                </Button>
                <Button size="small" variant="outlined" startIcon={<Printer size={15} />} onClick={() => window.print()} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Print
                </Button>
                <Button size="small" variant="outlined" startIcon={<Share2 size={15} />} onClick={handleShare} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Share
                </Button>
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ ml: 'auto' }}>
                  <Button size="small" variant="outlined" onClick={() => changeFontScale(-0.1)} aria-label="Decrease font size" sx={{ minWidth: 32, px: 0.75, borderRadius: '8px' }}>
                    <Minus size={13} />A
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => changeFontScale(0.1)} aria-label="Increase font size" sx={{ minWidth: 32, px: 0.75, borderRadius: '8px' }}>
                    <Plus size={13} />A
                  </Button>
                </Stack>
                <Button size="small" variant="text" color="warning" startIcon={<Flag size={15} />} onClick={() => setReportOpen(true)} sx={{ borderRadius: '9px', textTransform: 'none', fontWeight: 700 }}>
                  Report
                </Button>
              </Stack>
            </Box>

            {/* Full 25-Section Reviewed Content vs Official Syllabus Outline */}
            {content ? (
              <Stack spacing={4} sx={{ '& p, & .MuiTypography-body1': { fontSize: `${fontScale}rem` } }}>
                {/* Intro & Learning Objectives & Prerequisites */}
                <Box>
                  <Typography variant="body1" sx={{ fontSize: `${1.05 * fontScale}rem`, lineHeight: 1.8, color: tokens.textPrimary, mb: 2.5 }}>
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

                {/* Interactive Clickable Subtopics + Visual Diagrams */}
                {subtopicGuides.length > 0 && (
                  <Box id="subtopics-guide">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 0.75, color: tokens.textPrimary }}>
                      Subtopics Explained with Visual Diagrams ({subtopicGuides.length})
                    </Typography>
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2 }}>
                      Click any subtopic pill above or in the left unit tree to focus its detailed explanation, key rule/syntax, and conceptual visual diagram below.
                    </Typography>
                    <Stack spacing={2.5}>
                      {subtopicGuides.map((guide: any, idx: number) => {
                        const isHighlighted = activeSubtopicAnchor === guide.anchorId;
                        return (
                          <Paper
                            key={guide.anchorId}
                            id={guide.anchorId}
                            variant="outlined"
                            sx={{
                              p: { xs: 2, md: 2.75 },
                              borderRadius: '16px',
                              scrollMarginTop: '92px',
                              bgcolor: tokens.isDark ? 'rgba(15,23,42,0.72)' : '#ffffff',
                              borderColor: isHighlighted
                                ? tokens.accent
                                : tokens.isDark
                                  ? 'rgba(255,255,255,0.1)'
                                  : 'rgba(15,23,42,0.1)',
                              boxShadow: isHighlighted
                                ? tokens.isDark
                                  ? '0 0 0 2px rgba(56,189,248,0.28)'
                                  : '0 0 0 2px rgba(37,99,235,0.22)'
                                : 'none',
                              transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                            }}
                          >
                            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} flexWrap="wrap" sx={{ mb: 1.25 }}>
                              <Stack direction="row" alignItems="center" spacing={1.25}>
                                <Chip
                                  size="small"
                                  label={`Subtopic ${idx + 1}`}
                                  sx={{
                                    fontWeight: 800,
                                    bgcolor: tokens.isDark ? 'rgba(56,189,248,0.16)' : 'rgba(37,99,235,0.1)',
                                    color: tokens.accent,
                                  }}
                                />
                                <Typography variant="h6" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                                  {guide.title}
                                </Typography>
                              </Stack>
                            </Stack>

                            <Typography variant="body1" sx={{ color: tokens.textPrimary, fontWeight: 600, lineHeight: 1.75, mb: 1.25 }}>
                              {guide.summary}
                            </Typography>

                            <Typography variant="body2" sx={{ color: tokens.textSecondary, whiteSpace: 'pre-line', lineHeight: 1.8, mb: 2 }}>
                              {guide.detailedExplanation}
                            </Typography>

                            {guide.syntaxOrFormula && (
                              <Paper
                                variant="outlined"
                                sx={{
                                  px: 1.75,
                                  py: 1.25,
                                  mb: 2,
                                  borderRadius: '10px',
                                  bgcolor: tokens.isDark ? '#0B1220' : '#f1f5f9',
                                  fontFamily: '"JetBrains Mono", monospace',
                                  fontSize: '0.82rem',
                                  color: tokens.isDark ? '#7dd3fc' : '#0f2952',
                                }}
                              >
                                <strong>Key Rule / Syntax:</strong> {guide.syntaxOrFormula}
                              </Paper>
                            )}

                            {Array.isArray(guide.keyPoints) && guide.keyPoints.length > 0 && (
                              <Box sx={{ mb: 2 }}>
                                {guide.keyPoints.map((kp: string, kIdx: number) => (
                                  <Typography key={kIdx} variant="body2" sx={{ color: tokens.textPrimary, lineHeight: 1.65 }}>
                                    • {kp}
                                  </Typography>
                                ))}
                              </Box>
                            )}

                            {guide.diagram && <MermaidOrDiagramBlock diagram={guide.diagram} />}

                            {guide.realWorldUseCase && (
                              <Typography variant="caption" sx={{ display: 'block', mt: 1.25, color: tokens.textMuted, fontWeight: 600 }}>
                                Practical Application: {guide.realWorldUseCase}
                              </Typography>
                            )}
                          </Paper>
                        );
                      })}
                    </Stack>
                  </Box>
                )}

                {/* Detailed Explanation + Definitions + Key Concepts */}
                <Box id="explanation">
                  <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                    Detailed Concept Explanation
                  </Typography>
                  <Typography variant="body1" sx={{ fontSize: `${fontScale}rem`, lineHeight: 1.85, color: tokens.textPrimary, whiteSpace: 'pre-line', mb: 2.5 }}>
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

                {/* Advantages & Disadvantages */}
                {(content.advantages?.length > 0 || content.disadvantages?.length > 0) && (
                  <Box id="pros-cons">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Advantages &amp; Disadvantages
                    </Typography>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      {content.advantages?.length > 0 && (
                        <Paper variant="outlined" sx={{ flex: 1, p: 2, borderRadius: '12px', borderColor: 'rgba(34,197,94,0.35)' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#22c55e', mb: 0.75 }}>
                            Advantages
                          </Typography>
                          {content.advantages.map((adv: string, i: number) => (
                            <Typography key={i} variant="body2" sx={{ color: tokens.textPrimary, lineHeight: 1.6 }}>
                              ✓ {adv}
                            </Typography>
                          ))}
                        </Paper>
                      )}
                      {content.disadvantages?.length > 0 && (
                        <Paper variant="outlined" sx={{ flex: 1, p: 2, borderRadius: '12px', borderColor: 'rgba(239,68,68,0.35)' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#ef4444', mb: 0.75 }}>
                            Disadvantages / Limitations
                          </Typography>
                          {content.disadvantages.map((dis: string, i: number) => (
                            <Typography key={i} variant="body2" sx={{ color: tokens.textPrimary, lineHeight: 1.6 }}>
                              • {dis}
                            </Typography>
                          ))}
                        </Paper>
                      )}
                    </Stack>
                  </Box>
                )}

                {/* Common Mistakes, Important Exam Questions & Previous Exam Questions */}
                {(content.commonMistakes?.length > 0 || content.importantPoints?.length > 0 || content.importantExamQuestions?.length > 0 || content.previousExamQuestions?.length > 0) && (
                  <Box id="mistakes-points">
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Exam Focus, Important &amp; Previous University Questions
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
                      {content.importantExamQuestions?.length > 0 && (
                        <Paper variant="outlined" sx={{ p: 2, borderRadius: '12px' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.textPrimary, mb: 0.75 }}>
                            Important Examination Questions
                          </Typography>
                          {content.importantExamQuestions.map((q: string, i: number) => (
                            <Typography key={i} variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.65 }}>
                              {i + 1}. {q}
                            </Typography>
                          ))}
                        </Paper>
                      )}
                      {content.previousExamQuestions?.length > 0 && (
                        <Paper variant="outlined" sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent, mb: 0.75 }}>
                            Previous University Examination Questions
                          </Typography>
                          {content.previousExamQuestions.map((q: string, i: number) => (
                            <Typography key={i} variant="body2" sx={{ color: tokens.textPrimary, lineHeight: 1.65 }}>
                              • {q}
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

            {/* Attached Study Materials & Assignments */}
            {(materials.length > 0 || assignments.length > 0) && (
              <Box id="materials-section" sx={{ mt: 4, pt: 3, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                {materials.length > 0 && (
                  <Box sx={{ mb: assignments.length > 0 ? 3 : 0 }}>
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Downloadable Notes, PPTs &amp; Video Resources
                    </Typography>
                    <Stack spacing={1}>
                      {materials.map((mat: any) => {
                        const href = mat.externalUrl || `${LEARNING_API_BASE.replace(/\/api\/learning$/, '')}${mat.downloadUrl}`;
                        return (
                          <Paper key={mat.id} variant="outlined" sx={{ p: 1.5, borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                            <Stack direction="row" spacing={1.25} alignItems="center">
                              <FileText size={16} color={tokens.accent} />
                              <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.textPrimary }}>{mat.title}</Typography>
                                <Typography variant="caption" sx={{ color: tokens.textMuted }}>
                                  {mat.materialType.replace('_', ' ').toUpperCase()} {mat.examYear ? `• ${mat.examYear}` : ''}
                                </Typography>
                              </Box>
                            </Stack>
                            <Button component="a" href={href} target="_blank" rel="noreferrer" size="small" variant="outlined" startIcon={<Download size={14} />} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}>
                              {mat.materialType === 'video' ? 'Watch' : 'Download'}
                            </Button>
                          </Paper>
                        );
                      })}
                    </Stack>
                  </Box>
                )}

                {assignments.length > 0 && (
                  <Box>
                    <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary }}>
                      Topic Practice Exercises &amp; Assignments
                    </Typography>
                    <Stack spacing={1.25}>
                      {assignments.map((a: any) => (
                        <Paper key={a.id} variant="outlined" sx={{ p: 1.75, borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{a.title}</Typography>
                            <Typography variant="caption" sx={{ color: tokens.textSecondary }}>{a.difficulty} • {a.maxMarks} Marks</Typography>
                          </Box>
                          <Button component={Link} to={`/learning/practice?subject=${encodeURIComponent(topic.subject_slug)}&tab=assignments`} size="small" variant="outlined" sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}>
                            Open Assignment
                          </Button>
                        </Paper>
                      ))}
                    </Stack>
                  </Box>
                )}
              </Box>
            )}

            {/* Inline MCQs, Written Practice & Interview Q&As */}
            {practiceQuestions.length > 0 && (
              <Box id="practice-inline" sx={{ mt: 4, pt: 3, borderTop: `1px solid ${tokens.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}` }}>
                <TopicPracticeInline questions={practiceQuestions} />
                {practiceQuestions.some((q: any) => !q.isSynthesized) && (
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
                )}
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

        {/* RIGHT COLUMN: Sticky Table of Contents */}
        <Box
          className="no-print"
          sx={{
            display: { xs: 'none', md: 'block' },
            width: 300,
            flexShrink: 0,
            position: 'sticky',
            top: 82,
            maxHeight: 'calc(100vh - 96px)',
            overflowY: 'auto',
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
