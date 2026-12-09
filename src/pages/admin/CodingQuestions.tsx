import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Card, Chip, Typography, CircularProgress, Table, TableBody, TableCell,
  TableHead, TableRow, Dialog, DialogTitle, DialogContent, TextField, MenuItem,
  FormControl, InputLabel, Select, IconButton, Grid
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Code as CodeIcon } from '@mui/icons-material';
import { useAdmin } from '@/context/AdminContext';
import { adminAPI, Question } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLookupData, useLookupSubjects } from '@/hooks/use-lookup-data';
import AdminLayout from '@/components/layouts/AdminLayout';
import QuestionForm, { getLangLabel } from '@/components/admin/QuestionForm';

interface ScenarioContextState {
  dept: string;
  sec: string;
  year: string;
  sem: string;
  subj: string;
  usageType: string;
  difficulty: string;
}

export default function CodingQuestions() {
  const navigate = useNavigate();
  const { logout, isAuthenticated } = useAdmin();
  const { toast } = useToast();
  const { departments, sections, years, semesters } = useLookupData();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const [contextData, setContextData] = useState<ScenarioContextState>({
    dept: '',
    sec: 'ALL',
    year: '1st Year',
    sem: 'I Sem',
    subj: '',
    usageType: 'practice',
    difficulty: 'Medium',
  });
  const [questionInitialData, setQuestionInitialData] = useState<any>(null);

  const { subjects } = useLookupSubjects(contextData.dept, contextData.year, contextData.sem);

  useEffect(() => {
    if (!isAuthenticated) navigate('/admin');
    else fetchQuestions();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!contextData.dept && departments.length > 0) {
      setContextData(prev => ({ ...prev, dept: departments[0].value }));
    }
  }, [departments, contextData.dept]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const data = await adminAPI.getQuestions();
      if (Array.isArray(data)) {
        const codeQs = data.filter(q => {
          try {
            const parsed = JSON.parse(q.question);
            return !!parsed.description || !!parsed.title;
          } catch {
            return false;
          }
        });
        setQuestions(codeQs);
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load coding scenarios.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (payloadString: string, rawFormData: any) => {
    if (!contextData.dept || !contextData.sec) {
      toast({ title: 'Validation Error', description: 'Please select Department and Section before saving.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    let finalQuestion = payloadString;
    try {
      const parsed = JSON.parse(payloadString);
      parsed.usageType = contextData.usageType || parsed.usageType || 'practice';
      parsed.difficulty = contextData.difficulty || parsed.difficulty || 'Medium';
      finalQuestion = JSON.stringify(parsed);
    } catch {
      // Preserve serialized payload when parsing is not applicable
    }

    const payload = {
      department: contextData.dept,
      section: contextData.sec || 'ALL',
      year: contextData.year || '1st Year',
      semester: contextData.sem || 'I Sem',
      subject: contextData.subj || rawFormData?.topic || 'Coding',
      question: finalQuestion,
      optionA: 'N/A',
      optionB: 'N/A',
      optionC: 'N/A',
      optionD: 'N/A',
      correctOption: 'A',
    };

    try {
      const res = editId
        ? await adminAPI.updateQuestion(editId, payload)
        : await adminAPI.addQuestion(payload);

      const isSuccess = res && !res.error && (Boolean(res.id) || (typeof res.message === 'string' && res.message.toLowerCase().includes('success')));
      if (!isSuccess) {
        throw new Error(res?.message || res?.error || 'Failed to push serialized logic.');
      }

      toast({ title: 'Success', description: `Coding scenario ${editId ? 'updated' : 'pushed'}.` });
      setOpenDialog(false);
      await fetchQuestions();
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to push serialized logic.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Permanently delete this coding scenario?')) return;
    try {
      const res = await adminAPI.deleteQuestion(id);
      if (res?.error) throw new Error(res.error);
      toast({ title: 'Deleted', description: 'Coding scenario removed.' });
      await fetchQuestions();
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Could not delete coding scenario.', variant: 'destructive' });
    }
  };

  const openEdit = (q: Question) => {
    setEditId(q.id);
    try {
      const parsed = JSON.parse(q.question);
      setContextData({
        dept: q.department || departments[0]?.value || '',
        sec: q.section || 'ALL',
        year: q.year || years[0]?.value || '1st Year',
        sem: q.semester || semesters[0]?.value || 'I Sem',
        subj: q.subject || '',
        usageType: parsed.usageType || 'practice',
        difficulty: parsed.difficulty || 'Medium',
      });
      setQuestionInitialData({
        topic: q.subject || parsed.topic || '',
        title: parsed.title || '',
        description: parsed.description || parsed.problemObj || '',
        inputFormat: parsed.inputFormat || parsed.inFormat || '',
        outputFormat: parsed.outputFormat || parsed.outFormat || '',
        cases: Array.isArray(parsed.cases) ? parsed.cases : (Array.isArray(parsed.testCases) ? parsed.testCases : undefined),
        hiddenCases: typeof parsed.hiddenCases === 'string' ? parsed.hiddenCases : (Array.isArray(parsed.hiddenCases) ? JSON.stringify(parsed.hiddenCases, null, 2) : ''),
        programmingLanguage: parsed.programmingLanguage || 'any',
      });
    } catch {
      setContextData({
        dept: q.department || departments[0]?.value || '',
        sec: q.section || 'ALL',
        year: q.year || years[0]?.value || '1st Year',
        sem: q.semester || semesters[0]?.value || 'I Sem',
        subj: q.subject || '',
        usageType: 'practice',
        difficulty: 'Medium',
      });
      setQuestionInitialData({ title: 'Parsing Error', description: q.question, programmingLanguage: 'any' });
    }
    setOpenDialog(true);
  };

  const openNew = () => {
    setEditId(null);
    setContextData({
      dept: departments[0]?.value || '',
      sec: 'ALL',
      year: years[0]?.value || '1st Year',
      sem: semesters[0]?.value || 'I Sem',
      subj: '',
      usageType: 'practice',
      difficulty: 'Medium',
    });
    setQuestionInitialData({ programmingLanguage: 'any' });
    setOpenDialog(true);
  };

  const parseMeta = (raw: string) => {
    try {
      const p = JSON.parse(raw);
      return {
        title: p.title || 'Untitled Scenario',
        lang: p.programmingLanguage || 'any',
        usage: p.usageType || 'practice',
      };
    } catch {
      return { title: 'Legacy Unformatted Scenario', lang: 'any', usage: 'practice' };
    }
  };

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Maintain Coding Scenarios</Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>Push complex multi-variable parameters using payload encapsulation mapping.</Typography>
        </Box>
        <Button variant="contained" color="secondary" startIcon={<CodeIcon />} onClick={openNew}>Build Scenario</Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
      ) : (
        <Card>
          <Table>
            <TableHead sx={{ bgcolor: 'background.default' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Coding Map Link</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Scenario Title Name</TableCell>
                <TableCell align="center" sx={{ fontWeight: 'bold' }}>Compiler Rules</TableCell>
                <TableCell align="center" sx={{ fontWeight: 'bold' }}>Controls</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {questions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                    No coding scenarios added yet. Click &quot;Build Scenario&quot; to add one.
                  </TableCell>
                </TableRow>
              ) : questions.map(q => {
                const meta = parseMeta(q.question);
                return (
                  <TableRow key={q.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{q.subject || 'Coding'}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {q.department} • {q.year} • Sec {q.section}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{meta.title}</TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={`${getLangLabel(meta.lang)} • ${meta.usage}`}
                        color={meta.usage === 'exam' ? 'warning' : 'secondary'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton size="small" color="primary" onClick={() => openEdit(q)}><EditIcon fontSize="small" /></IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDelete(q.id)}><DeleteIcon fontSize="small" /></IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Code Editor Serializer Modal */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editId ? 'Refine Coding Scenario' : 'Formulate Code Challenge Payload'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ mb: 3, p: 2, borderRadius: 2, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', textTransform: 'uppercase', display: 'block', mb: 1.5 }}>
              Academic Target &amp; Scenario Type
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Department *</InputLabel>
                  <Select
                    value={contextData.dept}
                    label="Department *"
                    onChange={e => setContextData(prev => ({ ...prev, dept: e.target.value, subj: '' }))}
                  >
                    {departments.map(d => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Year *</InputLabel>
                  <Select
                    value={contextData.year}
                    label="Year *"
                    onChange={e => setContextData(prev => ({ ...prev, year: e.target.value, subj: '' }))}
                  >
                    {years.map(y => <MenuItem key={y.value} value={y.value}>{y.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Semester *</InputLabel>
                  <Select
                    value={contextData.sem}
                    label="Semester *"
                    onChange={e => setContextData(prev => ({ ...prev, sem: e.target.value, subj: '' }))}
                  >
                    {semesters.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Section *</InputLabel>
                  <Select
                    value={contextData.sec}
                    label="Section *"
                    onChange={e => setContextData(prev => ({ ...prev, sec: e.target.value }))}
                  >
                    <MenuItem value="ALL">All Sections</MenuItem>
                    {sections.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} sm={4}>
                {subjects.length > 0 ? (
                  <FormControl fullWidth size="small">
                    <InputLabel>Subject (Optional)</InputLabel>
                    <Select
                      value={contextData.subj}
                      label="Subject (Optional)"
                      onChange={e => setContextData(prev => ({ ...prev, subj: e.target.value }))}
                    >
                      <MenuItem value="">Use Topic Name</MenuItem>
                      {subjects.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                    </Select>
                  </FormControl>
                ) : (
                  <TextField
                    fullWidth
                    size="small"
                    label="Subject (Optional)"
                    value={contextData.subj}
                    onChange={e => setContextData(prev => ({ ...prev, subj: e.target.value }))}
                    placeholder="Defaults to Topic"
                  />
                )}
              </Grid>
              <Grid item xs={6} sm={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Mode</InputLabel>
                  <Select
                    value={contextData.usageType}
                    label="Mode"
                    onChange={e => setContextData(prev => ({ ...prev, usageType: e.target.value }))}
                  >
                    <MenuItem value="practice">Practice</MenuItem>
                    <MenuItem value="exam">Exam</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} sm={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Difficulty</InputLabel>
                  <Select
                    value={contextData.difficulty}
                    label="Difficulty"
                    onChange={e => setContextData(prev => ({ ...prev, difficulty: e.target.value }))}
                  >
                    <MenuItem value="Easy">Easy</MenuItem>
                    <MenuItem value="Medium">Medium</MenuItem>
                    <MenuItem value="Hard">Hard</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>
          <QuestionForm
            initialData={questionInitialData}
            editId={editId}
            onSave={handleSave}
            onCancel={() => setOpenDialog(false)}
            isLoading={saving}
          />
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
