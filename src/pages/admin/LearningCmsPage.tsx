import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { CheckCircle2, Plus, Save, Send, XCircle } from 'lucide-react';
import AdminLayout from '@/components/layouts/AdminLayout';
import { useAdmin } from '@/context/AdminContext';
import { learningAPI } from '@/lib/learning-api';
import { useToast } from '@/hooks/use-toast';

export default function LearningCmsPage() {
  const { logout } = useAdmin();
  const { toast } = useToast();

  const [tab, setTab] = useState<'editor' | 'queue'>('editor');
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<number | ''>('');
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | ''>('');
  const [topicData, setTopicData] = useState<any>(null);

  // Editor Fields
  const [intro, setIntro] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [detailed, setDetailed] = useState('');
  const [stepByStep, setStepByStep] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);

  // Add Practice Question Form
  const [newQType, setNewQType] = useState('mcq');
  const [newQDifficulty, setNewQDifficulty] = useState('Medium');
  const [newQText, setNewQText] = useState('');
  const [newQAnswer, setNewQAnswer] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await learningAPI.getCmsOverview();
      if (!res?.error) {
        setSubjects(res.subjects || []);
        setReviewQueue(res.reviewQueue || []);
        if (res.subjects?.length && !selectedSubjectId) {
          setSelectedSubjectId(res.subjects[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (!selectedSubjectId) return;
    learningAPI.getCmsSubjectTopics(Number(selectedSubjectId)).then((res) => {
      if (!res?.error) {
        setTopics(res.topics || []);
        if (res.topics?.length) setSelectedTopicId(res.topics[0].id);
        else setSelectedTopicId('');
      }
    });
  }, [selectedSubjectId]);

  const loadTopicEditor = async (tid: number) => {
    const res = await learningAPI.getCmsTopicEditor(tid);
    if (!res?.error) {
      setTopicData(res);
      const c = res.content;
      setIntro(c?.introduction || '');
      setObjectivesText((c?.learning_objectives || []).join('\n'));
      setDetailed(c?.detailed_explanation || '');
      setStepByStep(c?.step_by_step_explanation || '');
      setRevisionNotes(c?.revision_notes || '');
      setSummary(c?.summary || '');
    }
  };

  useEffect(() => {
    if (!selectedTopicId) return;
    loadTopicEditor(Number(selectedTopicId));
  }, [selectedTopicId]);

  const handleSave = async (publishImmediately: boolean) => {
    if (!selectedTopicId) return;
    setSaving(true);
    try {
      const res = await learningAPI.saveCmsTopicContent(Number(selectedTopicId), {
        introduction: intro,
        learningObjectives: objectivesText.split('\n').map((s) => s.trim()).filter(Boolean),
        detailedExplanation: detailed,
        stepByStepExplanation: stepByStep,
        revisionNotes,
        summary,
        publishImmediately,
      });
      if (!res?.error) {
        toast({ title: publishImmediately ? 'Topic Published' : 'Draft Saved', description: `Status: ${res.status}` });
        loadTopicEditor(Number(selectedTopicId));
        loadOverview();
      } else {
        toast({ title: 'Error', description: res.message, variant: 'destructive' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestion = async () => {
    if (!selectedTopicId || !newQText.trim()) return;
    const options =
      newQType === 'mcq'
        ? [optA, optB, optC, optD].map((text, idx) => ({ text, isCorrect: idx === correctIdx }))
        : undefined;
    const res = await learningAPI.addCmsTopicQuestion(Number(selectedTopicId), {
      questionType: newQType,
      difficulty: newQDifficulty,
      marks: newQType === 'short_answer' ? 2 : newQType === 'long_answer' ? 5 : 1,
      questionText: newQText.trim(),
      modelAnswer: newQAnswer.trim(),
      explanation: newQType === 'mcq' ? newQAnswer.trim() : undefined,
      options,
    });
    if (!res?.error) {
      toast({ title: 'Question Added', description: `Saved as ${res.publishStatus}` });
      setNewQText('');
      setNewQAnswer('');
      setOptA(''); setOptB(''); setOptC(''); setOptD('');
      loadTopicEditor(Number(selectedTopicId));
    } else {
      toast({ title: 'Failed', description: res.message, variant: 'destructive' });
    }
  };

  const handleQueueDecision = async (topicId: number, action: 'publish' | 'reject') => {
    const res = await learningAPI.publishCmsTopic(topicId, action);
    if (!res?.error) {
      toast({ title: action === 'publish' ? 'Approved & Published' : 'Returned for Changes' });
      loadOverview();
    }
  };

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ p: { xs: 1, md: 2 } }}>
        <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
          Learning Content CMS &amp; Review Queue
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Author and review B.Tech topic explanations, worked examples, MCQs, and publish verified updates live.
        </Typography>

        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab value="editor" label="Topic Content Editor" />
          <Tab value="queue" label={`Faculty Review Queue (${reviewQueue.length})`} />
        </Tabs>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : tab === 'queue' ? (
          <Stack spacing={1.5}>
            {reviewQueue.length === 0 ? (
              <Alert severity="info">No faculty drafts are currently waiting in the review queue.</Alert>
            ) : (
              reviewQueue.map((item) => (
                <Paper key={item.content_id} variant="outlined" sx={{ p: 2.25, borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {item.subject_title} — {item.topic_title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Submitted by {item.author_identifier} ({item.author_role}) • Version {item.version}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        setSelectedTopicId(item.topic_id);
                        setTab('editor');
                      }}
                    >
                      Inspect
                    </Button>
                    <Button size="small" variant="contained" color="success" startIcon={<CheckCircle2 size={15} />} onClick={() => handleQueueDecision(item.topic_id, 'publish')}>
                      Approve &amp; Publish
                    </Button>
                    <Button size="small" variant="outlined" color="warning" startIcon={<XCircle size={15} />} onClick={() => handleQueueDecision(item.topic_id, 'reject')}>
                      Request Changes
                    </Button>
                  </Stack>
                </Paper>
              ))
            )}
          </Stack>
        ) : (
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 2 }}>
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Select Subject ({subjects.length})</InputLabel>
                  <Select value={selectedSubjectId} label={`Select Subject (${subjects.length})`} onChange={(e) => setSelectedSubjectId(Number(e.target.value))}>
                    {subjects.map((s) => (
                      <MenuItem key={s.id} value={s.id}>
                        {s.title} ({s.enriched_count}/{s.topic_count})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Select Topic ({topics.length})</InputLabel>
                  <Select value={selectedTopicId} label={`Select Topic (${topics.length})`} onChange={(e) => setSelectedTopicId(Number(e.target.value))}>
                    {topics.map((t) => (
                      <MenuItem key={t.id} value={t.id}>
                        U{t.unit_number}: {t.title} {t.has_full_content ? '✓' : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {topicData?.topic && (
                  <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      Status: <strong>{topicData.content?.content_status || 'awaiting_content'}</strong>
                    </Typography>
                    <Chip size="small" label={`${(topicData.questions || []).length} Questions`} variant="outlined" sx={{ mr: 1 }} />
                    <Chip size="small" label={`${(topicData.examples || []).length} Examples`} variant="outlined" />
                  </Box>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12} md={8}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                  Structured Topic Content
                </Typography>
                <Stack spacing={2}>
                  <TextField label="Introduction" multiline rows={2} fullWidth value={intro} onChange={(e) => setIntro(e.target.value)} />
                  <TextField label="Learning Objectives (one per line)" multiline rows={3} fullWidth value={objectivesText} onChange={(e) => setObjectivesText(e.target.value)} />
                  <TextField label="Detailed Technical Explanation (Intro -> Intermediate -> Advanced)" multiline rows={6} fullWidth value={detailed} onChange={(e) => setDetailed(e.target.value)} />
                  <TextField label="Step-by-Step Walkthrough" multiline rows={3} fullWidth value={stepByStep} onChange={(e) => setStepByStep(e.target.value)} />
                  <TextField label="Revision Notes / Formulas" multiline rows={2} fullWidth value={revisionNotes} onChange={(e) => setRevisionNotes(e.target.value)} />
                  <TextField label="Summary" multiline rows={2} fullWidth value={summary} onChange={(e) => setSummary(e.target.value)} />

                  <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                    <Button variant="outlined" disabled={saving || !selectedTopicId} startIcon={<Save size={15} />} onClick={() => handleSave(false)}>
                      Save Draft
                    </Button>
                    <Button variant="contained" color="success" disabled={saving || !selectedTopicId} startIcon={<Send size={15} />} onClick={() => handleSave(true)}>
                      Approve &amp; Publish Live
                    </Button>
                  </Stack>
                </Stack>
              </Paper>

              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                  Add Practice / Exam / Interview Question
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Question Type</InputLabel>
                      <Select value={newQType} label="Question Type" onChange={(e) => setNewQType(e.target.value)}>
                        <MenuItem value="mcq">MCQ</MenuItem>
                        <MenuItem value="short_answer">Short Answer (2M)</MenuItem>
                        <MenuItem value="long_answer">Long Answer (5M/10M)</MenuItem>
                        <MenuItem value="numerical">Numerical</MenuItem>
                        <MenuItem value="interview">Interview Q&amp;A</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Difficulty</InputLabel>
                      <Select value={newQDifficulty} label="Difficulty" onChange={(e) => setNewQDifficulty(e.target.value)}>
                        <MenuItem value="Easy">Easy</MenuItem>
                        <MenuItem value="Medium">Medium</MenuItem>
                        <MenuItem value="Hard">Hard</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField label="Question Text" fullWidth multiline rows={2} value={newQText} onChange={(e) => setNewQText(e.target.value)} />
                  </Grid>
                  {newQType === 'mcq' && (
                    <>
                      <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} /></Grid>
                      <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} /></Grid>
                      <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Option C" value={optC} onChange={(e) => setOptC(e.target.value)} /></Grid>
                      <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Option D" value={optD} onChange={(e) => setOptD(e.target.value)} /></Grid>
                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth size="small">
                          <InputLabel>Correct Option</InputLabel>
                          <Select value={correctIdx} label="Correct Option" onChange={(e) => setCorrectIdx(Number(e.target.value))}>
                            <MenuItem value={0}>Option A</MenuItem>
                            <MenuItem value={1}>Option B</MenuItem>
                            <MenuItem value={2}>Option C</MenuItem>
                            <MenuItem value={3}>Option D</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                    </>
                  )}
                  <Grid item xs={12}>
                    <TextField
                      label={newQType === 'mcq' ? 'Answer Explanation' : 'Model Answer / Solution'}
                      fullWidth
                      multiline
                      rows={2}
                      value={newQAnswer}
                      onChange={(e) => setNewQAnswer(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} sx={{ textAlign: 'right' }}>
                    <Divider sx={{ mb: 2 }} />
                    <Button variant="contained" startIcon={<Plus size={15} />} disabled={!selectedTopicId || !newQText.trim()} onClick={handleAddQuestion}>
                      Add Question to Topic
                    </Button>
                  </Grid>
                </Grid>
              </Paper>
            </Grid>
          </Grid>
        )}
      </Box>
    </AdminLayout>
  );
}
