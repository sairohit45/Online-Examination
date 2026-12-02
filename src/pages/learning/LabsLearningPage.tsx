import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { ArrowRight, CheckCircle2, ChevronDown, Code2, FlaskConical, Play, Sparkles, Terminal } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import PublicBreadcrumbs from '@/components/PublicBreadcrumbs';
import SeoHead from '@/components/SeoHead';
import { LearningLabExperiment, learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

export default function LabsLearningPage() {
  const { subjectSlug } = useParams<{ subjectSlug?: string }>();
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);

  const [loading, setLoading] = useState(true);
  const [labsList, setLabsList] = useState<any[]>([]);
  const [labDetail, setLabDetail] = useState<{
    subject: any;
    officialExperiments: LearningLabExperiment[];
    additionalPractice: LearningLabExperiment[];
  } | null>(null);
  const [runOutputs, setRunOutputs] = useState<Record<number, { text: string; isErr?: boolean }>>({});
  const [runningId, setRunningId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (subjectSlug) {
      learningAPI
        .getLabDetail(subjectSlug)
        .then((res) => {
          if (active && !res?.error) setLabDetail(res);
        })
        .finally(() => active && setLoading(false));
    } else {
      learningAPI
        .getLabsDirectory()
        .then((res) => {
          if (active && !res?.error) setLabsList(res.labs || []);
        })
        .finally(() => active && setLoading(false));
    }
    return () => {
      active = false;
    };
  }, [subjectSlug]);

  const handleRunLabCode = async (exp: LearningLabExperiment) => {
    if (!exp.implementation_code || !exp.code_language) return;
    setRunningId(exp.id);
    try {
      const res = await learningAPI.runCustomCode({
        code: exp.implementation_code,
        language: exp.code_language,
        stdin: '',
        engine: exp.code_language === 'python' ? 'judge0' : 'judge0',
      });
      setRunOutputs((prev) => ({
        ...prev,
        [exp.id]: {
          text: res?.message || res?.compileError || res?.stderr || res?.stdout || '(Completed with no output)',
          isErr: Boolean(res?.error || res?.compileError || res?.stderr),
        },
      }));
    } finally {
      setRunningId(null);
    }
  };

  const renderExperimentCard = (exp: LearningLabExperiment, defaultExpanded: boolean) => {
    const canExec = Boolean(exp.implementation_code && ['c', 'cpp', 'java', 'python', 'js'].includes(String(exp.code_language || '').toLowerCase()));
    return (
      <Accordion key={exp.id} defaultExpanded={defaultExpanded} disableGutters sx={{ ...tokens.cardSx, '&:before': { display: 'none' } }}>
        <AccordionSummary expandIcon={<ChevronDown size={18} color={tokens.textMuted} />}>
          <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
            <Chip
              size="small"
              label={exp.experiment_number}
              color={exp.isOfficialSyllabus ? 'success' : 'secondary'}
              sx={{ fontWeight: 800 }}
            />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
              {exp.title}
            </Typography>
            {!exp.isOfficialSyllabus && (
              <Chip size="small" label="Additional Practice" variant="outlined" color="secondary" />
            )}
          </Stack>
        </AccordionSummary>
        <AccordionDetails>
          <Stack spacing={2}>
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.accent }}>OBJECTIVE</Typography>
              <Typography variant="body1" sx={{ color: tokens.textPrimary }}>{exp.objective}</Typography>
            </Box>

            {exp.theory && (
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>THEORY &amp; BACKGROUND</Typography>
                <Typography variant="body2" sx={{ color: tokens.textSecondary, lineHeight: 1.7 }}>{exp.theory}</Typography>
              </Box>
            )}

            {exp.requiredTools?.length > 0 && (
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted }}>TOOLS / APPARATUS:</Typography>
                {exp.requiredTools.map((tool, i) => (
                  <Chip key={i} size="small" label={tool} variant="outlined" />
                ))}
              </Stack>
            )}

            {exp.procedureSteps?.length > 0 && (
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'block', mb: 0.75 }}>PROCEDURE</Typography>
                <Stack spacing={0.5}>
                  {exp.procedureSteps.map((step, i) => (
                    <Typography key={i} variant="body2" sx={{ color: tokens.textPrimary }}>
                      {i + 1}. {step}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            )}

            {exp.implementation_code && (
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Code2 size={14} /> REFERENCE IMPLEMENTATION ({String(exp.code_language || '').toUpperCase()})
                  </Typography>
                  {canExec && (
                    <Button
                      size="small"
                      variant="contained"
                      disabled={runningId === exp.id}
                      startIcon={runningId === exp.id ? <CircularProgress size={13} color="inherit" /> : <Play size={13} />}
                      onClick={() => handleRunLabCode(exp)}
                      sx={{ textTransform: 'none', borderRadius: '8px', fontWeight: 700 }}
                    >
                      Run in Sandbox
                    </Button>
                  )}
                </Stack>
                <Box component="pre" sx={{ m: 0, p: 2, borderRadius: '10px', bgcolor: '#0B1220', color: '#e2e8f0', overflowX: 'auto', fontSize: '0.82rem' }}>
                  <code>{exp.implementation_code}</code>
                </Box>
              </Box>
            )}

            {runOutputs[exp.id] && (
              <Alert severity={runOutputs[exp.id].isErr ? 'warning' : 'success'} sx={{ borderRadius: '10px' }}>
                <Box component="pre" sx={{ m: 0, fontFamily: 'monospace', fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
                  {runOutputs[exp.id].text}
                </Box>
              </Alert>
            )}

            {exp.expected_output && (
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Terminal size={13} /> EXPECTED OUTPUT
                </Typography>
                <Box component="pre" sx={{ m: 0, mt: 0.5, p: 1.5, borderRadius: '8px', bgcolor: tokens.surfaceSubtle, fontFamily: 'monospace', fontSize: '0.82rem' }}>
                  {exp.expected_output}
                </Box>
              </Box>
            )}

            {exp.vivaQuestions?.length > 0 && (
              <Paper variant="outlined" sx={{ p: 2, borderRadius: '12px', bgcolor: tokens.surfaceSubtle }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.accent, mb: 1 }}>
                  Viva Questions &amp; Answers
                </Typography>
                <Stack spacing={1}>
                  {exp.vivaQuestions.map((vq, idx) => (
                    <Box key={idx}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.textPrimary }}>Q: {vq.question}</Typography>
                      <Typography variant="body2" sx={{ color: tokens.textSecondary }}>A: {vq.answer}</Typography>
                    </Box>
                  ))}
                </Stack>
              </Paper>
            )}
          </Stack>
        </AccordionDetails>
      </Accordion>
    );
  };

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead
        title={labDetail ? `${labDetail.subject.title} — Lab Manual` : 'Laboratory Learning Studio'}
        description="Official engineering laboratory experiment procedures, code implementations, expected outputs, and viva preparation."
        path={subjectSlug ? `/learning/labs/${subjectSlug}` : '/learning/labs'}
      />

      <PublicBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Learning Hub', to: '/learning' },
          { label: 'Laboratories', to: subjectSlug ? '/learning/labs' : undefined },
          ...(labDetail ? [{ label: labDetail.subject.title }] : []),
        ]}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : subjectSlug && labDetail ? (
        <>
          <Paper sx={{ ...tokens.cardSx, p: 3.5, mb: 4 }}>
            <Chip icon={<FlaskConical size={14} />} label="Official Laboratory Manual" color="success" size="small" sx={{ mb: 1.5, fontWeight: 800 }} />
            <Typography variant="h1" sx={{ fontSize: { xs: '1.7rem', md: '2.35rem' }, fontWeight: 900, color: tokens.textPrimary, mb: 1 }}>
              {labDetail.subject.title}
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.textSecondary, lineHeight: 1.75 }}>
              {labDetail.subject.overview || labDetail.subject.introduction}
            </Typography>
          </Paper>

          <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 2, color: tokens.textPrimary, display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircle2 size={20} color="#22c55e" /> Official Syllabus Experiments ({labDetail.officialExperiments.length})
          </Typography>
          <Stack spacing={1.5} sx={{ mb: 5 }}>
            {labDetail.officialExperiments.map((exp, idx) => renderExperimentCard(exp, idx === 0))}
          </Stack>

          {labDetail.additionalPractice.length > 0 && (
            <>
              <Typography variant="h2" sx={{ fontSize: '1.35rem', fontWeight: 900, mb: 1.5, color: tokens.textPrimary, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Sparkles size={20} color={tokens.accent} /> Additional Practice Challenges ({labDetail.additionalPractice.length})
              </Typography>
              <Alert severity="info" sx={{ mb: 2, borderRadius: '12px' }}>
                These optional exercises extend the official lab list cleanly without modifying official experiment numbering.
              </Alert>
              <Stack spacing={1.5}>
                {labDetail.additionalPractice.map((exp) => renderExperimentCard(exp, false))}
              </Stack>
            </>
          )}
        </>
      ) : (
        <>
          <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.35rem' }, fontWeight: 900, mb: 1, color: tokens.textPrimary }}>
            Laboratory Learning Studio ({labsList.length} Labs)
          </Typography>
          <Typography variant="body1" sx={{ color: tokens.textSecondary, mb: 3.5 }}>
            Complete hands-on lab experiments, viva questions, and executable implementations across every laboratory subject.
          </Typography>

          <Grid container spacing={2.25}>
            {labsList.map((lab) => (
              <Grid item xs={12} sm={6} md={4} key={lab.slug}>
                <Card
                  component={Link}
                  to={`/learning/labs/${lab.slug}`}
                  sx={{ ...tokens.cardSx, textDecoration: 'none', height: '100%', display: 'flex', flexDirection: 'column', '&:hover': { borderColor: '#22c55e' } }}
                >
                  <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <Chip size="small" label={`${lab.official_count} Official Experiments`} color="success" variant="outlined" sx={{ alignSelf: 'flex-start', mb: 1.5, fontWeight: 700 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800, color: tokens.textPrimary, mb: 1 }}>
                      {lab.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tokens.textSecondary, flex: 1, mb: 2 }}>
                      {lab.introduction}
                    </Typography>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ color: tokens.accent, fontWeight: 700, fontSize: '0.84rem' }}>
                      <span>{lab.additional_count > 0 ? `+ ${lab.additional_count} Additional Practice` : 'Open Manual & Viva'}</span>
                      <ArrowRight size={15} />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </PublicPageLayout>
  );
}
