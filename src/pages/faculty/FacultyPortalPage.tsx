import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  Grid,
  IconButton,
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
import { FileUp, GripVertical, LogOut, Plus, Save, Send, Trash2 } from 'lucide-react';
import PublicPageLayout from '@/components/PublicPageLayout';
import SeoHead from '@/components/SeoHead';
import { learningAPI } from '@/lib/learning-api';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';
import { useToast } from '@/hooks/use-toast';

export default function FacultyPortalPage() {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { toast } = useToast();

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('facultyToken'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [actor, setActor] = useState<any>(null);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [subjectId, setSubjectId] = useState<number | ''>('');
  const [unitsTree, setUnitsTree] = useState<any[]>([]);
  const [topicId, setTopicId] = useState<number | ''>('');
  const [subtopics, setSubtopics] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [subTab, setSubTab] = useState<'content' | 'materials' | 'questions'>('content');
  const [dragTopicId, setDragTopicId] = useState<number | null>(null);

  const [intro, setIntro] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [detailed, setDetailed] = useState('');
  const [stepByStep, setStepByStep] = useState('');
  const [advantagesText, setAdvantagesText] = useState('');
  const [disadvantagesText, setDisadvantagesText] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [comments, setComments] = useState('');
  const [saving, setSaving] = useState(false);

  const [newTopicTitle, setNewTopicTitle] = useState<Record<number, string>>({});
  const [newSubtopic, setNewSubtopic] = useState('');

  // Materials Upload
  const [matType, setMatType] = useState('pdf');
  const [matTitle, setMatTitle] = useState('');
  const [matUrl, setMatUrl] = useState('');
  const [matFile, setMatFile] = useState<File | null>(null);

  // Question Form
  const [newQType, setNewQType] = useState('mcq');
  const [newQDiff, setNewQDiff] = useState('Medium');
  const [newQText, setNewQText] = useState('');
  const [newQAns, setNewQAns] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);

  const loadWorkspace = async () => {
    const res = await learningAPI.getCmsOverview();
    if (res?.error) {
      if (res.statusCode === 401 || res.statusCode === 403) {
        localStorage.removeItem('facultyToken');
        setToken(null);
      }
      return;
    }
    setActor(res.actor);
    setSubjects(res.subjects || []);
    if (res.subjects?.length && !subjectId) setSubjectId(res.subjects[0].id);
  };

  useEffect(() => {
    if (token) loadWorkspace();
  }, [token]);

  const loadSubjectTree = async (sid: number) => {
    const [uRes, mRes] = await Promise.all([
      learningAPI.getCmsSubjectUnits(sid),
      learningAPI.getCmsMaterials(sid),
    ]);
    if (!uRes?.error) {
      const units = uRes.units || [];
      setUnitsTree(units);
      const firstT = units.flatMap((u: any) => u.topics || [])[0];
      if (firstT && !topicId) setTopicId(firstT.id);
    }
    if (!mRes?.error) setMaterials(mRes.materials || []);
  };

  useEffect(() => {
    if (!subjectId || !token) return;
    loadSubjectTree(Number(subjectId));
  }, [subjectId, token]);

  const loadTopicData = async (tid: number) => {
    const res = await learningAPI.getCmsTopicEditor(tid);
    if (!res?.error) {
      const c = res.content;
      setIntro(c?.introduction || '');
      setObjectivesText((c?.learning_objectives || []).join('\n'));
      setDetailed(c?.detailed_explanation || '');
      setStepByStep(c?.step_by_step_explanation || '');
      setAdvantagesText((c?.advantages || []).join('\n'));
      setDisadvantagesText((c?.disadvantages || []).join('\n'));
      setRevisionNotes(c?.revision_notes || '');
      setSummary(c?.summary || '');
      setSubtopics(res.subtopics || []);
    }
  };

  useEffect(() => {
    if (!topicId || !token) return;
    loadTopicData(Number(topicId));
  }, [topicId, token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoggingIn(true);
    try {
      const res = await learningAPI.facultyLogin(username, password);
      if (res?.error || !res.token) {
        setLoginErr(res?.message || 'Invalid faculty credentials');
      } else {
        localStorage.setItem('facultyToken', res.token);
        setToken(res.token);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('facultyToken');
    setToken(null);
    setActor(null);
  };

  const handleSaveDraft = async () => {
    if (!topicId) return;
    setSaving(true);
    const toList = (str: string) => str.split('\n').map((s) => s.trim()).filter(Boolean);
    try {
      const res = await learningAPI.saveCmsTopicContent(Number(topicId), {
        introduction: intro,
        learningObjectives: toList(objectivesText),
        detailedExplanation: detailed,
        stepByStepExplanation: stepByStep,
        advantages: toList(advantagesText),
        disadvantages: toList(disadvantagesText),
        revisionNotes,
        summary,
      });
      if (!res?.error) toast({ title: 'Draft Saved' });
      else toast({ title: 'Error', description: res.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!topicId) return;
    setSaving(true);
    try {
      const res = await learningAPI.submitCmsTopicReview(Number(topicId), comments);
      if (!res?.error) {
        toast({ title: 'Submitted for Admin Review' });
        setComments('');
      } else {
        toast({ title: 'Submit Failed', description: res.message, variant: 'destructive' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDropTopic = async (unitId: number, targetTopicId: number) => {
    if (!dragTopicId || dragTopicId === targetTopicId) return;
    const unit = unitsTree.find((u) => u.id === unitId);
    if (!unit) return;
    const list = [...(unit.topics || [])];
    const fromIdx = list.findIndex((t) => t.id === dragTopicId);
    const toIdx = list.findIndex((t) => t.id === targetTopicId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setUnitsTree((prev) => prev.map((u) => (u.id === unitId ? { ...u, topics: list } : u)));
    setDragTopicId(null);
    await learningAPI.reorderCmsTopics(unitId, list.map((t) => t.id));
    toast({ title: 'Topics Reordered' });
  };

  const handleUploadMaterial = async () => {
    if (!subjectId || !matTitle.trim()) return;
    const fd = new FormData();
    fd.append('subjectId', String(subjectId));
    if (topicId) fd.append('topicId', String(topicId));
    fd.append('materialType', matType);
    fd.append('title', matTitle.trim());
    if (matUrl.trim()) fd.append('externalUrl', matUrl.trim());
    if (matFile) fd.append('file', matFile);
    const res = await learningAPI.uploadCmsMaterial(fd);
    if (!res?.error) {
      toast({ title: 'Material Uploaded (Pending Admin Publish)' });
      setMatTitle('');
      setMatUrl('');
      setMatFile(null);
      loadSubjectTree(Number(subjectId));
    } else {
      toast({ title: 'Upload Failed', description: res.message, variant: 'destructive' });
    }
  };

  const handleAddQuestion = async () => {
    if (!topicId || !newQText.trim()) return;
    const options =
      newQType === 'mcq'
        ? [optA, optB, optC, optD].map((text, idx) => ({ text, isCorrect: idx === correctIdx }))
        : undefined;
    const res = await learningAPI.addCmsTopicQuestion(Number(topicId), {
      questionType: newQType,
      difficulty: newQDiff,
      questionText: newQText.trim(),
      modelAnswer: newQAns.trim(),
      explanation: newQType === 'mcq' ? newQAns.trim() : undefined,
      options,
    });
    if (!res?.error) {
      toast({ title: 'Question Added (Pending Review)' });
      setNewQText('');
      setNewQAns('');
      setOptA(''); setOptB(''); setOptC(''); setOptD('');
    }
  };

  const allTopics = unitsTree.flatMap((u) => u.topics || []);
  const currentTopic = allTopics.find((t) => t.id === topicId);

  return (
    <PublicPageLayout maxWidth="xl">
      <SeoHead title="Faculty Authoring Workspace" description="Faculty curriculum authoring and review submission." path="/faculty" noIndex />

      {!token ? (
        <Paper sx={{ ...tokens.cardSx, p: 4, maxWidth: 460, mx: 'auto', mt: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 900, mb: 1 }}>
            Faculty Curriculum Author Login
          </Typography>
          <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 3 }}>
            Sign in with your IT Admin provisioned faculty credentials to author and submit updates for your assigned subjects.
          </Typography>
          {loginErr && <Alert severity="error" sx={{ mb: 2 }}>{loginErr}</Alert>}
          <Box component="form" onSubmit={handleLogin}>
            <Stack spacing={2}>
              <TextField label="Faculty Username" fullWidth value={username} onChange={(e) => setUsername(e.target.value)} required />
              <TextField label="Password" type="password" fullWidth value={password} onChange={(e) => setPassword(e.target.value)} required />
              <Button type="submit" variant="contained" size="large" disabled={loggingIn} sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 800 }}>
                Sign In to Workspace
              </Button>
            </Stack>
          </Box>
        </Paper>
      ) : (
        <Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 900 }}>
                Faculty Authoring Workspace
              </Typography>
              <Typography variant="body2" sx={{ color: tokens.textSecondary }}>
                Signed in as {actor?.fullName || actor?.username} • Scoped strictly to your assigned subjects. Drafts require Admin approval before publishing live.
              </Typography>
            </Box>
            <Button variant="outlined" color="error" startIcon={<LogOut size={15} />} onClick={handleLogout}>
              Sign Out
            </Button>
          </Stack>

          {subjects.length === 0 ? (
            <Alert severity="info">
              No subjects are assigned to your faculty account yet. Ask an IT Admin to assign subjects in the IT Admin Learning Hub tab.
            </Alert>
          ) : (
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={4}>
                <Paper sx={{ ...tokens.cardSx, p: 2.25, mb: 2 }}>
                  <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                    <InputLabel>Assigned Subject</InputLabel>
                    <Select value={subjectId} label="Assigned Subject" onChange={(e) => { setSubjectId(Number(e.target.value)); setTopicId(''); }}>
                      {subjects.map((s) => (
                        <MenuItem key={s.id} value={s.id}>{s.title}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <Typography variant="caption" sx={{ fontWeight: 800, color: tokens.textMuted, display: 'block', mb: 1 }}>
                    UNITS &amp; TOPICS (DRAG TO REORDER)
                  </Typography>
                  <Stack spacing={1.25} sx={{ maxHeight: 420, overflowY: 'auto' }}>
                    {unitsTree.map((unit) => (
                      <Paper key={unit.id} variant="outlined" sx={{ p: 1.25, borderRadius: 1.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.75 }}>
                          Unit {unit.unit_number}: {unit.title}
                        </Typography>
                        <Stack spacing={0.5} sx={{ mb: 1 }}>
                          {(unit.topics || []).map((t: any) => (
                            <Box
                              key={t.id}
                              draggable
                              onDragStart={() => setDragTopicId(t.id)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => handleDropTopic(unit.id, t.id)}
                              onClick={() => setTopicId(t.id)}
                              sx={{
                                p: 0.75,
                                borderRadius: 1,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.75,
                                border: '1px solid',
                                borderColor: topicId === t.id ? tokens.accent : 'rgba(148,163,184,0.25)',
                              }}
                            >
                              <GripVertical size={13} />
                              <Typography variant="caption" sx={{ flex: 1, fontWeight: topicId === t.id ? 800 : 500 }}>
                                {t.title}
                              </Typography>
                            </Box>
                          ))}
                        </Stack>
                        <Stack direction="row" spacing={0.5}>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder="Add topic..."
                            value={newTopicTitle[unit.id] || ''}
                            onChange={(e) => setNewTopicTitle((p) => ({ ...p, [unit.id]: e.target.value }))}
                          />
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={async () => {
                              const title = (newTopicTitle[unit.id] || '').trim();
                              if (!title) return;
                              const res = await learningAPI.addCmsTopic(unit.id, { title });
                              if (!res?.error) {
                                setNewTopicTitle((p) => ({ ...p, [unit.id]: '' }));
                                loadSubjectTree(Number(subjectId));
                              }
                            }}
                          >
                            Add
                          </Button>
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>

                  {currentTopic && (
                    <Box sx={{ mt: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
                        <Chip size="small" label={currentTopic.has_full_content ? 'Published' : 'Draft'} />
                        <Button size="small" component={Link} to={`/learning/topic/${currentTopic.slug}`} target="_blank">
                          Preview Live
                        </Button>
                      </Stack>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                        {subtopics.map((st: any) => (
                          <Chip
                            key={st.id}
                            size="small"
                            label={st.title}
                            onDelete={async () => {
                              await learningAPI.deleteCmsSubtopic(st.id);
                              loadTopicData(Number(topicId));
                            }}
                          />
                        ))}
                      </Stack>
                      <Stack direction="row" spacing={0.5}>
                        <TextField size="small" fullWidth placeholder="Add subtopic..." value={newSubtopic} onChange={(e) => setNewSubtopic(e.target.value)} />
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={async () => {
                            if (!newSubtopic.trim()) return;
                            await learningAPI.addCmsSubtopic(Number(topicId), newSubtopic.trim());
                            setNewSubtopic('');
                            loadTopicData(Number(topicId));
                          }}
                        >
                          Add
                        </Button>
                      </Stack>
                    </Box>
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12} md={8}>
                <Tabs value={subTab} onChange={(_, v) => setSubTab(v)} sx={{ mb: 2 }}>
                  <Tab value="content" label="Topic Content Draft" />
                  <Tab value="materials" label={`Upload Materials (${materials.length})`} />
                  <Tab value="questions" label="Add MCQs & Questions" />
                </Tabs>

                {subTab === 'content' && (
                  <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                    <Stack spacing={2}>
                      <TextField label="Topic Introduction" multiline rows={2} fullWidth value={intro} onChange={(e) => setIntro(e.target.value)} />
                      <TextField label="Learning Objectives (one per line)" multiline rows={2} fullWidth value={objectivesText} onChange={(e) => setObjectivesText(e.target.value)} />
                      <TextField label="Detailed Technical Explanation" multiline rows={5} fullWidth value={detailed} onChange={(e) => setDetailed(e.target.value)} />
                      <TextField label="Step-by-Step Explanation" multiline rows={3} fullWidth value={stepByStep} onChange={(e) => setStepByStep(e.target.value)} />
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <TextField label="Advantages (one per line)" multiline rows={2} fullWidth value={advantagesText} onChange={(e) => setAdvantagesText(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField label="Disadvantages (one per line)" multiline rows={2} fullWidth value={disadvantagesText} onChange={(e) => setDisadvantagesText(e.target.value)} />
                        </Grid>
                      </Grid>
                      <TextField label="Revision Notes" multiline rows={2} fullWidth value={revisionNotes} onChange={(e) => setRevisionNotes(e.target.value)} />
                      <TextField label="Summary" multiline rows={2} fullWidth value={summary} onChange={(e) => setSummary(e.target.value)} />
                      <TextField label="Reviewer Notes (optional)" fullWidth size="small" value={comments} onChange={(e) => setComments(e.target.value)} />
                      <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                        <Button variant="outlined" disabled={saving || !topicId} startIcon={<Save size={15} />} onClick={handleSaveDraft}>
                          Save Draft
                        </Button>
                        <Button variant="contained" disabled={saving || !topicId} startIcon={<Send size={15} />} onClick={handleSubmitReview}>
                          Submit for Admin Review
                        </Button>
                      </Stack>
                    </Stack>
                  </Paper>
                )}

                {subTab === 'materials' && (
                  <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                    <Stack spacing={1.5} sx={{ mb: 2 }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <FormControl size="small" sx={{ minWidth: 160 }}>
                          <InputLabel>Type</InputLabel>
                          <Select value={matType} label="Type" onChange={(e) => setMatType(e.target.value)}>
                            <MenuItem value="pdf">PDF Notes</MenuItem>
                            <MenuItem value="ppt">PPT Slides</MenuItem>
                            <MenuItem value="notes">Notes</MenuItem>
                            <MenuItem value="image">Image</MenuItem>
                            <MenuItem value="video">Video Link</MenuItem>
                            <MenuItem value="previous_paper">Previous Paper</MenuItem>
                          </Select>
                        </FormControl>
                        <TextField size="small" fullWidth label="Material Title" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} />
                      </Stack>
                      <TextField size="small" fullWidth label="Video / External URL (optional)" value={matUrl} onChange={(e) => setMatUrl(e.target.value)} />
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Button variant="outlined" component="label" startIcon={<FileUp size={15} />} sx={{ textTransform: 'none' }}>
                          {matFile ? matFile.name : 'Choose File'}
                          <input type="file" hidden onChange={(e) => setMatFile(e.target.files?.[0] || null)} />
                        </Button>
                        <Button variant="contained" disabled={!matTitle.trim()} onClick={handleUploadMaterial}>
                          Upload Material
                        </Button>
                      </Stack>
                    </Stack>

                    <Stack spacing={1}>
                      {materials.map((m) => (
                        <Paper key={m.id} variant="outlined" sx={{ p: 1.25, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>{m.title}</Typography>
                            <Typography variant="caption" color="text.secondary">{m.material_type.toUpperCase()} • {m.is_published ? 'Published' : 'Pending Review'}</Typography>
                          </Box>
                          <IconButton size="small" color="error" onClick={async () => { await learningAPI.deleteCmsMaterial(m.id); loadSubjectTree(Number(subjectId)); }}>
                            <Trash2 size={15} />
                          </IconButton>
                        </Paper>
                      ))}
                    </Stack>
                  </Paper>
                )}

                {subTab === 'questions' && (
                  <Paper sx={{ ...tokens.cardSx, p: 2.5 }}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" spacing={1.5}>
                        <FormControl size="small" fullWidth>
                          <InputLabel>Question Type</InputLabel>
                          <Select value={newQType} label="Question Type" onChange={(e) => setNewQType(e.target.value)}>
                            <MenuItem value="mcq">MCQ</MenuItem>
                            <MenuItem value="short_answer">Short Answer (2M)</MenuItem>
                            <MenuItem value="long_answer">Long Answer (5M/10M)</MenuItem>
                            <MenuItem value="interview">Interview Q&amp;A</MenuItem>
                          </Select>
                        </FormControl>
                        <FormControl size="small" fullWidth>
                          <InputLabel>Difficulty</InputLabel>
                          <Select value={newQDiff} label="Difficulty" onChange={(e) => setNewQDiff(e.target.value)}>
                            <MenuItem value="Beginner">Beginner</MenuItem>
                            <MenuItem value="Easy">Easy</MenuItem>
                            <MenuItem value="Medium">Medium</MenuItem>
                            <MenuItem value="Hard">Hard</MenuItem>
                            <MenuItem value="Advanced">Advanced</MenuItem>
                          </Select>
                        </FormControl>
                      </Stack>
                      <TextField size="small" fullWidth multiline rows={2} label="Question Text" value={newQText} onChange={(e) => setNewQText(e.target.value)} />
                      {newQType === 'mcq' && (
                        <Grid container spacing={1}>
                          <Grid item xs={6}><TextField size="small" fullWidth label="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} /></Grid>
                          <Grid item xs={6}><TextField size="small" fullWidth label="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} /></Grid>
                          <Grid item xs={6}><TextField size="small" fullWidth label="Option C" value={optC} onChange={(e) => setOptC(e.target.value)} /></Grid>
                          <Grid item xs={6}><TextField size="small" fullWidth label="Option D" value={optD} onChange={(e) => setOptD(e.target.value)} /></Grid>
                          <Grid item xs={6}>
                            <FormControl fullWidth size="small">
                              <InputLabel>Correct</InputLabel>
                              <Select value={correctIdx} label="Correct" onChange={(e) => setCorrectIdx(Number(e.target.value))}>
                                <MenuItem value={0}>Option A</MenuItem>
                                <MenuItem value={1}>Option B</MenuItem>
                                <MenuItem value={2}>Option C</MenuItem>
                                <MenuItem value={3}>Option D</MenuItem>
                              </Select>
                            </FormControl>
                          </Grid>
                        </Grid>
                      )}
                      <TextField size="small" fullWidth multiline rows={2} label="Model Answer / Explanation" value={newQAns} onChange={(e) => setNewQAns(e.target.value)} />
                      <Button variant="contained" startIcon={<Plus size={15} />} disabled={!topicId || !newQText.trim()} onClick={handleAddQuestion} sx={{ alignSelf: 'flex-end' }}>
                        Submit Question
                      </Button>
                    </Stack>
                  </Paper>
                )}
              </Grid>
            </Grid>
          )}
        </Box>
      )}
    </PublicPageLayout>
  );
}
