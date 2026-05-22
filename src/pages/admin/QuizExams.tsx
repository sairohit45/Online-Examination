import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Card, Typography, CircularProgress, TextField, MenuItem,
  FormControl, InputLabel, Select, IconButton, LinearProgress,
  InputBase, Divider, Switch, FormControlLabel, Tooltip
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, UploadFile as UploadIcon,
  Search as SearchIcon, Save as SaveIcon, PowerSettingsNew as PowerIcon,
  Shuffle as ShuffleIcon, Visibility as VisibilityIcon
} from '@mui/icons-material';
import { useAdmin } from '@/context/AdminContext';
import { adminAPI } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLookupData, useLookupSubjects } from '@/hooks/use-lookup-data';
import AdminLayout from '@/components/layouts/AdminLayout';

import mammoth from 'mammoth';
import { ImageUpload } from '@/components/ImageUpload';

export default function QuizExams() {
  const navigate = useNavigate();
  const { logout, isAuthenticated } = useAdmin();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { departments, years, semesters, sections } = useLookupData();

  const [loading, setLoading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [hasSearched, setHasSearched] = useState(false); // tracks if Apply was ever clicked

  // Step 1: Exam Data
  const [examConf, setExamConf] = useState({
    date: '', dept: '', sec: 'ALL', year: '', sem: '', subj: '',
    timeLimit: 60, questionCount: '' as string | number, isVisible: false, shuffle: false, showPrev: true
  });
  const [showEditor, setShowEditor] = useState(false);
  const { subjects } = useLookupSubjects(examConf.dept, examConf.year || '1', examConf.sem);

  // Step 2: Question Data List
  const [questions, setQuestions] = useState<any[]>([]);

  useEffect(() => {
    if (!isAuthenticated) navigate('/admin');
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (examConf.subj) {
      try {
        const savedMap = localStorage.getItem(`quiz_config_${examConf.subj}`);
        if (savedMap) {
          const parsed = JSON.parse(savedMap);
          setExamConf(prev => ({ ...prev, shuffle: !!parsed.shuffle, showPrev: parsed.showPrev !== false }));
        }
      } catch (e) { }
    }
  }, [examConf.subj]);

  // Reset subject when dept/year/sem changes to fix subject loading
  useEffect(() => {
    setExamConf(prev => ({ ...prev, subj: '' }));
    setShowEditor(false);
    setHasSearched(false);
  }, [examConf.dept, examConf.year, examConf.sem]);

  const loadExistingQuestions = async () => {
    setLoading(true);
    try {
      const data = await adminAPI.getQuestions();
      if (Array.isArray(data)) {
        const scopedQs = data.filter(q => {
          if (q.subject !== examConf.subj) return false;
          if (!q.exam_date) return false;
          try {
            const qDate = new Date(q.exam_date).toISOString().split('T')[0];
            return qDate === examConf.date;
          } catch (e) { return false; }
        });

        if (scopedQs.length > 0) {
          setQuestions(scopedQs.map(q => ({
            id: q.id,
            q: q.question,
            optA: q.option_a, optB: q.option_b, optC: q.option_c, optD: q.option_d,
            correct: q.correct_option,
            imageUrl: q.image_url || ''
          })));
        } else {
          // No existing questions — set empty so the "no data" state shows
          setQuestions([]);
        }
      }
    } catch (err) {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!examConf.date || !examConf.dept || !examConf.year || !examConf.sem || !examConf.subj) {
      return toast({ title: 'Missing Details', description: 'Please fill all fields including Date before searching.', variant: 'destructive' });
    }
    await loadExistingQuestions();
    setShowEditor(true);
  };

  const handleAddQuestionSlot = () => {
    setQuestions([...questions, { id: Date.now(), q: '', optA: '', optB: '', optC: '', optD: '', correct: 'A', imageUrl: '' }]);
  };

  const handleRemoveQuestion = async (id: number) => {
    if (questions.length <= 1) return toast({ title: 'Cannot Delete', description: 'Exam must have at least one question.', variant: 'destructive' });

    if (id < 1000000000000) {
      try {
        await adminAPI.deleteQuestion(id);
      } catch (e) { }
    }
    setQuestions(questions.filter(q => q.id !== id));
  };

  const updateQuestionState = (id: number, field: string, value: string) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, [field]: value } : q));
  };

  const handleWordUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.doc') && !file.name.toLowerCase().endsWith('.docx')) {
      return toast({ title: 'Invalid File', description: 'Please upload a .doc or .docx file', variant: 'destructive' });
    }

    setIsParsing(true);
    toast({ title: 'Importing Questions', description: 'Extracting data from Word Document...' });

    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value;

      if (!text.trim()) {
        throw new Error('Word document appears to be empty.');
      }

      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      let extracted: any[] = [];
      let currentQ: any = null;
      let lastOption = '';

      lines.forEach(line => {
        if (/^(Q\d+[\.\):]|\d+Q[\.\):]|\d+[\.\)])\s*/i.test(line)) {
          if (currentQ) extracted.push(currentQ);
          currentQ = {
            id: Date.now() + Math.random(),
            q: line.replace(/^(Q\d+[\.\):]|\d+Q[\.\):]|\d+[\.\)])\s*/i, '').trim(),
            optA: '', optB: '', optC: '', optD: '',
            correct: 'A',
            imageUrl: ''
          };
          lastOption = '';
        }
        else if (currentQ && /^[A-Da-d][\.\):\s]/i.test(line)) {
          const choice = line[0].toUpperCase();
          const content = line.replace(/^[A-Da-d][\.\):\s]\s*/i, '').trim();
          if (choice === 'A') { currentQ.optA = content; lastOption = 'A'; }
          else if (choice === 'B') { currentQ.optB = content; lastOption = 'B'; }
          else if (choice === 'C') { currentQ.optC = content; lastOption = 'C'; }
          else if (choice === 'D') { currentQ.optD = content; lastOption = 'D'; }
        }
        else if (currentQ && /^(Answer|Ans|Correct)\s*[:=]\s*[A-D]/i.test(line)) {
          const match = line.match(/^(Answer|Ans|Correct)\s*[:=]\s*([A-D])/i);
          if (match) currentQ.correct = match[2].toUpperCase();
          lastOption = '';
        }
        else if (currentQ && !lastOption) {
          currentQ.q += ' ' + line;
        }
        else if (currentQ && lastOption) {
          if (lastOption === 'A') currentQ.optA += ' ' + line;
          else if (lastOption === 'B') currentQ.optB += ' ' + line;
          else if (lastOption === 'C') currentQ.optC += ' ' + line;
          else if (lastOption === 'D') currentQ.optD += ' ' + line;
        }
      });

      if (currentQ) extracted.push(currentQ);

      if (extracted.length === 0) {
        throw new Error('No questions found. Check your document formatting.');
      }

      const newQuestions = (() => {
        const prev = questions;
        if (prev.length === 1 && !prev[0].q && !prev[0].optA) return extracted;
        return [...prev, ...extracted];
      })();
      setQuestions(newQuestions);

      toast({ title: 'Saving Questions', description: `Extracted ${extracted.length} questions. Saving to database...` });

      if (!examConf.date || !examConf.dept || !examConf.sem || !examConf.subj) {
        toast({ title: 'Import Done (Not Saved)', description: `Extracted ${extracted.length} questions but exam filters are incomplete. Fill all fields and save manually.`, variant: 'destructive' });
      } else {
        let savedCount = 0;
        let failCount = 0;
        for (const qObj of extracted) {
          try {
            const resp = await adminAPI.addQuestion({
              department: examConf.dept, section: examConf.sec, year: examConf.year, semester: examConf.sem, subject: examConf.subj,
              question: qObj.q, optionA: qObj.optA, optionB: qObj.optB, optionC: qObj.optC, optionD: qObj.optD, correctOption: qObj.correct,
              imageUrl: qObj.imageUrl,
              examDate: examConf.date
            });
            if (resp && resp.insertId) {
              qObj.id = resp.insertId;
            }
            savedCount++;
          } catch (err) {
            failCount++;
          }
        }
        setQuestions([...newQuestions]);
        toast({
          title: 'Import & Save Complete',
          description: `${savedCount} questions saved to database${failCount > 0 ? `, ${failCount} failed` : ''}.`
        });
      }
    } catch (err: any) {
      toast({
        title: 'Import Failed',
        description: err.message || 'Failed to parse word document',
        variant: 'destructive'
      });
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAdvancedToggle = async (newState: boolean) => {
    if (!examConf.date || !examConf.dept || !examConf.year || !examConf.sem || !examConf.subj) {
      toast({ title: 'Missing Details', description: 'Filters must be completely filled.', variant: 'destructive' });
      return;
    }
    if (newState && (!examConf.timeLimit || examConf.timeLimit <= 0 || questions.length === 0)) {
      toast({ title: 'Validation Error', description: 'Time duration and at least one question are required to turn ON the exam.', variant: 'destructive' });
      return;
    }

    setExamConf(prev => ({ ...prev, isVisible: newState }));
    setLoading(true);
    try {
      if (newState) {
        await adminAPI.saveAdvancedExamConfig({
          department: examConf.dept,
          year: examConf.year,
          semester: examConf.sem,
          section: examConf.sec,
          subject: examConf.subj,
          duration: examConf.timeLimit,
          questionCount: questions.length,
          shuffle: examConf.shuffle,
          showPreviousScore: examConf.showPrev,
          is_active: true,
          examDate: examConf.date
        });
        toast({ title: 'Exam Active', description: 'Exam configuration saved and is now live.' });
      } else {
        await adminAPI.saveAdvancedExamConfig({
          department: examConf.dept,
          year: examConf.year,
          semester: examConf.sem,
          section: examConf.sec,
          subject: examConf.subj,
          duration: examConf.timeLimit,
          questionCount: questions.length,
          is_active: false,
          examDate: examConf.date
        });
        toast({ title: 'Exam Disabled', description: 'Exam is now inactive.' });
      }
      
      localStorage.setItem(`quiz_config_${examConf.subj}`, JSON.stringify({
        shuffle: examConf.shuffle,
        showPrev: examConf.showPrev
      }));
    } catch (err) {
      setExamConf(prev => ({ ...prev, isVisible: !newState })); // revert
      toast({ title: 'Error', description: 'Failed to update exam status.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!examConf.date || !examConf.dept || !examConf.subj) {
      return toast({ title: 'Missing Details', description: 'Cannot save config without subject and date.', variant: 'destructive' });
    }
    setLoading(true);
    try {
      await adminAPI.upsertExamConfig({
        department: examConf.dept,
        section: examConf.sec,
        year: examConf.year,
        semester: examConf.sem,
        subject: examConf.subj,
        timeLimit: examConf.timeLimit,
        isActive: examConf.isVisible,
        examDate: examConf.date
      });
      localStorage.setItem(`quiz_config_${examConf.subj}`, JSON.stringify({
        shuffle: examConf.shuffle,
        showPrev: examConf.showPrev
      }));
      toast({ title: 'Configuration Shared', description: 'Exam settings and time limits have been secured.' });
    } catch (err) {
      toast({ title: 'Error Saving Config', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveQuestion = async (qId: number) => {
    const qObj = questions.find(q => q.id === qId);
    if (!qObj || !qObj.q || !qObj.optA || !qObj.optB) {
      return toast({ title: 'Incomplete Question', description: 'Please fill out the question and at least two options.', variant: 'destructive' });
    }

    setLoading(true);
    try {
      const allQs = await adminAPI.getQuestions();
      const existing = Array.isArray(allQs) ? allQs.find(q => q.id === qId) : null;
      if (existing) {
        await adminAPI.deleteQuestion(qId);
      }

      const resp = await adminAPI.addQuestion({
        department: examConf.dept, section: examConf.sec, year: examConf.year, semester: examConf.sem, subject: examConf.subj,
        question: qObj.q, optionA: qObj.optA, optionB: qObj.optB, optionC: qObj.optC, optionD: qObj.optD, correctOption: qObj.correct,
        imageUrl: qObj.imageUrl,
        examDate: examConf.date
      });

      if (resp && resp.insertId) {
        setQuestions(prev => prev.map(q => q.id === qId ? { ...q, id: resp.insertId } : q));
      }

      toast({ title: 'Question Saved', description: 'Unit successfully committed to database.' });
    } catch (err) {
      toast({ title: 'Error Saving Question', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndNext = async (qId: number) => {
    await handleSaveQuestion(qId);
    handleAddQuestionSlot();
  };

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ mb: 4, mt: 1 }}>
        <Typography variant="h4" sx={{
          fontWeight: 900,
          letterSpacing: '-0.02em',
          background: 'linear-gradient(135deg, #6366f1 0%, #a5b4fc 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          mb: 0.5
        }}>
          Quiz Engineering Studio
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
          Orchestrate high-fidelity assessments through a streamlined workflow.
        </Typography>
      </Box>

      {/* COMPACT FILTERS ROW */}
      <Card className="glass" sx={{ p: 3, mb: 4, borderRadius: 4, border: '1px solid rgba(255,255,255,0.08)' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
          <TextField
            type="date"
            size="small"
            label="Date"
            InputLabelProps={{ shrink: true }}
            sx={{ flex: '1 1 150px' }}
            value={examConf.date}
            onChange={e => setExamConf({ ...examConf, date: e.target.value })}
          />
          <FormControl size="small" sx={{ flex: '1 1 150px' }}>
            <InputLabel>Dept</InputLabel>
            <Select value={examConf.dept} onChange={e => setExamConf({ ...examConf, dept: e.target.value })} label="Dept">
              {departments.map(d => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ flex: '1 1 120px' }}>
            <InputLabel>Year</InputLabel>
            <Select value={examConf.year} onChange={e => setExamConf({ ...examConf, year: e.target.value })} label="Year">
              {years.map(y => <MenuItem key={y.value} value={y.value}>{y.label}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ flex: '1 1 100px' }}>
            <InputLabel>Sem</InputLabel>
            <Select value={examConf.sem} onChange={e => setExamConf({ ...examConf, sem: e.target.value })} label="Sem">
              {semesters.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ flex: '1 1 120px' }}>
            <InputLabel>Section</InputLabel>
            <Select value={examConf.sec} onChange={e => setExamConf({ ...examConf, sec: e.target.value })} label="Section">
              <MenuItem value="ALL">Global</MenuItem>
              {sections.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ flex: '2 1 200px' }}>
            <InputLabel>Subject</InputLabel>
            <Select
              value={examConf.subj}
              onChange={e => setExamConf({ ...examConf, subj: e.target.value })}
              label="Subject"
              sx={{ borderRadius: '10px' }}
            >
              {subjects.length > 0
                ? subjects.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)
                : <MenuItem value="" disabled>No subjects</MenuItem>
              }
            </Select>
          </FormControl>

          <Button
            variant="contained"
            onClick={handleSearch}
            disabled={loading}
            sx={{
              borderRadius: '10px', px: 3, py: 1, fontWeight: 700, whiteSpace: 'nowrap',
              background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(99,102,241,0.25)',
              '&:hover': { background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)' }
            }}
          >
            {loading ? <CircularProgress size={20} color="inherit" /> : 'Apply'}
          </Button>
        </Box>
      </Card>

      {/* EXAM CONFIGURATION SECTION */}
      {showEditor && (
        <Card className="glass" sx={{ p: 3, mb: 4, borderRadius: 4, border: '1px solid rgba(255,255,255,0.08)' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
            {/* A. QUESTIONS COUNT */}
            <TextField
              type="number"
              size="small"
              label="Questions Count"
              sx={{ flex: '1 1 150px', '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'rgba(0,0,0,0.02)' } }}
              value={questions.length}
              disabled
            />

            {/* B. TIME DURATION */}
            <TextField
              type="number"
              size="small"
              label="Time Duration (minutes)"
              sx={{ flex: '1 1 150px', '& .MuiOutlinedInput-root': { borderRadius: '10px' } }}
              value={examConf.timeLimit}
              onChange={e => setExamConf({ ...examConf, timeLimit: Number(e.target.value) })}
              inputProps={{ min: 1 }}
            />

            {/* C. EXAM ON/OFF TOGGLE */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: '1 1 auto' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>Exam Status:</Typography>
              <Box
                onClick={() => handleAdvancedToggle(!examConf.isVisible)}
                sx={{
                  width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                  bgcolor: examConf.isVisible ? '#10B981' : '#EF4444',
                  transition: 'background-color 0.3s ease',
                }}
              >
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examConf.isVisible ? 'left' : 'right', px: 1 }}>
                  {examConf.isVisible ? 'ON' : 'OFF'}
                </Typography>
                <Box sx={{
                  width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                  position: 'absolute', top: 4,
                  left: examConf.isVisible ? 'calc(100% - 32px)' : 4,
                  transition: 'left 0.3s ease',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }} />
              </Box>
            </Box>

            {/* D. SHUFFLE QUESTIONS TOGGLE */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: '1 1 auto' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>Shuffle Questions:</Typography>
              <Box
                onClick={() => setExamConf({ ...examConf, shuffle: !examConf.shuffle })}
                sx={{
                  width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                  bgcolor: examConf.shuffle ? '#10B981' : '#EF4444',
                  transition: 'background-color 0.3s ease',
                }}
              >
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examConf.shuffle ? 'left' : 'right', px: 1 }}>
                  {examConf.shuffle ? 'ON' : 'OFF'}
                </Typography>
                <Box sx={{
                  width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                  position: 'absolute', top: 4,
                  left: examConf.shuffle ? 'calc(100% - 32px)' : 4,
                  transition: 'left 0.3s ease',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }} />
              </Box>
            </Box>

            {/* E. SHOW PREVIOUS SCORE TOGGLE */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: '1 1 auto' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>Show Previous Score:</Typography>
              <Box
                onClick={() => setExamConf({ ...examConf, showPrev: !examConf.showPrev })}
                sx={{
                  width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                  bgcolor: examConf.showPrev ? '#10B981' : '#EF4444',
                  transition: 'background-color 0.3s ease',
                }}
              >
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examConf.showPrev ? 'left' : 'right', px: 1 }}>
                  {examConf.showPrev ? 'ON' : 'OFF'}
                </Typography>
                <Box sx={{
                  width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                  position: 'absolute', top: 4,
                  left: examConf.showPrev ? 'calc(100% - 32px)' : 4,
                  transition: 'left 0.3s ease',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }} />
              </Box>
            </Box>
          </Box>
        </Card>
      )}

      {/* QUESTIONS & CONFIG EDITOR (Only visible after Search) */}
      {showEditor && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
            <Box>
              <input type="file" ref={fileInputRef} accept=".doc,.docx" style={{ display: 'none' }} onChange={handleWordUpload} />
              <Button
                variant="outlined"
                startIcon={<UploadIcon />}
                onClick={() => fileInputRef.current?.click()}
                disabled={isParsing}
                sx={{
                  borderRadius: '10px',
                  fontWeight: 700,
                  px: 3,
                  borderColor: 'var(--border-subtle)',
                  color: 'text.primary',
                  bgcolor: 'background.paper',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.03)', borderColor: 'text.secondary' }
                }}
              >
                Import from Word (.docx)
              </Button>
            </Box>
          </Box>

          {isParsing && <LinearProgress sx={{ mb: 3, borderRadius: '4px' }} color="primary" />}

          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2, color: 'text.primary' }}>
            Question List
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {questions.map((qObj, index) => (
              <Card
                key={qObj.id}
                sx={{
                  p: 0,
                  borderRadius: '16px',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: (t) => t.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.25)' : '0 2px 12px rgba(0,0,0,0.06)',
                  bgcolor: 'background.paper',
                  overflow: 'hidden'
                }}
              >
                <Box sx={{ p: 3, borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'rgba(0,0,0,0.015)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '8px',
                      bgcolor: 'rgba(99, 102, 241, 0.1)',
                      color: 'primary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '0.9rem'
                    }}>
                      {index + 1}
                    </Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      Question Unit
                    </Typography>
                  </Box>
                  <IconButton
                    onClick={() => handleRemoveQuestion(qObj.id)}
                    size="small"
                    sx={{ color: 'text.secondary', '&:hover': { color: '#EF4444', bgcolor: 'rgba(239,68,68,0.1)' } }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>

                <Box sx={{ p: 3 }}>
                  <TextField
                    fullWidth
                    minRows={2}
                    multiline
                    label="Question Text"
                    placeholder="Enter the main question text here..."
                    sx={{ mb: 3, '& .MuiOutlinedInput-root': { borderRadius: '12px' } }}
                    value={qObj.q}
                    onChange={e => updateQuestionState(qObj.id, 'q', e.target.value)}
                  />

                  <Box sx={{ mb: 4 }}>
                    <ImageUpload
                      value={qObj.imageUrl}
                      onChange={(url) => updateQuestionState(qObj.id, 'imageUrl', url || '')}
                      label="Question Image (Optional)"
                    />
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3, mb: 4 }}>
                    {[
                      { label: 'Option A', field: 'optA' },
                      { label: 'Option B', field: 'optB' },
                      { label: 'Option C', field: 'optC' },
                      { label: 'Option D', field: 'optD' },
                    ].map((opt) => (
                      <TextField
                        key={opt.field}
                        fullWidth
                        size="small"
                        label={opt.label}
                        value={qObj[opt.field as keyof typeof qObj]}
                        onChange={e => updateQuestionState(qObj.id, opt.field, e.target.value)}
                        InputProps={{
                          sx: { borderRadius: '10px' }
                        }}
                      />
                    ))}
                  </Box>

                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 3, p: 2, borderRadius: '12px', bgcolor: 'rgba(0,0,0,0.02)', border: '1px solid var(--border-subtle)' }}>
                    <FormControl size="small" sx={{ flex: '1 1 200px' }}>
                      <InputLabel sx={{ fontWeight: 600 }}>Correct Answer</InputLabel>
                      <Select
                        value={qObj.correct}
                        label="Correct Answer"
                        onChange={e => updateQuestionState(qObj.id, 'correct', e.target.value as string)}
                        sx={{ fontWeight: 600, borderRadius: '8px', bgcolor: 'background.paper' }}
                      >
                        <MenuItem value="A" sx={{ fontWeight: 600 }}>Option A</MenuItem>
                        <MenuItem value="B" sx={{ fontWeight: 600 }}>Option B</MenuItem>
                        <MenuItem value="C" sx={{ fontWeight: 600 }}>Option C</MenuItem>
                        <MenuItem value="D" sx={{ fontWeight: 600 }}>Option D</MenuItem>
                      </Select>
                    </FormControl>

                    <Box sx={{ display: 'flex', gap: 2, ml: 'auto' }}>
                      <Button
                        variant="outlined"
                        onClick={() => handleSaveQuestion(qObj.id)}
                        disabled={loading}
                        sx={{ borderRadius: '8px', fontWeight: 700, color: 'text.primary', borderColor: 'var(--border-subtle)' }}
                      >
                        Save
                      </Button>
                      <Button
                        variant="contained"
                        onClick={() => handleSaveAndNext(qObj.id)}
                        disabled={loading}
                        sx={{
                          borderRadius: '8px', fontWeight: 700, px: 3,
                          background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                          '&:hover': { background: 'linear-gradient(135deg, #059669 0%, #047857 100%)' }
                        }}
                      >
                        Save & Add Next
                      </Button>
                    </Box>
                  </Box>
                </Box>
              </Card>
            ))}
          </Box>

          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={handleAddQuestionSlot}
            sx={{
              mt: 3,
              mb: 8,
              py: 2,
              borderRadius: '16px',
              borderStyle: 'dashed',
              borderWidth: 2,
              fontWeight: 700,
              borderColor: 'var(--border-subtle)',
              color: 'text.secondary',
              bgcolor: 'background.paper',
              '&:hover': { borderWidth: 2, borderColor: 'primary.main', bgcolor: 'rgba(99, 102, 241, 0.02)', color: 'primary.main' }
            }}
            fullWidth
          >
            Add New Question
          </Button>
        </Box>
      )}
    </AdminLayout>
  );
}
