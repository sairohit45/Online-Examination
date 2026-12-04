import { useEffect, useMemo, useState } from 'react';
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
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  CheckCircle2,
  Download,
  Eye,
  FileUp,
  GripVertical,
  Plus,
  Save,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import AdminLayout from '@/components/layouts/AdminLayout';
import { useAdmin } from '@/context/AdminContext';
import { learningAPI } from '@/lib/learning-api';
import { useToast } from '@/hooks/use-toast';

export default function LearningCmsPage() {
  const { logout } = useAdmin();
  const { toast } = useToast();

  const [tab, setTab] = useState<'editor' | 'queue' | 'analytics'>('editor');
  const [editorSubTab, setEditorSubTab] = useState<'content' | 'materials' | 'examples' | 'questions'>('content');
  const [loading, setLoading] = useState(true);

  const [meta, setMeta] = useState<{ departments: any[]; academicYears: any[]; semesters: any[] }>({
    departments: [],
    academicYears: [],
    semesters: [],
  });
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');

  const [allSubjects, setAllSubjects] = useState<any[]>([]);
  const [offerings, setOfferings] = useState<any[]>([]);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);
  const [studentProgress, setStudentProgress] = useState<any[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<number | ''>('');
  const [unitsTree, setUnitsTree] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | ''>('');
  const [topicData, setTopicData] = useState<any>(null);
  const [dragTopicId, setDragTopicId] = useState<number | null>(null);

  // Content Editor Fields
  const [intro, setIntro] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [detailed, setDetailed] = useState('');
  const [stepByStep, setStepByStep] = useState('');
  const [advantagesText, setAdvantagesText] = useState('');
  const [disadvantagesText, setDisadvantagesText] = useState('');
  const [importantExamQsText, setImportantExamQsText] = useState('');
  const [previousExamQsText, setPreviousExamQsText] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [summary, setSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Subject Create / Edit / Delete Dialogs
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [subjTitle, setSubjTitle] = useState('');
  const [subjCategory, setSubjCategory] = useState('Computer Science');
  const [subjKind, setSubjKind] = useState('theory');
  const [subjCode, setSubjCode] = useState('');
  const [subjDept, setSubjDept] = useState('CSE');
  const [subjSem, setSubjSem] = useState('4');
  const [subjIsElective, setSubjIsElective] = useState(false);
  const [subjIntro, setSubjIntro] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // Unit / Topic / Subtopic Quick Add
  const [newUnitNum, setNewUnitNum] = useState('1');
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newTopicTitleByUnit, setNewTopicTitleByUnit] = useState<Record<number, string>>({});
  const [newSubtopicTitle, setNewSubtopicTitle] = useState('');

  // Materials Upload
  const [materials, setMaterials] = useState<any[]>([]);
  const [matType, setMatType] = useState('pdf');
  const [matTitle, setMatTitle] = useState('');
  const [matUrl, setMatUrl] = useState('');
  const [matExamYear, setMatExamYear] = useState('');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [uploadingMat, setUploadingMat] = useState(false);

  // Code Example Form
  const [exTitle, setExTitle] = useState('');
  const [exStatement, setExStatement] = useState('');
  const [exLang, setExLang] = useState('python');
  const [exCode, setExCode] = useState('');
  const [exOutput, setExOutput] = useState('');

  // Question / Assignment Form
  const [newQType, setNewQType] = useState('mcq');
  const [newQDifficulty, setNewQDifficulty] = useState('Medium');
  const [newQText, setNewQText] = useState('');
  const [newQAnswer, setNewQAnswer] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignMarks, setAssignMarks] = useState('10');

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [ovRes, metaRes, progRes] = await Promise.all([
        learningAPI.getCmsOverview(),
        learningAPI.getCurriculumMeta(),
        learningAPI.getAdminStudentProgress(),
      ]);
      if (!ovRes?.error) {
        setAllSubjects(ovRes.subjects || []);
        setReviewQueue(ovRes.reviewQueue || []);
        if (ovRes.subjects?.length && !selectedSubjectId) {
          setSelectedSubjectId(ovRes.subjects[0].id);
        }
      }
      if (!metaRes?.error) {
        setMeta({
          departments: metaRes.departments || [],
          academicYears: metaRes.academicYears || [],
          semesters: metaRes.semesters || [],
        });
      }
      if (!progRes?.error) setStudentProgress(progRes.students || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    learningAPI
      .getCmsOfferings({
        department: deptFilter,
        year: yearFilter || undefined,
        semester: semFilter || undefined,
      })
      .then((res) => {
        if (!res?.error) setOfferings(res.offerings || []);
      });
  }, [deptFilter, yearFilter, semFilter]);

  const filteredSubjects = useMemo(() => {
    if (deptFilter === 'ALL' && !yearFilter && !semFilter) return allSubjects;
    const map = new Map<number, any>();
    offerings.forEach((o) => {
      if (!map.has(o.subjectId)) {
        map.set(o.subjectId, {
          id: o.subjectId,
          title: `${o.title} (${o.departmentCode} ${o.semesterCode} • ${o.subjectCode})`,
          rawTitle: o.title,
          topic_count: o.topicCount,
          enriched_count: o.enrichedCount,
        });
      }
    });
    return Array.from(map.values());
  }, [allSubjects, offerings, deptFilter, yearFilter, semFilter]);

  const loadSubjectUnitsAndMaterials = async (sid: number) => {
    const [uRes, mRes] = await Promise.all([
      learningAPI.getCmsSubjectUnits(sid),
      learningAPI.getCmsMaterials(sid),
    ]);
    if (!uRes?.error) {
      const units = uRes.units || [];
      setUnitsTree(units);
      const allT = units.flatMap((u: any) => u.topics || []);
      if (allT.length && !allT.some((t: any) => t.id === selectedTopicId)) {
        setSelectedTopicId(allT[0].id);
      } else if (allT.length === 0) {
        setSelectedTopicId('');
      }
    }
    if (!mRes?.error) setMaterials(mRes.materials || []);
  };

  useEffect(() => {
    if (!selectedSubjectId) return;
    loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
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
      setAdvantagesText((c?.advantages || []).join('\n'));
      setDisadvantagesText((c?.disadvantages || []).join('\n'));
      setImportantExamQsText((c?.important_exam_questions || []).join('\n'));
      setPreviousExamQsText((c?.previous_exam_questions || []).join('\n'));
      setRevisionNotes(c?.revision_notes || '');
      setSummary(c?.summary || '');
    }
  };

  useEffect(() => {
    if (!selectedTopicId) {
      setTopicData(null);
      return;
    }
    loadTopicEditor(Number(selectedTopicId));
  }, [selectedTopicId]);

  const handleSave = async (publishImmediately: boolean) => {
    if (!selectedTopicId) return;
    setSaving(true);
    try {
      const toList = (str: string) => str.split('\n').map((s) => s.trim()).filter(Boolean);
      const res = await learningAPI.saveCmsTopicContent(Number(selectedTopicId), {
        introduction: intro,
        learningObjectives: toList(objectivesText),
        detailedExplanation: detailed,
        stepByStepExplanation: stepByStep,
        advantages: toList(advantagesText),
        disadvantages: toList(disadvantagesText),
        importantExamQuestions: toList(importantExamQsText),
        previousExamQuestions: toList(previousExamQsText),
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

  const handleSaveSubject = async () => {
    if (!subjTitle.trim()) return;
    const res = editingSubjectId
      ? await learningAPI.updateCmsSubject(editingSubjectId, {
          title: subjTitle.trim(),
          browseCategory: subjCategory,
          subjectKind: subjKind,
          introduction: subjIntro,
        })
      : await learningAPI.createCmsSubject({
          title: subjTitle.trim(),
          browseCategory: subjCategory,
          subjectKind: subjKind,
          introduction: subjIntro,
          departmentCode: subjDept,
          semesterNumber: Number(subjSem),
          subjectCode: subjCode || 'CUSTOM',
          isElective: subjIsElective,
          courseGroup: subjIsElective ? 'PE1' : 'PC',
        });

    if (!res?.error) {
      toast({ title: editingSubjectId ? 'Subject Updated' : 'Subject Created' });
      setSubjectDialogOpen(false);
      setEditingSubjectId(null);
      setSubjTitle('');
      setSubjCode('');
      setSubjIntro('');
      await loadOverview();
      if (res.subjectId) setSelectedSubjectId(res.subjectId);
    } else {
      toast({ title: 'Error', description: res.message, variant: 'destructive' });
    }
  };

  const handleDeleteSubject = async () => {
    if (!deleteConfirmId) return;
    const res = await learningAPI.deleteCmsSubject(deleteConfirmId);
    if (!res?.error) {
      toast({ title: 'Subject Deleted' });
      setDeleteConfirmId(null);
      setSelectedSubjectId('');
      loadOverview();
    }
  };

  const handleAddUnit = async () => {
    if (!selectedSubjectId || !newUnitTitle.trim()) return;
    const res = await learningAPI.addCmsUnit(Number(selectedSubjectId), {
      unitNumber: Number(newUnitNum) || 1,
      title: newUnitTitle.trim(),
    });
    if (!res?.error) {
      toast({ title: 'Unit Added' });
      setNewUnitTitle('');
      loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
    } else {
      toast({ title: 'Failed', description: res.message, variant: 'destructive' });
    }
  };

  const handleAddTopic = async (unitId: number) => {
    const title = (newTopicTitleByUnit[unitId] || '').trim();
    if (!title) return;
    const res = await learningAPI.addCmsTopic(unitId, { title });
    if (!res?.error) {
      toast({ title: 'Topic Added' });
      setNewTopicTitleByUnit((p) => ({ ...p, [unitId]: '' }));
      loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
      if (res.topicId) setSelectedTopicId(res.topicId);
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
    toast({ title: 'Topic Order Updated' });
  };

  const handleAddSubtopic = async () => {
    if (!selectedTopicId || !newSubtopicTitle.trim()) return;
    const res = await learningAPI.addCmsSubtopic(Number(selectedTopicId), newSubtopicTitle.trim());
    if (!res?.error) {
      setNewSubtopicTitle('');
      loadTopicEditor(Number(selectedTopicId));
    }
  };

  const handleUploadMaterial = async () => {
    if (!selectedSubjectId || !matTitle.trim()) return;
    setUploadingMat(true);
    try {
      const fd = new FormData();
      fd.append('subjectId', String(selectedSubjectId));
      if (selectedTopicId) fd.append('topicId', String(selectedTopicId));
      fd.append('materialType', matType);
      fd.append('title', matTitle.trim());
      if (matExamYear.trim()) fd.append('examYear', matExamYear.trim());
      if (matUrl.trim()) fd.append('externalUrl', matUrl.trim());
      if (matFile) fd.append('file', matFile);

      const res = await learningAPI.uploadCmsMaterial(fd);
      if (!res?.error) {
        toast({ title: 'Material Uploaded' });
        setMatTitle('');
        setMatUrl('');
        setMatExamYear('');
        setMatFile(null);
        loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
      } else {
        toast({ title: 'Upload Failed', description: res.message, variant: 'destructive' });
      }
    } finally {
      setUploadingMat(false);
    }
  };

  const handleAddExample = async () => {
    if (!selectedTopicId || !exTitle.trim() || !exStatement.trim()) return;
    const res = await learningAPI.addCmsExample(Number(selectedTopicId), {
      exampleType: exCode.trim() ? 'code' : 'worked',
      title: exTitle.trim(),
      problemStatement: exStatement.trim(),
      codeLanguage: exCode.trim() ? exLang : undefined,
      codeSnippet: exCode.trim() || undefined,
      expectedOutput: exOutput.trim() || undefined,
    });
    if (!res?.error) {
      toast({ title: 'Example Added' });
      setExTitle('');
      setExStatement('');
      setExCode('');
      setExOutput('');
      loadTopicEditor(Number(selectedTopicId));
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
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      loadTopicEditor(Number(selectedTopicId));
    } else {
      toast({ title: 'Failed', description: res.message, variant: 'destructive' });
    }
  };

  const handleAddAssignment = async () => {
    if (!selectedSubjectId || !assignTitle.trim() || !assignDesc.trim()) return;
    const res = await learningAPI.addCmsAssignment({
      subjectId: Number(selectedSubjectId),
      topicId: selectedTopicId || undefined,
      title: assignTitle.trim(),
      description: assignDesc.trim(),
      difficulty: newQDifficulty,
      maxMarks: Number(assignMarks) || 10,
    });
    if (!res?.error) {
      toast({ title: 'Assignment Published' });
      setAssignTitle('');
      setAssignDesc('');
    }
  };

  const handleQueueDecision = async (topicId: number, action: 'publish' | 'reject') => {
    const res = await learningAPI.publishCmsTopic(topicId, action);
    if (!res?.error) {
      toast({ title: action === 'publish' ? 'Approved & Published' : 'Returned for Changes' });
      loadOverview();
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await learningAPI.downloadAnalyticsCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gnits-learning-analytics.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: 'Export Failed', variant: 'destructive' });
    }
  };

  const filteredSemesters = useMemo(() => {
    if (!yearFilter) return meta.semesters;
    return meta.semesters.filter((s) => String(s.yearNumber) === yearFilter);
  }, [meta.semesters, yearFilter]);

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ p: { xs: 1, md: 2 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5 }}>
              GNITS Learning Content CMS &amp; Analytics
            </Typography>
            <Typography variant="body2" color="text.secondary">
              10-Step Workflow: Department → Year → Semester → Subject → Units → Topics (Drag-and-Drop) → Subtopics → Materials → Questions → Publish.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Plus size={15} />}
              onClick={() => {
                setEditingSubjectId(null);
                setSubjTitle('');
                setSubjectDialogOpen(true);
              }}
            >
              Add Subject
            </Button>
          </Stack>
        </Stack>

        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab value="editor" label="10-Step Content Manager" />
          <Tab value="queue" label={`Faculty Review Queue (${reviewQueue.length})`} />
          <Tab value="analytics" label={`Student Progress & Export (${studentProgress.length})`} />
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
                    <Button size="small" variant="outlined" onClick={() => { setSelectedTopicId(item.topic_id); setTab('editor'); }}>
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
        ) : tab === 'analytics' ? (
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Student Learning Progress &amp; Engagement
              </Typography>
              <Button variant="contained" size="small" startIcon={<Download size={15} />} onClick={handleExportCsv}>
                Export Analytics CSV
              </Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>Roll Number</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Dept / Year</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Subjects</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Read / Mastered</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Avg Assessment</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Minutes</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {studentProgress.map((sp) => (
                    <TableRow key={sp.studentRoll} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{sp.studentRoll}</TableCell>
                      <TableCell>{sp.fullName || '—'}</TableCell>
                      <TableCell>{sp.department || '—'} {sp.year ? `Y${sp.year}` : ''}</TableCell>
                      <TableCell>{sp.subjectsStarted}</TableCell>
                      <TableCell>{sp.topicsRead} / {sp.topicsMastered}</TableCell>
                      <TableCell>{sp.avgAssessmentPct != null ? `${sp.avgAssessmentPct}%` : '—'}</TableCell>
                      <TableCell>{Math.round(Number(sp.totalTimeSpentSec || 0) / 60)}m</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        ) : (
          <>
            {/* Steps 1-4: Dept -> Year -> Semester -> Subject */}
            <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 2, mb: 2.5 }}>
              <Grid container spacing={1.5} alignItems="center">
                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel>1. Department</InputLabel>
                    <Select value={deptFilter} label="1. Department" onChange={(e) => setDeptFilter(e.target.value)}>
                      <MenuItem value="ALL">All Depts</MenuItem>
                      {meta.departments.map((d) => (
                        <MenuItem key={d.code} value={d.code}>{d.code}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                  <FormControl fullWidth size="small">
                    <InputLabel>2. Year</InputLabel>
                    <Select value={yearFilter} label="2. Year" onChange={(e) => { setYearFilter(e.target.value); setSemFilter(''); }}>
                      <MenuItem value="">All Years</MenuItem>
                      {meta.academicYears.map((y) => (
                        <MenuItem key={y.yearNumber} value={String(y.yearNumber)}>{y.romanLabel}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={2.5}>
                  <FormControl fullWidth size="small">
                    <InputLabel>3. Semester</InputLabel>
                    <Select value={semFilter} label="3. Semester" onChange={(e) => setSemFilter(e.target.value)}>
                      <MenuItem value="">All Semesters</MenuItem>
                      {filteredSemesters.map((s) => (
                        <MenuItem key={s.semesterNumber} value={String(s.semesterNumber)}>{s.label}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <FormControl fullWidth size="small">
                    <InputLabel>4. Subject ({filteredSubjects.length})</InputLabel>
                    <Select value={selectedSubjectId} label={`4. Subject (${filteredSubjects.length})`} onChange={(e) => setSelectedSubjectId(Number(e.target.value))}>
                      {filteredSubjects.map((s) => (
                        <MenuItem key={s.id} value={s.id}>{s.title}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={1.5}>
                  {selectedSubjectId && (
                    <Stack direction="row" spacing={0.5}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          const s = allSubjects.find((x) => x.id === selectedSubjectId);
                          if (!s) return;
                          setEditingSubjectId(s.id);
                          setSubjTitle(s.title);
                          setSubjCategory(s.browse_category);
                          setSubjKind(s.subject_kind);
                          setSubjectDialogOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <IconButton size="small" color="error" onClick={() => setDeleteConfirmId(Number(selectedSubjectId))} aria-label="Delete Subject">
                        <Trash2 size={15} />
                      </IconButton>
                    </Stack>
                  )}
                </Grid>
              </Grid>
            </Paper>

            <Grid container spacing={2.5}>
              {/* Steps 5-7: Units, Topics (Drag-and-Drop) & Subtopics */}
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>
                    5. Add Unit
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <TextField size="small" label="Unit #" value={newUnitNum} onChange={(e) => setNewUnitNum(e.target.value)} sx={{ width: 80 }} />
                    <TextField size="small" fullWidth label="Unit Title" value={newUnitTitle} onChange={(e) => setNewUnitTitle(e.target.value)} />
                    <Button size="small" variant="contained" onClick={handleAddUnit}><Plus size={15} /></Button>
                  </Stack>
                </Paper>

                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
                    6. Units &amp; Topics (Drag to Reorder)
                  </Typography>
                  <Stack spacing={1.5} sx={{ maxHeight: 540, overflowY: 'auto' }}>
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
                              onClick={() => setSelectedTopicId(t.id)}
                              sx={{
                                p: 0.75,
                                borderRadius: 1,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.75,
                                border: '1px solid',
                                borderColor: selectedTopicId === t.id ? 'primary.main' : 'divider',
                                bgcolor: selectedTopicId === t.id ? 'action.selected' : 'transparent',
                              }}
                            >
                              <GripVertical size={13} />
                              <Typography variant="caption" sx={{ flex: 1, fontWeight: selectedTopicId === t.id ? 800 : 500 }}>
                                {t.title} {t.has_full_content ? '✓' : ''}
                              </Typography>
                              <Chip size="small" label={t.publish_status} variant="outlined" sx={{ height: 18, fontSize: '0.62rem' }} />
                            </Box>
                          ))}
                        </Stack>
                        <Stack direction="row" spacing={0.5}>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder="New topic title..."
                            value={newTopicTitleByUnit[unit.id] || ''}
                            onChange={(e) => setNewTopicTitleByUnit((p) => ({ ...p, [unit.id]: e.target.value }))}
                          />
                          <Button size="small" variant="outlined" onClick={() => handleAddTopic(unit.id)}>Add</Button>
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>

                  {selectedTopicId && (
                    <Box sx={{ mt: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                      <Typography variant="caption" sx={{ fontWeight: 800, display: 'block', mb: 0.75 }}>
                        7. Subtopics ({(topicData?.subtopics || []).length})
                      </Typography>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                        {(topicData?.subtopics || []).map((st: any) => (
                          <Chip
                            key={st.id}
                            size="small"
                            label={st.title}
                            onDelete={async () => {
                              await learningAPI.deleteCmsSubtopic(st.id);
                              loadTopicEditor(Number(selectedTopicId));
                            }}
                          />
                        ))}
                      </Stack>
                      <Stack direction="row" spacing={0.5}>
                        <TextField size="small" fullWidth placeholder="Add subtopic..." value={newSubtopicTitle} onChange={(e) => setNewSubtopicTitle(e.target.value)} />
                        <Button size="small" variant="outlined" onClick={handleAddSubtopic}>Add</Button>
                      </Stack>
                    </Box>
                  )}
                </Paper>
              </Grid>

              {/* Steps 8-10: Content, Materials, Examples, Questions & Publish */}
              <Grid item xs={12} md={8}>
                <Tabs value={editorSubTab} onChange={(_, v) => setEditorSubTab(v)} sx={{ mb: 2 }}>
                  <Tab value="content" label="Tutorial & Publish (Step 10)" />
                  <Tab value="materials" label={`PDFs / PPTs / Videos (${materials.length})`} />
                  <Tab value="examples" label={`Code Examples (${(topicData?.examples || []).length})`} />
                  <Tab value="questions" label={`MCQs & Assignments (${(topicData?.questions || []).length})`} />
                </Tabs>

                {editorSubTab === 'content' && (
                  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        {topicData?.topic?.title || 'Select a Topic'}
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <Button size="small" variant="outlined" startIcon={<Eye size={14} />} disabled={!selectedTopicId} onClick={() => setPreviewOpen(true)}>
                          Preview
                        </Button>
                        {topicData?.topic && (
                          <Button
                            size="small"
                            variant="outlined"
                            color={topicData.topic.publish_status === 'published' ? 'warning' : 'success'}
                            onClick={async () => {
                              const next = topicData.topic.publish_status === 'published' ? 'draft' : 'published';
                              await learningAPI.updateCmsTopicMeta(topicData.topic.id, { publishStatus: next });
                              loadTopicEditor(topicData.topic.id);
                              loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
                            }}
                          >
                            {topicData.topic.publish_status === 'published' ? 'Unpublish' : 'Publish Topic'}
                          </Button>
                        )}
                      </Stack>
                    </Stack>

                    <Stack spacing={2}>
                      <TextField label="Introduction" multiline rows={2} fullWidth value={intro} onChange={(e) => setIntro(e.target.value)} />
                      <TextField label="Learning Objectives (one per line)" multiline rows={2} fullWidth value={objectivesText} onChange={(e) => setObjectivesText(e.target.value)} />
                      <TextField label="Detailed Technical Explanation" multiline rows={5} fullWidth value={detailed} onChange={(e) => setDetailed(e.target.value)} />
                      <TextField label="Step-by-Step Walkthrough" multiline rows={3} fullWidth value={stepByStep} onChange={(e) => setStepByStep(e.target.value)} />
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <TextField label="Advantages (one per line)" multiline rows={3} fullWidth value={advantagesText} onChange={(e) => setAdvantagesText(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField label="Disadvantages (one per line)" multiline rows={3} fullWidth value={disadvantagesText} onChange={(e) => setDisadvantagesText(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField label="Important Exam Questions (one per line)" multiline rows={3} fullWidth value={importantExamQsText} onChange={(e) => setImportantExamQsText(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField label="Previous Exam Questions (one per line)" multiline rows={3} fullWidth value={previousExamQsText} onChange={(e) => setPreviousExamQsText(e.target.value)} />
                        </Grid>
                      </Grid>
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
                )}

                {editorSubTab === 'materials' && (
                  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                      8. Upload Notes, PDFs, PPTs, Images, Videos &amp; Previous Papers
                    </Typography>
                    <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
                      <Grid item xs={12} sm={4}>
                        <FormControl fullWidth size="small">
                          <InputLabel>Material Type</InputLabel>
                          <Select value={matType} label="Material Type" onChange={(e) => setMatType(e.target.value)}>
                            <MenuItem value="pdf">PDF Notes</MenuItem>
                            <MenuItem value="ppt">PPT Slides</MenuItem>
                            <MenuItem value="notes">Study Notes</MenuItem>
                            <MenuItem value="image">Diagram / Image</MenuItem>
                            <MenuItem value="video">Video Link</MenuItem>
                            <MenuItem value="previous_paper">Previous Question Paper</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={12} sm={5}>
                        <TextField size="small" fullWidth label="Material Title" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} />
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        <TextField size="small" fullWidth label="Exam Year (optional)" placeholder="e.g. 2025" value={matExamYear} onChange={(e) => setMatExamYear(e.target.value)} />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField size="small" fullWidth label="Video / External URL (optional if uploading file)" value={matUrl} onChange={(e) => setMatUrl(e.target.value)} />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <Button variant="outlined" component="label" fullWidth startIcon={<FileUp size={15} />} sx={{ height: 40, textTransform: 'none' }}>
                          {matFile ? matFile.name : 'Choose File (PDF/PPT/Image)'}
                          <input type="file" hidden onChange={(e) => setMatFile(e.target.files?.[0] || null)} />
                        </Button>
                      </Grid>
                      <Grid item xs={12} sx={{ textAlign: 'right' }}>
                        <Button variant="contained" disabled={uploadingMat || !selectedSubjectId || !matTitle.trim()} onClick={handleUploadMaterial}>
                          {uploadingMat ? 'Uploading...' : 'Upload & Publish Material'}
                        </Button>
                      </Grid>
                    </Grid>

                    <Divider sx={{ my: 2 }} />
                    <Stack spacing={1}>
                      {materials.map((m) => (
                        <Paper key={m.id} variant="outlined" sx={{ p: 1.25, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{m.title}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {m.material_type.toUpperCase()} • {m.file_name || m.external_url} • {m.is_published ? 'Published' : 'Draft'}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={1}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={async () => {
                                await learningAPI.publishCmsMaterial(m.id, !m.is_published);
                                loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
                              }}
                            >
                              {m.is_published ? 'Unpublish' : 'Publish'}
                            </Button>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={async () => {
                                await learningAPI.deleteCmsMaterial(m.id);
                                loadSubjectUnitsAndMaterials(Number(selectedSubjectId));
                              }}
                            >
                              <Trash2 size={15} />
                            </IconButton>
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  </Paper>
                )}

                {editorSubTab === 'examples' && (
                  <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                      Add Worked / Code Example to Topic
                    </Typography>
                    <Stack spacing={1.5} sx={{ mb: 2.5 }}>
                      <TextField size="small" fullWidth label="Example Title" value={exTitle} onChange={(e) => setExTitle(e.target.value)} />
                      <TextField size="small" fullWidth multiline rows={2} label="Problem Statement" value={exStatement} onChange={(e) => setExStatement(e.target.value)} />
                      <Stack direction="row" spacing={1.5}>
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                          <InputLabel>Language</InputLabel>
                          <Select value={exLang} label="Language" onChange={(e) => setExLang(e.target.value)}>
                            <MenuItem value="python">Python</MenuItem>
                            <MenuItem value="c">C</MenuItem>
                            <MenuItem value="cpp">C++</MenuItem>
                            <MenuItem value="java">Java</MenuItem>
                            <MenuItem value="sql">SQL</MenuItem>
                          </Select>
                        </FormControl>
                        <TextField size="small" fullWidth label="Expected Output" value={exOutput} onChange={(e) => setExOutput(e.target.value)} />
                      </Stack>
                      <TextField size="small" fullWidth multiline rows={4} label="Code Snippet (optional)" value={exCode} onChange={(e) => setExCode(e.target.value)} />
                      <Button variant="contained" disabled={!selectedTopicId || !exTitle.trim()} onClick={handleAddExample} sx={{ alignSelf: 'flex-end' }}>
                        Add Example
                      </Button>
                    </Stack>
                    <Stack spacing={1}>
                      {(topicData?.examples || []).map((ex: any) => (
                        <Paper key={ex.id} variant="outlined" sx={{ p: 1.25, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{ex.title} ({ex.code_language || ex.example_type})</Typography>
                          <IconButton size="small" color="error" onClick={async () => { await learningAPI.deleteCmsExample(ex.id); loadTopicEditor(Number(selectedTopicId)); }}>
                            <Trash2 size={15} />
                          </IconButton>
                        </Paper>
                      ))}
                    </Stack>
                  </Paper>
                )}

                {editorSubTab === 'questions' && (
                  <Stack spacing={2.5}>
                    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                        9. Add Practice / Exam / Interview Question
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
                              <MenuItem value="Beginner">Beginner</MenuItem>
                              <MenuItem value="Easy">Easy</MenuItem>
                              <MenuItem value="Medium">Medium</MenuItem>
                              <MenuItem value="Hard">Hard</MenuItem>
                              <MenuItem value="Advanced">Advanced</MenuItem>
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
                          <Button variant="contained" startIcon={<Plus size={15} />} disabled={!selectedTopicId || !newQText.trim()} onClick={handleAddQuestion}>
                            Add Question to Topic
                          </Button>
                        </Grid>
                      </Grid>
                    </Paper>

                    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                        Add Assignment
                      </Typography>
                      <Stack spacing={1.5}>
                        <Stack direction="row" spacing={1.5}>
                          <TextField size="small" fullWidth label="Assignment Title" value={assignTitle} onChange={(e) => setAssignTitle(e.target.value)} />
                          <TextField size="small" label="Max Marks" value={assignMarks} onChange={(e) => setAssignMarks(e.target.value)} sx={{ width: 120 }} />
                        </Stack>
                        <TextField size="small" fullWidth multiline rows={2} label="Assignment Instructions" value={assignDesc} onChange={(e) => setAssignDesc(e.target.value)} />
                        <Button variant="outlined" disabled={!selectedSubjectId || !assignTitle.trim()} onClick={handleAddAssignment} sx={{ alignSelf: 'flex-end' }}>
                          Publish Assignment
                        </Button>
                      </Stack>
                    </Paper>
                  </Stack>
                )}
              </Grid>
            </Grid>
          </>
        )}
      </Box>

      {/* Add / Edit Subject Modal */}
      <Dialog open={subjectDialogOpen} onClose={() => setSubjectDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>{editingSubjectId ? 'Edit Subject' : 'Add New Subject'}</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField size="small" fullWidth label="Subject Title" value={subjTitle} onChange={(e) => setSubjTitle(e.target.value)} />
            <Stack direction="row" spacing={1.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Domain Category</InputLabel>
                <Select value={subjCategory} label="Domain Category" onChange={(e) => setSubjCategory(e.target.value)}>
                  <MenuItem value="Computer Science">Computer Science</MenuItem>
                  <MenuItem value="Programming">Programming</MenuItem>
                  <MenuItem value="AI & Data Science">AI &amp; Data Science</MenuItem>
                  <MenuItem value="Mathematics & Engineering">Mathematics &amp; Engineering</MenuItem>
                  <MenuItem value="Laboratory Learning">Laboratory Learning</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>Kind</InputLabel>
                <Select value={subjKind} label="Kind" onChange={(e) => setSubjKind(e.target.value)}>
                  <MenuItem value="theory">Theory</MenuItem>
                  <MenuItem value="lab">Laboratory</MenuItem>
                  <MenuItem value="project">Project</MenuItem>
                  <MenuItem value="seminar">Seminar</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            {!editingSubjectId && (
              <>
                <Stack direction="row" spacing={1.5}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Department</InputLabel>
                    <Select value={subjDept} label="Department" onChange={(e) => setSubjDept(e.target.value)}>
                      <MenuItem value="CSE">CSE</MenuItem>
                      <MenuItem value="CSD">CSD</MenuItem>
                      <MenuItem value="CSM">CSM</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel>Semester</InputLabel>
                    <Select value={subjSem} label="Semester" onChange={(e) => setSubjSem(e.target.value)}>
                      {meta.semesters.map((s) => (
                        <MenuItem key={s.semesterNumber} value={String(s.semesterNumber)}>{s.label}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField size="small" label="Subject Code" value={subjCode} onChange={(e) => setSubjCode(e.target.value)} />
                </Stack>
                <FormControlLabel
                  control={<Switch checked={subjIsElective} onChange={(e) => setSubjIsElective(e.target.checked)} />}
                  label="Elective Subject (PE / OE)"
                />
              </>
            )}
            <TextField size="small" fullWidth multiline rows={2} label="Introduction / Description" value={subjIntro} onChange={(e) => setSubjIntro(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSubjectDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveSubject}>Save Subject</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={Boolean(deleteConfirmId)} onClose={() => setDeleteConfirmId(null)}>
        <DialogTitle sx={{ fontWeight: 800 }}>Confirm Delete Subject</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to permanently delete this subject and all its units, topics, and materials?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmId(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDeleteSubject}>Delete Subject</Button>
        </DialogActions>
      </Dialog>

      {/* Topic Preview Modal */}
      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Topic Preview: {topicData?.topic?.title}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body1" sx={{ mb: 2 }}>{intro}</Typography>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Detailed Explanation</Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mb: 2 }}>{detailed}</Typography>
          {stepByStep && (
            <>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Step-by-Step</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{stepByStep}</Typography>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewOpen(false)}>Close Preview</Button>
        </DialogActions>
      </Dialog>
    </AdminLayout>
  );
}
