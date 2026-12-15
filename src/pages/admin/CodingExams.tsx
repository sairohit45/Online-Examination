import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, Button, Card, Typography, TextField, MenuItem, 
  FormControl, InputLabel, Select, IconButton, Switch, FormControlLabel,
  Grid, Chip, Fade, Divider, Paper, CircularProgress, LinearProgress,
  Radio, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { 
  Search as SearchIcon, Add as AddIcon, ArrowBack as BackIcon,
  Delete as DeleteIcon, Edit as EditIcon, PlayArrow as PlayIcon, 
  Shuffle as ShuffleIcon, AccessTime as TimeIcon, BarChart as BarChartIcon,
  UploadFile as UploadIcon, AssignmentInd as AssignmentIndIcon, Close as CloseIcon,
  Code as CodeIcon, Quiz as QuizIcon
} from '@mui/icons-material';
import { useAdmin } from '@/context/AdminContext';
import { adminAPI, Question } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLookupData } from '@/hooks/use-lookup-data';
import AdminLayout from '@/components/layouts/AdminLayout';
import QuestionForm, { ALL_LANG_OPTIONS, getLangLabel } from '@/components/admin/QuestionForm';
import { ImageUpload } from '@/components/ImageUpload';
import { parseAptitudeWordText, ParsedAptitudeQuestion } from '@/lib/aptitudeWordParser';
import mammoth from 'mammoth';

function normalizeExamDate(raw: unknown): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T00:00:00(\.000)?Z?$/.test(str)) return str.slice(0, 10);
  const dt = new Date(str);
  if (isNaN(dt.getTime())) return str.slice(0, 10);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normDept(v: unknown): string {
  return String(v || '').replace(/[\s()._-]/g, '').toUpperCase();
}

function normSection(v: unknown): string {
  return String(v || '').replace(/^section\s+/i, '').replace(/[\s()]/g, '').toUpperCase();
}

function isGlobalSection(v: unknown): boolean {
  const n = normSection(v);
  return n === 'ALL' || n === 'GLOBAL';
}

function formatSectionDisplay(v: unknown): string {
  return isGlobalSection(v) ? 'Global' : String(v || '');
}

function normYear(v: unknown): string {
  return String(v || '').toLowerCase().replace(/[\s()._-]/g, '').replace(/year|st|nd|rd|th/g, '');
}

function normSem(v: unknown): string {
  const c = String(v || '').toLowerCase().replace(/[\s()._-]/g, '').replace(/semester|sem/g, '');
  if (c === 'i' || c === '1') return '1';
  if (c === 'ii' || c === '2') return '2';
  return c;
}

function safeParseQuestion(raw: string): Record<string, any> {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function assertAdminApiSuccess(res: any, fallbackMessage: string) {
  const ok = res && !res.error && (Boolean(res.id) || (typeof res.message === 'string' && res.message.toLowerCase().includes('success')));
  if (!ok) {
    throw new Error(res?.message || res?.error || fallbackMessage);
  }
}

function isAptitudeQuestion(q?: any, parsedPayload?: Record<string, any>): boolean {
  const p = parsedPayload || (q ? safeParseQuestion(q.question) : {});
  if (p.kind === 'aptitude' || p.questionCategory === 'aptitude') return true;
  if (q?.question_type === 'fill_blank') return true;
  return false;
}

function createEmptyAptitudeDraft(type: 'mcq' | 'fill_blank' = 'mcq'): ParsedAptitudeQuestion {
  return {
    id: Date.now() + Math.random(),
    q: '',
    questionType: type,
    options: type === 'mcq' ? ['', '', '', ''] : [],
    correctIndex: 0,
    acceptedAnswers: type === 'fill_blank' ? [''] : [],
    imageUrl: '',
  };
}

function mapQuestionRowToAptitudeDraft(q: any, parsedPayload?: Record<string, any>): ParsedAptitudeQuestion {
  const p = parsedPayload || safeParseQuestion(q?.question || '{}');
  const qType: 'mcq' | 'fill_blank' =
    q?.question_type === 'fill_blank' || p.questionType === 'fill_blank' ? 'fill_blank' : 'mcq';

  let options: string[] = [];
  if (qType === 'mcq') {
    if (Array.isArray(q?.options) && q.options.length > 0) {
      options = q.options.map((v: any) => String(v ?? ''));
    } else if (Array.isArray(p.options) && p.options.length > 0) {
      options = p.options.map((v: any) => String(v ?? ''));
    } else {
      options = [q?.option_a, q?.option_b, q?.option_c, q?.option_d]
        .filter((v: any) => v != null && String(v).trim() !== '')
        .map((v: any) => String(v));
    }
    if (options.length < 2) options = ['', '', '', ''];
  }

  let correctIndex = q?.correct_answer_index;
  if (correctIndex == null && q?.correct_option) {
    const idx = 'ABCD'.indexOf(String(q.correct_option).toUpperCase());
    correctIndex = idx >= 0 ? idx : 0;
  }
  if (correctIndex == null || correctIndex < 0 || correctIndex >= options.length) {
    correctIndex = 0;
  }

  let acceptedAnswers: string[] = [];
  if (qType === 'fill_blank') {
    if (Array.isArray(q?.accepted_answers) && q.accepted_answers.length > 0) {
      acceptedAnswers = q.accepted_answers.map((v: any) => String(v ?? ''));
    } else if (Array.isArray(p.acceptedAnswers) && p.acceptedAnswers.length > 0) {
      acceptedAnswers = p.acceptedAnswers.map((v: any) => String(v ?? ''));
    } else {
      acceptedAnswers = [''];
    }
  }

  return {
    id: q?.id || Date.now(),
    q: p.description || p.questionText || p.title || '',
    questionType: qType,
    options,
    correctIndex,
    acceptedAnswers,
    imageUrl: q?.image_url || p.imageUrl || '',
  };
}

function buildPreservedQuestionColumns(q: any, parsedPayload: Record<string, any>) {
  if (!isAptitudeQuestion(q, parsedPayload)) {
    return {
      optionA: q.option_a || 'N/A',
      optionB: q.option_b || 'N/A',
      optionC: q.option_c || 'N/A',
      optionD: q.option_d || 'N/A',
      correctOption: q.correct_option || 'A',
    };
  }
  const draft = mapQuestionRowToAptitudeDraft(q, parsedPayload);
  return {
    questionType: draft.questionType,
    options: draft.questionType === 'mcq' ? draft.options : undefined,
    correctIndex: draft.questionType === 'mcq' ? draft.correctIndex : undefined,
    acceptedAnswers: draft.questionType === 'fill_blank' ? draft.acceptedAnswers : undefined,
    optionA: draft.questionType === 'mcq' ? (draft.options[0] || '') : '',
    optionB: draft.questionType === 'mcq' ? (draft.options[1] || '') : '',
    optionC: draft.questionType === 'mcq' ? (draft.options[2] || '') : '',
    optionD: draft.questionType === 'mcq' ? (draft.options[3] || '') : '',
    correctOption: draft.questionType === 'mcq' ? ('ABCD'[draft.correctIndex] || 'A') : undefined,
    imageUrl: draft.imageUrl || undefined,
  };
}

export default function CodingExams() {
  const navigate = useNavigate();
  const { logout, isAuthenticated } = useAdmin();
  const { toast } = useToast();
  
  // Lookups
  const { departments, years, semesters, sections } = useLookupData();

  // Multi-step wizard state
  const [step, setStep] = useState<1 | 2 | 3 | 4>(() => {
    const saved = localStorage.getItem('codingExam_step');
    return saved ? (parseInt(saved, 10) as any) : 1;
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const aptitudeFileInputRef = useRef<HTMLInputElement>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [step3Mode, setStep3Mode] = useState<'coding' | 'aptitude'>('coding');
  const [aptitudeTopic, setAptitudeTopic] = useState<string>('Aptitude');
  const [aptitudeDrafts, setAptitudeDrafts] = useState<ParsedAptitudeQuestion[]>([
    createEmptyAptitudeDraft('mcq'),
  ]);

  // Global Context & Settings
  const [examContext, setExamContext] = useState(() => {
    const saved = localStorage.getItem('codingExam_examContext');
    return saved ? JSON.parse(saved) : { date: '', dept: '', year: '', sem: '', sec: '', lang: '' };
  });

  useEffect(() => {
    localStorage.setItem('codingExam_step', step.toString());
  }, [step]);

  useEffect(() => {
    localStorage.setItem('codingExam_examContext', JSON.stringify(examContext));
  }, [examContext]);

  // Auto-search on mount if filters were already applied
  useEffect(() => {
    const savedStep = localStorage.getItem('codingExam_step');
    if (savedStep && savedStep !== '1') {
      const savedContext = localStorage.getItem('codingExam_examContext');
      if (savedContext) {
        const parsed = JSON.parse(savedContext);
        if (parsed.date && parsed.dept && parsed.year && parsed.sem && parsed.sec && parsed.lang) {
          const t = setTimeout(() => {
            handleSearch();
          }, 300);
          return () => clearTimeout(t);
        }
      }
    }
  }, []);
  const [examSettings, setExamSettings] = useState({ 
    isLive: false, 
    shuffleLogic: false, 
    timer: 60, 
    showPrev: true,
    enableCopyPaste: false,
    autoSubmitTabSwitch: false
  });

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  const step3InitialData = React.useMemo(() => {
    if (selectedQuestion) {
      return safeParseQuestion(selectedQuestion.question);
    }
    return { programmingLanguage: examContext.lang || 'any' };
  }, [selectedQuestion, examContext.lang]);

  // Student Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [autoAssignDialogOpen, setAutoAssignDialogOpen] = useState(false);
  const [autoAssignCodingCount, setAutoAssignCodingCount] = useState('1');
  const [autoAssignAptitudeCount, setAutoAssignAptitudeCount] = useState('1');
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [bulkAssignments, setBulkAssignments] = useState<Record<string, number[]>>({});

  const areFiltersFilled = 
    examContext.date && examContext.dept && examContext.year && examContext.sem && examContext.sec && examContext.lang;

  useEffect(() => {
    if (!isAuthenticated) navigate('/admin');
  }, [isAuthenticated, navigate]);

  // --- ACTIONS ---

  const handleSearch = async (overrideContext?: typeof examContext, preserveStep = false) => {
    const ctx = overrideContext || examContext;
    const isCtxComplete = Boolean(ctx.date && ctx.dept && ctx.year && ctx.sem && ctx.sec && ctx.lang);
    if (!isCtxComplete) {
      toast({ title: 'Validation Error', description: 'All fields are required to search for an exam configuration.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const data = await adminAPI.getQuestions();
      if (Array.isArray(data)) {
        const ctxLang = String(ctx.lang || 'any').toLowerCase();
        const isSearchingGlobal = isGlobalSection(ctx.sec);
        let filtered = data.filter(q => {
          try {
            const parsed = JSON.parse(q.question);
            const qIsAptitude = isAptitudeQuestion(q, parsed);
            if (!qIsAptitude && !parsed.description && !parsed.title) return false;
            if (qIsAptitude && !parsed.description && !parsed.questionText && !parsed.title) return false;
            if (parsed.usageType && parsed.usageType !== 'exam' && !q.exam_date) return false;

            if (normDept(q.department) !== normDept(ctx.dept)) return false;
            if (normYear(q.year) !== normYear(ctx.year)) return false;
            if (normSem(q.semester) !== normSem(ctx.sem)) return false;

            const qIsGlobal = isGlobalSection(q.section);
            if (isSearchingGlobal) {
              if (!qIsGlobal) return false;
            } else if (!qIsGlobal && normSection(q.section) !== normSection(ctx.sec)) {
              return false;
            }

            if (!qIsAptitude) {
              const qLang = String(parsed.programmingLanguage || 'any').toLowerCase();
              if (ctxLang !== 'any' && qLang !== 'any' && qLang !== ctxLang) return false;
            }

            const qDate = normalizeExamDate(q.exam_date);
            if (qIsGlobal) {
              if (!qDate || qDate !== ctx.date) return false;
            } else if (q.exam_date && qDate && qDate !== ctx.date) {
              return false;
            }
            return true;
          } catch {
            return false;
          }
        });
        
        setQuestions(filtered);

        if (filtered.length === 0) {
          // No items found -> Step 2
          if (!preserveStep) setStep(2);
        } else {
          // Items found -> Step 4
          // Inherit global settings, preferring section-specific settings when both exist
          const settingsSource = filtered.find(q => !isGlobalSection(q.section)) || filtered[0];
          const firstPayload = safeParseQuestion(settingsSource.question);
          setExamSettings({
            isLive: firstPayload.isActive || false,
            shuffleLogic: firstPayload.shuffleLogic || false,
            timer: firstPayload.timer || 60,
            showPrev: firstPayload.showPrev !== false,
            enableCopyPaste: firstPayload.enableCopyPaste || false,
            autoSubmitTabSwitch: firstPayload.autoSubmitTabSwitch || false
          });
          if (!preserveStep) setStep(4);
        }
      }
    } catch {
      toast({ title: 'Fetch Error', description: 'Failed to retrieve exam questions.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const openAddCodingQuestion = () => {
    setSelectedQuestion(null);
    setStep3Mode('coding');
    setStep(3);
  };

  const openAddAptitudeQuestion = () => {
    setSelectedQuestion(null);
    setAptitudeTopic('Aptitude');
    setAptitudeDrafts([createEmptyAptitudeDraft('mcq')]);
    setStep3Mode('aptitude');
    setStep(3);
  };

  const handleEdit = (q: Question) => {
    const parsed = safeParseQuestion(q.question);
    setSelectedQuestion(q);
    if (isAptitudeQuestion(q, parsed)) {
      setAptitudeTopic(q.subject || 'Aptitude');
      setAptitudeDrafts([mapQuestionRowToAptitudeDraft(q, parsed)]);
      setStep3Mode('aptitude');
    } else {
      setStep3Mode('coding');
    }
    setStep(3);
  };

  const handleDelete = async (id: number) => {
    const targetQ = questions.find(q => q.id === id);
    const confirmMsg =
      targetQ && isGlobalSection(targetQ.section) && !isGlobalSection(examContext.sec)
        ? 'This is a GLOBAL question shared across all sections on this date. Deleting it will remove it from every section. Continue?'
        : 'Are you certain you want to delete this specific question from the exam?';
    if (!confirm(confirmMsg)) return;
    try {
      await adminAPI.deleteQuestion(id);
      toast({ title: 'Deleted', description: 'Question removed.' });
      
      const newQs = questions.filter(q => q.id !== id);
      setQuestions(newQs);

      if (newQs.length === 0) {
        setStep(2); // If we delete the last question, drop to Empty State
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete.', variant: 'destructive' });
    }
  };

  // The global update handler when user switches LIVE, SHUFFLE, or TIMER in Step 4
  const applySettingsToAll = async (newSettings: typeof examSettings) => {
    setLoading(true);
    setExamSettings(newSettings);

    const viewingSpecificSection = !isGlobalSection(examContext.sec);
    const sectionScoped = viewingSpecificSection
      ? questions.filter(q => !isGlobalSection(q.section))
      : questions;
    const targetQs = viewingSpecificSection && sectionScoped.length > 0 ? sectionScoped : questions;
    const skippedGlobalCount = questions.length - targetQs.length;
    const updatingOnlyGlobalFromSection =
      viewingSpecificSection && sectionScoped.length === 0 && targetQs.some(q => isGlobalSection(q.section));

    try {
      const results = await Promise.all(targetQs.map(q => {
        let parsed = safeParseQuestion(q.question);
        parsed.isActive = newSettings.isLive;
        parsed.shuffleLogic = newSettings.shuffleLogic;
        parsed.timer = newSettings.timer;
        parsed.showPrev = newSettings.showPrev;
        parsed.enableCopyPaste = newSettings.enableCopyPaste;
        parsed.autoSubmitTabSwitch = newSettings.autoSubmitTabSwitch;
        // keep assignedStudents intact
        
        const payload = {
          department: q.department, 
          section: q.section, 
          year: q.year, 
          semester: q.semester, 
          subject: q.subject,
          question: JSON.stringify(parsed), 
          ...buildPreservedQuestionColumns(q, parsed),
          timer: newSettings.timer,
          examDate: normalizeExamDate(q.exam_date) || examContext.date
        };
        return adminAPI.updateQuestion(q.id, payload);
      }));
      results.forEach(r => assertAdminApiSuccess(r, 'Failed to apply settings.'));
      toast({
        title: 'Settings Applied',
        description: skippedGlobalCount > 0
          ? `Updated ${targetQs.length} section-specific question(s); ${skippedGlobalCount} shared Global question(s) were left unchanged (select Section Global to edit them).`
          : updatingOnlyGlobalFromSection
          ? `Updated ${targetQs.length} shared Global question(s); changes apply across all sections on ${examContext.date}.`
          : 'All questions in this exam profile have been updated with the new settings.'
      });
    } catch {
      toast({ title: 'Error', description: 'Failed to apply global settings.', variant: 'destructive' });
    } finally {
      // Refresh to ensure integrity
      handleSearch(); 
    }
  };

  const openAssignModal = async () => {
      setLoading(true);
      try {
          // Fetch all students for this specific exam context
          const data = await adminAPI.getStudentsByContext(examContext.dept, examContext.year, examContext.sem, examContext.sec);
          if (!Array.isArray(data)) {
            throw new Error(data?.message || 'Could not load students for this exam context.');
          }
          const studentsWithMaster = [...data].map((s: any) => ({
            ...s,
            roll_number: String(s.roll_number || '').trim().toUpperCase(),
          }));
          const hasMaster = studentsWithMaster.some(s => s.roll_number === '22251A6601');
          if (!hasMaster) {
             studentsWithMaster.unshift({
                id: 0,
                roll_number: '22251A6601',
                full_name: 'Master Student',
                department: examContext.dept || 'ALL',
                section: examContext.sec || 'ALL',
                year: examContext.year || 'ALL',
                semester: examContext.sem || 'ALL'
             });
          }
          setStudentsList(studentsWithMaster);

          // Build bulkAssignments map from existing questions
          const initialMap: Record<string, number[]> = {};
          studentsWithMaster.forEach(s => { initialMap[s.roll_number] = []; });

          questions.forEach(q => {
             try {
                const parsed = JSON.parse(q.question);
                if (parsed.assignedStudents && Array.isArray(parsed.assignedStudents)) {
                    parsed.assignedStudents.forEach((roll: string) => {
                        const r = String(roll || '').trim().toUpperCase();
                        if (!initialMap[r]) initialMap[r] = [];
                        initialMap[r].push(q.id);
                    });
                }
             } catch {}
          });

          setBulkAssignments(initialMap);
          setAssignModalOpen(true);
      } catch (error: any) {
          toast({ title: 'Error', description: error?.message || 'Failed to fetch students.', variant: 'destructive' });
      } finally {
          setLoading(false);
      }
  };

  const handleToggleQuestionForStudent = (roll: string, questionId: number) => {
      setBulkAssignments(prev => {
          const current = prev[roll] || [];
          if (current.includes(questionId)) {
              return { ...prev, [roll]: current.filter(id => id !== questionId) };
          } else {
              return { ...prev, [roll]: [...current, questionId] };
          }
      });
  };

  const pickRandomQuestionIds = (ids: number[], count: number): number[] => {
    if (count <= 0 || ids.length === 0) return [];
    const copy = [...ids];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  };

  const handleAutoAssign = () => {
    if (questions.length === 0) {
      toast({ title: 'Error', description: 'No questions available to assign.', variant: 'destructive' });
      return;
    }
    const codingTotal = questions.filter(q => !isAptitudeQuestion(q)).length;
    const aptitudeTotal = questions.filter(q => isAptitudeQuestion(q)).length;
    setAutoAssignCodingCount(codingTotal > 0 ? '1' : '0');
    setAutoAssignAptitudeCount(aptitudeTotal > 0 ? '1' : '0');
    setAutoAssignDialogOpen(true);
  };

  const handleConfirmAutoAssign = () => {
    const codingQIds = questions.filter(q => !isAptitudeQuestion(q)).map(q => q.id);
    const aptitudeQIds = questions.filter(q => isAptitudeQuestion(q)).map(q => q.id);

    const parsedCoding = codingQIds.length === 0 ? 0 : parseInt(autoAssignCodingCount, 10);
    const parsedAptitude = aptitudeQIds.length === 0 ? 0 : parseInt(autoAssignAptitudeCount, 10);

    if (isNaN(parsedCoding) || parsedCoding < 0 || parsedCoding > codingQIds.length) {
      toast({
        title: 'Invalid Coding Count',
        description: `Enter a Coding count between 0 and ${codingQIds.length}.`,
        variant: 'destructive',
      });
      return;
    }
    if (isNaN(parsedAptitude) || parsedAptitude < 0 || parsedAptitude > aptitudeQIds.length) {
      toast({
        title: 'Invalid Aptitude Count',
        description: `Enter an Aptitude count between 0 and ${aptitudeQIds.length}.`,
        variant: 'destructive',
      });
      return;
    }
    if (parsedCoding + parsedAptitude <= 0) {
      toast({
        title: 'Invalid Selection',
        description: 'Enter at least 1 question (Coding or Aptitude) to assign.',
        variant: 'destructive',
      });
      return;
    }

    const newBulk: Record<string, number[]> = {};
    studentsList.forEach(student => {
      newBulk[student.roll_number] = [
        ...pickRandomQuestionIds(codingQIds, parsedCoding),
        ...pickRandomQuestionIds(aptitudeQIds, parsedAptitude),
      ];
    });

    setBulkAssignments(newBulk);
    setAutoAssignDialogOpen(false);
    toast({
      title: 'Auto Assign Applied',
      description: `Randomly assigned ${parsedCoding} coding & ${parsedAptitude} aptitude question(s) to each student. Click 'Save Assignments' to apply.`,
    });
  };

  const saveStudentAssignments = async () => {
      setLoading(true);
      try {
          const rosterRolls = new Set(studentsList.map(s => String(s.roll_number || '').trim().toUpperCase()));
          const results = await Promise.all(questions.map(q => {
             const parsed = safeParseQuestion(q.question);
             
             // Figure out which students have this question checked in bulkAssignments
             const newAssigned: string[] = [];
             Object.entries(bulkAssignments).forEach(([roll, qIds]) => {
                 if (qIds.includes(q.id)) {
                     newAssigned.push(roll.toUpperCase());
                 }
             });

             const prevAssigned = Array.isArray(parsed.assignedStudents)
               ? parsed.assignedStudents.map((r: any) => String(r || '').trim().toUpperCase()).filter(Boolean)
               : [];
             const preservedOtherSections =
               isGlobalSection(q.section) && !isGlobalSection(examContext.sec)
                 ? prevAssigned.filter((roll: string) => !rosterRolls.has(roll))
                 : [];
             
             parsed.assignedStudents = Array.from(new Set([...preservedOtherSections, ...newAssigned]));
             
             const payload = {
                 department: q.department,
                 section: q.section,
                 year: q.year,
                 semester: q.semester,
                 subject: q.subject,
                 question: JSON.stringify(parsed),
                 ...buildPreservedQuestionColumns(q, parsed),
                 timer: (q as any).time_limit || 60,
                 examDate: normalizeExamDate(q.exam_date) || examContext.date
             };
             return adminAPI.updateQuestion(q.id, payload as any);
          }));
          results.forEach(r => assertAdminApiSuccess(r, 'Failed to save student assignments.'));
          
          toast({ title: 'Assignments Saved', description: `Questions successfully assigned to selected students.` });
          await handleSearch(); // refresh
          setAssignModalOpen(false);
      } catch {
          toast({ title: 'Error', description: 'Failed to save student assignments.', variant: 'destructive' });
      } finally {
          setLoading(false);
      }
  };

  const handleSaveQuestion = async (payloadString: string, rawFormData: any) => {
    setLoading(true);
    
    const parsedPayload = JSON.parse(payloadString);
    parsedPayload.isActive = examSettings.isLive;
    parsedPayload.shuffleLogic = examSettings.shuffleLogic;
    parsedPayload.timer = examSettings.timer;
    parsedPayload.showPrev = examSettings.showPrev;
    parsedPayload.enableCopyPaste = examSettings.enableCopyPaste;
    parsedPayload.autoSubmitTabSwitch = examSettings.autoSubmitTabSwitch;
    parsedPayload.usageType = 'exam';
    if (selectedQuestion) {
        const oldParsed = safeParseQuestion(selectedQuestion.question);
        parsedPayload.assignedStudents = oldParsed.assignedStudents || [];
    } else {
        parsedPayload.assignedStudents = [];
    }
    
    const stringifiedModifiedPayload = JSON.stringify(parsedPayload);
    
    const dbPayload = {
        department: selectedQuestion ? selectedQuestion.department : examContext.dept, 
        section: selectedQuestion ? selectedQuestion.section : examContext.sec, 
        year: selectedQuestion ? selectedQuestion.year : examContext.year, 
        semester: selectedQuestion ? selectedQuestion.semester : examContext.sem, 
        subject: rawFormData?.topic || 'Coding', // Extracted Topic name from step 3
        question: stringifiedModifiedPayload, 
        optionA: 'N/A', optionB: 'N/A', optionC: 'N/A', optionD: 'N/A', 
        correctOption: 'A',
        timer: examSettings.timer,
        examDate: (selectedQuestion ? normalizeExamDate(selectedQuestion.exam_date) : '') || examContext.date
    };

    try {
        if (selectedQuestion) {
            const res = await adminAPI.updateQuestion(selectedQuestion.id, dbPayload);
            assertAdminApiSuccess(res, 'Failed to update coding question.');
            toast({ title: 'Question Updated', description: 'Configuration modified natively.' });
        } else {
            const res = await adminAPI.addQuestion(dbPayload);
            assertAdminApiSuccess(res, 'Failed to add coding question.');
            toast({ title: 'Question Added', description: 'New coding question injected to current exam schema.' });
        }

        const savedLang = String(parsedPayload.programmingLanguage || examContext.lang || 'any').toLowerCase();
        const currentLang = String(examContext.lang || 'any').toLowerCase();
        let nextContext = examContext;
        if (currentLang !== 'any' && savedLang !== 'any' && savedLang !== currentLang) {
          nextContext = { ...examContext, lang: savedLang };
          setExamContext(nextContext);
        }

        setSelectedQuestion(null);
        await handleSearch(nextContext); // Pull latest data, forcing transition back to Step 4
    } catch (err: any) {
        toast({ title: 'Error', description: err?.message || 'Failed to push configuration.', variant: 'destructive' });
    } finally {
        setLoading(false);
    }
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
      let inDescription = false;
      let inInput = false;
      let inOutput = false;
      let currentTC: any = null;

      lines.forEach(line => {
        if (/^Title:\s*(.+)/i.test(line)) {
          if (currentQ) extracted.push(currentQ);
          currentQ = {
            title: line.match(/^Title:\s*(.+)/i)?.[1].trim() || 'Untitled',
            difficulty: 'Medium',
            description: '',
            testCases: []
          };
          inDescription = false;
          inInput = false;
          inOutput = false;
        } else if (currentQ && /^Difficulty:\s*(.+)/i.test(line)) {
          currentQ.difficulty = line.match(/^Difficulty:\s*(.+)/i)?.[1].trim() || 'Medium';
          inDescription = false;
        } else if (currentQ && /^Description:/i.test(line)) {
          inDescription = true;
          const desc = line.replace(/^Description:\s*/i, '').trim();
          if (desc) currentQ.description += desc + '\n';
        } else if (currentQ && /^Input:/i.test(line)) {
          inDescription = false;
          inInput = true;
          inOutput = false;
          currentTC = { input: line.replace(/^Input:\s*/i, '').trim(), output: '' };
        } else if (currentQ && /^Output:/i.test(line)) {
          inInput = false;
          inOutput = true;
          if (currentTC) {
            currentTC.output = line.replace(/^Output:\s*/i, '').trim();
            currentQ.testCases.push({ ...currentTC });
            currentTC = null;
          }
        } else if (currentQ && line === '---') {
            // separator
        } else if (currentQ) {
          if (inDescription) {
            currentQ.description += line + '\n';
          } else if (inInput && currentTC) {
            currentTC.input += '\n' + line;
          } else if (inOutput && currentQ.testCases.length > 0) {
            currentQ.testCases[currentQ.testCases.length - 1].output += '\n' + line;
          }
        }
      });

      if (currentQ) extracted.push(currentQ);

      if (extracted.length === 0) {
        throw new Error('No valid questions found. Ensure you use "Title:" to start a question.');
      }

      toast({ title: 'Saving Questions', description: `Extracted ${extracted.length} questions. Saving to database...` });

      let savedCount = 0;
      let failCount = 0;

      for (const qObj of extracted) {
        try {
          const parsedPayload = {
             title: qObj.title,
             description: qObj.description.trim(),
             difficulty: qObj.difficulty,
             programmingLanguage: examContext.lang || 'any',
             testCases: qObj.testCases.map((tc: any) => ({ input: tc.input.trim(), output: tc.output.trim() })),
             isActive: examSettings.isLive,
             shuffleLogic: examSettings.shuffleLogic,
             timer: examSettings.timer,
             showPrev: examSettings.showPrev,
             enableCopyPaste: examSettings.enableCopyPaste,
             autoSubmitTabSwitch: examSettings.autoSubmitTabSwitch,
             usageType: 'exam'
          };

          const stringifiedModifiedPayload = JSON.stringify(parsedPayload);
          
          const dbPayload = {
              department: examContext.dept, 
              section: examContext.sec, 
              year: examContext.year, 
              semester: examContext.sem, 
              subject: 'Coding', 
              question: stringifiedModifiedPayload, 
              optionA: 'N/A', optionB: 'N/A', optionC: 'N/A', optionD: 'N/A', 
              correctOption: 'A',
              timer: examSettings.timer,
              examDate: examContext.date
          };

          const addRes = await adminAPI.addQuestion(dbPayload);
          assertAdminApiSuccess(addRes, 'Failed to save imported question');
          savedCount++;
        } catch (err) {
          failCount++;
        }
      }

      await handleSearch(); // Refresh list

      toast({
        title: 'Import & Save Complete',
        description: `${savedCount} coding questions saved${failCount > 0 ? `, ${failCount} failed` : ''}.`
      });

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

  const updateAptitudeDraft = (draftId: number, field: string, value: any) => {
    setAptitudeDrafts((prev) => prev.map((d) => (d.id === draftId ? { ...d, [field]: value } : d)));
  };

  const handleAddAptitudeDraftOption = (draftId: number) => {
    setAptitudeDrafts((prev) =>
      prev.map((d) => (d.id === draftId && d.options.length < 4 ? { ...d, options: [...d.options, ''] } : d))
    );
  };

  const handleDeleteAptitudeDraftOption = (draftId: number, optIdx: number) => {
    setAptitudeDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== draftId || d.options.length <= 2) return d;
        const nextOptions = d.options.filter((_, idx) => idx !== optIdx);
        const nextCorrect = d.correctIndex >= nextOptions.length ? nextOptions.length - 1 : d.correctIndex;
        return { ...d, options: nextOptions, correctIndex: nextCorrect };
      })
    );
  };

  const handleAddAptitudeDraftSlot = (type: 'mcq' | 'fill_blank') => {
    setAptitudeDrafts((prev) => [...prev, createEmptyAptitudeDraft(type)]);
  };

  const handleRemoveAptitudeDraftSlot = (draftId: number) => {
    setAptitudeDrafts((prev) => (prev.length <= 1 ? prev : prev.filter((d) => d.id !== draftId)));
  };

  const buildAptitudeDbPayload = (qObj: ParsedAptitudeQuestion, existingRow?: Question | null) => {
    const cleanText = qObj.q.trim();
    const shortTitle = cleanText.length > 72 ? `${cleanText.slice(0, 69)}...` : cleanText;
    const oldParsed = existingRow ? safeParseQuestion(existingRow.question) : {};
    const qType: 'mcq' | 'fill_blank' = qObj.questionType === 'fill_blank' ? 'fill_blank' : 'mcq';
    const cleanOptions = qType === 'mcq' ? qObj.options.map((opt) => opt.trim()) : [];
    const safeCorrectIndex = qType === 'mcq'
      ? Math.min(Math.max(Number(qObj.correctIndex) || 0, 0), Math.max(cleanOptions.length - 1, 0))
      : undefined;
    const cleanAccepted = qType === 'fill_blank'
      ? qObj.acceptedAnswers.map((a) => a.trim()).filter(Boolean)
      : undefined;

    const parsedPayload = {
      usageType: 'exam',
      kind: 'aptitude',
      questionCategory: 'aptitude',
      questionType: qType,
      title: shortTitle || 'Aptitude Question',
      description: cleanText,
      questionText: cleanText,
      options: cleanOptions,
      imageUrl: qObj.imageUrl || '',
      programmingLanguage: 'any',
      isActive: examSettings.isLive,
      shuffleLogic: examSettings.shuffleLogic,
      timer: examSettings.timer,
      showPrev: examSettings.showPrev,
      enableCopyPaste: examSettings.enableCopyPaste,
      autoSubmitTabSwitch: examSettings.autoSubmitTabSwitch,
      assignedStudents: Array.isArray(oldParsed.assignedStudents) ? oldParsed.assignedStudents : [],
    };

    const optA = qType === 'mcq' ? (cleanOptions[0] || '') : '';
    const optB = qType === 'mcq' ? (cleanOptions[1] || '') : '';
    const optC = qType === 'mcq' ? (cleanOptions[2] || '') : '';
    const optD = qType === 'mcq' ? (cleanOptions[3] || '') : '';
    const correctOpt = qType === 'mcq' ? ('ABCD'[safeCorrectIndex ?? 0] || 'A') : undefined;

    return {
      department: existingRow ? existingRow.department : examContext.dept,
      section: existingRow ? existingRow.section : examContext.sec,
      year: existingRow ? existingRow.year : examContext.year,
      semester: existingRow ? existingRow.semester : examContext.sem,
      subject: aptitudeTopic.trim() || existingRow?.subject || 'Aptitude',
      question: JSON.stringify(parsedPayload),
      questionType: qType,
      options: qType === 'mcq' ? cleanOptions : undefined,
      correctIndex: safeCorrectIndex,
      acceptedAnswers: cleanAccepted,
      optionA: optA,
      optionB: optB,
      optionC: optC,
      optionD: optD,
      correctOption: correctOpt,
      imageUrl: qObj.imageUrl || undefined,
      timer: examSettings.timer,
      examDate: (existingRow ? normalizeExamDate(existingRow.exam_date) : '') || examContext.date,
    };
  };

  const validateAptitudeDrafts = (drafts: ParsedAptitudeQuestion[]): string | null => {
    for (let i = 0; i < drafts.length; i++) {
      const qObj = drafts[i];
      const prefix = drafts.length > 1 ? `Question ${i + 1}: ` : '';
      if (!qObj.q || !qObj.q.trim()) {
        return `${prefix}Please enter the question text.`;
      }
      if (qObj.questionType === 'mcq') {
        if (!qObj.options || qObj.options.length < 2) {
          return `${prefix}Please provide at least two options.`;
        }
        if (qObj.options.some((opt) => !opt || !opt.trim())) {
          return `${prefix}Please fill in all options or remove unused option fields.`;
        }
      } else {
        const cleanAccepted = (qObj.acceptedAnswers || []).map((a) => a.trim()).filter(Boolean);
        if (cleanAccepted.length === 0) {
          return `${prefix}Please enter at least one accepted answer.`;
        }
      }
    }
    return null;
  };

  const handleSaveAptitudeQuestions = async (addMoreAfter = false) => {
    const validationErr = validateAptitudeDrafts(aptitudeDrafts);
    if (validationErr) {
      toast({ title: 'Incomplete Question', description: validationErr, variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      if (selectedQuestion) {
        const dbPayload = buildAptitudeDbPayload(aptitudeDrafts[0], selectedQuestion);
        const res = await adminAPI.updateQuestion(selectedQuestion.id, dbPayload);
        assertAdminApiSuccess(res, 'Failed to update aptitude question.');
        toast({ title: 'Aptitude Question Updated', description: 'Question changes saved to the exam.' });
        setSelectedQuestion(null);
        await handleSearch();
        return;
      }

      for (const draft of aptitudeDrafts) {
        const dbPayload = buildAptitudeDbPayload(draft, null);
        const res = await adminAPI.addQuestion(dbPayload);
        assertAdminApiSuccess(res, 'Failed to save aptitude question.');
      }

      toast({
        title: 'Aptitude Saved',
        description: `${aptitudeDrafts.length} aptitude question(s) added to this exam.`,
      });

      if (addMoreAfter) {
        const lastType = aptitudeDrafts[aptitudeDrafts.length - 1]?.questionType || 'mcq';
        setAptitudeDrafts([createEmptyAptitudeDraft(lastType)]);
        await handleSearch(undefined, true);
      } else {
        setAptitudeDrafts([createEmptyAptitudeDraft('mcq')]);
        await handleSearch();
      }
    } catch (err: any) {
      toast({
        title: 'Save Failed',
        description: err?.message || 'Failed to save aptitude question(s).',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAptitudeWordUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.doc') && !file.name.toLowerCase().endsWith('.docx')) {
      return toast({ title: 'Invalid File', description: 'Please upload a .doc or .docx file', variant: 'destructive' });
    }

    setIsParsing(true);
    toast({ title: 'Importing Aptitude Questions', description: 'Extracting aptitude questions from Word Document...' });

    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value;

      if (!text.trim()) {
        throw new Error('Word document appears to be empty.');
      }

      const extracted = parseAptitudeWordText(text);
      if (extracted.length === 0) {
        throw new Error('No aptitude questions found. Use "Q1." / "1.", options "A)"–"D)", and "Answer: A".');
      }

      toast({ title: 'Saving Aptitude Questions', description: `Extracted ${extracted.length} question(s). Saving to database...` });

      let savedCount = 0;
      let failCount = 0;
      for (const qObj of extracted) {
        try {
          const dbPayload = buildAptitudeDbPayload(qObj, null);
          const addRes = await adminAPI.addQuestion(dbPayload);
          assertAdminApiSuccess(addRes, 'Failed to save imported aptitude question');
          savedCount++;
        } catch {
          failCount++;
        }
      }

      await handleSearch();
      toast({
        title: 'Aptitude Import Complete',
        description: `${savedCount} aptitude question(s) saved${failCount > 0 ? `, ${failCount} failed` : ''}.`,
      });
    } catch (err: any) {
      toast({
        title: 'Import Failed',
        description: err?.message || 'Failed to parse aptitude Word document',
        variant: 'destructive',
      });
    } finally {
      setIsParsing(false);
      if (aptitudeFileInputRef.current) aptitudeFileInputRef.current.value = '';
    }
  };

  const renderCreationActionButtons = (compact = false) => (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(220px, 1fr))', lg: 'repeat(4, minmax(200px, 1fr))' },
        gap: compact ? 2 : 2.5,
        maxWidth: 1120,
        mx: 'auto',
        width: '100%',
      }}
    >
      <Button
        variant="outlined"
        color="primary"
        size="large"
        onClick={() => fileInputRef.current?.click()}
        disabled={isParsing || loading}
        startIcon={<UploadIcon />}
        sx={{
          py: compact ? 1.5 : 2,
          px: 2.5,
          borderRadius: 3,
          fontWeight: 700,
          borderWidth: 2,
          textTransform: 'none',
          '&:hover': { borderWidth: 2 },
        }}
      >
        {isParsing ? 'Importing...' : 'Import Word for Coding Exams'}
      </Button>

      <Button
        variant="contained"
        color="secondary"
        size="large"
        onClick={openAddCodingQuestion}
        disabled={loading}
        startIcon={<CodeIcon />}
        sx={{
          py: compact ? 1.5 : 2,
          px: 2.5,
          borderRadius: 3,
          fontWeight: 700,
          textTransform: 'none',
          backgroundImage: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
          boxShadow: '0 8px 20px -5px rgba(59, 130, 246, 0.45)',
        }}
      >
        Add Coding Questions
      </Button>

      <Button
        variant="outlined"
        color="secondary"
        size="large"
        onClick={() => aptitudeFileInputRef.current?.click()}
        disabled={isParsing || loading}
        startIcon={<UploadIcon />}
        sx={{
          py: compact ? 1.5 : 2,
          px: 2.5,
          borderRadius: 3,
          fontWeight: 700,
          borderWidth: 2,
          textTransform: 'none',
          '&:hover': { borderWidth: 2 },
        }}
      >
        {isParsing ? 'Importing...' : 'Import Word for Aptitude'}
      </Button>

      <Button
        variant="contained"
        size="large"
        onClick={openAddAptitudeQuestion}
        disabled={loading}
        startIcon={<QuizIcon />}
        sx={{
          py: compact ? 1.5 : 2,
          px: 2.5,
          borderRadius: 3,
          fontWeight: 700,
          color: '#fff',
          textTransform: 'none',
          backgroundImage: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          boxShadow: '0 8px 20px -5px rgba(16, 185, 129, 0.45)',
        }}
      >
        Add Aptitude Questions
      </Button>
    </Box>
  );


  // --- RENDERING --- //

  const renderStepIndicator = () => (
    <Box sx={{ display: 'flex', gap: 2, mb: 4, alignItems: 'center' }}>
      {[1, 2, 3, 4].map(s => (
        <React.Fragment key={s}>
          <Box sx={{ 
            width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            bgcolor: step === s ? 'secondary.main' : step > s ? 'primary.main' : 'divider',
            color: step === s || step > s ? '#fff' : 'text.disabled', fontWeight: 800, transition: 'all 0.3s'
          }}>
            {s}
          </Box>
          {s < 4 && <Box sx={{ flex: 1, height: 2, bgcolor: step > s ? 'primary.main' : 'divider', transition: 'all 0.3s' }} />}
        </React.Fragment>
      ))}
    </Box>
  );

  return (
    <AdminLayout onLogout={logout}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>Coding Exam Builder</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Orchestrate multi-step coding assessments through a unified wizard.</Typography>
        </Box>
        {step > 1 && (
            <Button variant="outlined" color="secondary" onClick={() => { setStep(1); setQuestions([]); }} startIcon={<BackIcon />}>
                Restart Wizard
            </Button>
        )}
      </Box>

      {renderStepIndicator()}

      <Box sx={{ position: 'relative' }}>
        <input type="file" ref={fileInputRef} accept=".doc,.docx" style={{ display: 'none' }} onChange={handleWordUpload} />
        <input type="file" ref={aptitudeFileInputRef} accept=".doc,.docx" style={{ display: 'none' }} onChange={handleAptitudeWordUpload} />
          
        {/* STEP 1: SEARCH & FILTER */}
        {step === 1 && (
          <Fade in={step === 1}>
            <Card className="glass" sx={{ p: 4, borderRadius: 4, maxWidth: 1280, mx: 'auto', mt: 4, textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.05)' }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', mb: 1 }}>STEP 1: DEFINE EXAM CONTEXT</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 4 }}>Input the target parameters to locate an existing exam or instantiate a new one.</Typography>
              
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, gap: 2, alignItems: 'flex-end', textAlign: 'left', mb: 2, width: '100%' }}>
                <Box sx={{ flex: '1 1 140px', width: '100%' }}>
                  <TextField 
                      fullWidth type="date" label="Exam Date *" InputLabelProps={{ shrink: true }}
                      value={examContext.date} onChange={e => setExamContext({...examContext, date: e.target.value})}
                  />
                </Box>
                <Box sx={{ flex: '1 1 140px', width: '100%' }}>
                  <FormControl fullWidth>
                      <InputLabel>Department *</InputLabel>
                      <Select value={examContext.dept} label="Department *" onChange={e => setExamContext({...examContext, dept: e.target.value})}>
                          {departments.map(d => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
                      </Select>
                  </FormControl>
                </Box>
                <Box sx={{ flex: '1 1 90px', width: '100%' }}>
                  <FormControl fullWidth>
                      <InputLabel>Year *</InputLabel>
                      <Select value={examContext.year} label="Year *" onChange={e => setExamContext({...examContext, year: e.target.value})}>
                          {years.map(y => <MenuItem key={y.value} value={y.value}>{y.label}</MenuItem>)}
                      </Select>
                  </FormControl>
                </Box>
                <Box sx={{ flex: '1 1 90px', width: '100%' }}>
                  <FormControl fullWidth>
                      <InputLabel>Semester *</InputLabel>
                      <Select value={examContext.sem} label="Semester *" onChange={e => setExamContext({...examContext, sem: e.target.value})}>
                          {semesters.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                      </Select>
                  </FormControl>
                </Box>
                <Box sx={{ flex: '1 1 90px', width: '100%' }}>
                  <FormControl fullWidth>
                      <InputLabel>Section *</InputLabel>
                      <Select value={examContext.sec} label="Section *" onChange={e => setExamContext({...examContext, sec: e.target.value})}>
                          <MenuItem value="ALL">Global</MenuItem>
                          {sections.map(s => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                      </Select>
                  </FormControl>
                </Box>
                <Box sx={{ flex: '1 1 150px', width: '100%' }}>
                  <FormControl fullWidth>
                      <InputLabel>Language *</InputLabel>
                      <Select value={examContext.lang} label="Language *" onChange={e => setExamContext({...examContext, lang: e.target.value})}>
                          {ALL_LANG_OPTIONS.map(l => <MenuItem key={l.value} value={l.value}>{l.label}</MenuItem>)}
                      </Select>
                  </FormControl>
                </Box>
                <Box sx={{ flex: '1 1 160px', width: '100%' }}>
                  <Button 
                    variant="contained" color="secondary" size="large" onClick={() => handleSearch()} startIcon={<SearchIcon />} 
                    disabled={loading || !areFiltersFilled} 
                    sx={{ 
                      width: '100%', 
                      height: '56px', 
                      borderRadius: 2, 
                      backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', 
                      textTransform: 'none', 
                      fontWeight: 700 
                    }}
                  >
                      {loading ? 'Searching...' : 'Search & Proceed'}
                  </Button>
                </Box>
              </Box>
            </Card>
          </Fade>
        )}

        {/* STEP 2: EMPTY STATE / FIRST QUESTION ENTRY */}
        {step === 2 && (
          <Fade in={step === 2}>
            <Box sx={{ textAlign: 'center', mt: 8 }}>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap', mb: 4 }}>
                <Chip color="primary" variant="outlined" label={`Target: ${examContext.date}`} />
                <Chip color="primary" variant="outlined" label={`Dept: ${examContext.dept}`} />
                <Chip color="primary" variant="outlined" label={`Y: ${examContext.year} / S: ${examContext.sem}`} />
                <Chip color="primary" variant="outlined" label={`Sec: ${formatSectionDisplay(examContext.sec)}`} />
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', mb: 2 }}>
                No Exam Configured Yet
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 680, mx: 'auto', mb: 5 }}>
                Your selected parameters have no active questions. Import or add coding or aptitude questions below to start building this exam.
              </Typography>
              
              {isParsing && <LinearProgress sx={{ mb: 3, maxWidth: 400, mx: 'auto', borderRadius: '4px' }} color="primary" />}
              {renderCreationActionButtons(false)}
            </Box>
          </Fade>
        )}

        {/* STEP 3: QUESTION FORM */}
        {step === 3 && (
          <Fade in={step === 3}>
            <Box>
               <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2, fontWeight: 700 }}>
                 Adding to Context: {examContext.date} | {examContext.dept} | {examContext.year}-{examContext.sem} | {isGlobalSection(examContext.sec) ? 'Global (All Sections)' : `Sec ${examContext.sec}`}
               </Typography>
               {step3Mode === 'coding' ? (
                 <QuestionForm 
                    onSave={handleSaveQuestion}
                    onCancel={() => {
                      if (questions.length > 0) setStep(4);
                      else setStep(2);
                    }}
                    isLoading={loading}
                    initialData={step3InitialData}
                    editId={selectedQuestion ? selectedQuestion.id : null}
                 />
               ) : (
                 <Card className="glass" sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 4, borderColor: 'divider' }}>
                   <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 3 }}>
                     <Box>
                       <Typography variant="h6" sx={{ fontWeight: 800, color: '#10b981' }}>
                         {selectedQuestion ? 'Edit Aptitude Question' : 'Add Aptitude Questions'}
                       </Typography>
                       <Typography variant="body2" color="text.secondary">
                         Create Multiple Choice (MCQ) or Fill-in-the-Blank aptitude questions just like Quiz Exams.
                       </Typography>
                     </Box>
                     <TextField
                       size="small"
                       label="Topic / Section Title"
                       value={aptitudeTopic}
                       onChange={(e) => setAptitudeTopic(e.target.value)}
                       placeholder="e.g. Aptitude, Logical Reasoning"
                       sx={{ minWidth: 240 }}
                     />
                   </Box>

                   <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                     {aptitudeDrafts.map((qObj, draftIdx) => (
                       <Card key={qObj.id} variant="outlined" sx={{ p: 3, borderRadius: 3, bgcolor: 'background.paper' }}>
                         <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2.5 }}>
                           <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                             <Chip
                               size="small"
                               label={`Question ${draftIdx + 1}`}
                               color="secondary"
                               sx={{ fontWeight: 800 }}
                             />
                             <FormControl size="small" sx={{ minWidth: 220 }}>
                               <InputLabel>Question Type</InputLabel>
                               <Select
                                 label="Question Type"
                                 value={qObj.questionType}
                                 onChange={(e) => {
                                   const nextType = e.target.value as 'mcq' | 'fill_blank';
                                   setAptitudeDrafts((prev) =>
                                     prev.map((d) =>
                                       d.id !== qObj.id
                                         ? d
                                         : {
                                             ...d,
                                             questionType: nextType,
                                             options: nextType === 'mcq' ? (d.options.length >= 2 ? d.options : ['', '', '', '']) : [],
                                             acceptedAnswers: nextType === 'fill_blank' ? (d.acceptedAnswers.length > 0 ? d.acceptedAnswers : ['']) : [],
                                           }
                                     )
                                   );
                                 }}
                               >
                                 <MenuItem value="mcq">Multiple Choice (MCQ)</MenuItem>
                                 <MenuItem value="fill_blank">Fill in the Blanks</MenuItem>
                               </Select>
                             </FormControl>
                           </Box>
                           {!selectedQuestion && aptitudeDrafts.length > 1 && (
                             <IconButton
                               color="error"
                               size="small"
                               onClick={() => handleRemoveAptitudeDraftSlot(qObj.id)}
                               title="Remove question unit"
                             >
                               <DeleteIcon fontSize="small" />
                             </IconButton>
                           )}
                         </Box>

                         <TextField
                           fullWidth
                           minRows={3}
                           multiline
                           label="Question Text *"
                           placeholder="Enter your aptitude question here..."
                           sx={{ mb: 3 }}
                           value={qObj.q}
                           onChange={(e) => updateAptitudeDraft(qObj.id, 'q', e.target.value)}
                         />

                         <Box sx={{ mb: 3 }}>
                           <ImageUpload
                             value={qObj.imageUrl}
                             onChange={(url) => updateAptitudeDraft(qObj.id, 'imageUrl', url || '')}
                             label="Question Image (Optional)"
                           />
                         </Box>

                         {qObj.questionType === 'fill_blank' ? (
                           <TextField
                             fullWidth
                             size="small"
                             label="Accepted Answer(s) (comma-separated if multiple) *"
                             placeholder="e.g. 42, forty two"
                             value={(qObj.acceptedAnswers || []).join(', ')}
                             onChange={(e) => {
                               const list = e.target.value.split(',').map((s) => s.trim());
                               updateAptitudeDraft(qObj.id, 'acceptedAnswers', list);
                             }}
                           />
                         ) : (
                           <Box>
                             <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block', mb: 1.5 }}>
                               Select the radio button next to the correct option:
                             </Typography>
                             <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 1.5 }}>
                               {(qObj.options || []).map((optText, optIdx) => (
                                 <Box key={optIdx} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                   <Tooltip title="Mark as correct answer">
                                     <Radio
                                       checked={qObj.correctIndex === optIdx}
                                       onChange={() => updateAptitudeDraft(qObj.id, 'correctIndex', optIdx)}
                                       sx={{
                                         color: qObj.correctIndex === optIdx ? '#10B981 !important' : 'inherit',
                                         '&.Mui-checked': { color: '#10B981 !important' },
                                       }}
                                     />
                                   </Tooltip>
                                   <TextField
                                     fullWidth
                                     size="small"
                                     label={`Option ${String.fromCharCode(65 + optIdx)} *`}
                                     value={optText}
                                     onChange={(e) => {
                                       const nextOpts = [...qObj.options];
                                       nextOpts[optIdx] = e.target.value;
                                       updateAptitudeDraft(qObj.id, 'options', nextOpts);
                                     }}
                                   />
                                   {qObj.options.length > 2 && (
                                     <Tooltip title="Delete Option">
                                       <IconButton
                                         size="small"
                                         color="error"
                                         onClick={() => handleDeleteAptitudeDraftOption(qObj.id, optIdx)}
                                       >
                                         <DeleteIcon fontSize="small" />
                                       </IconButton>
                                     </Tooltip>
                                   )}
                                 </Box>
                               ))}
                             </Box>
                             {qObj.options.length < 4 && (
                               <Button
                                 variant="text"
                                 size="small"
                                 startIcon={<AddIcon />}
                                 onClick={() => handleAddAptitudeDraftOption(qObj.id)}
                                 sx={{ fontWeight: 700, textTransform: 'none' }}
                               >
                                 Add Option
                               </Button>
                             )}
                           </Box>
                         )}
                       </Card>
                     ))}
                   </Box>

                   {!selectedQuestion && (
                     <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
                       <Button
                         variant="outlined"
                         startIcon={<AddIcon />}
                         onClick={() => handleAddAptitudeDraftSlot('mcq')}
                         sx={{ flex: 1, minWidth: 220, py: 1.5, borderRadius: 2, borderStyle: 'dashed', fontWeight: 700 }}
                       >
                         Add Multiple Choice Question
                       </Button>
                       <Button
                         variant="outlined"
                         startIcon={<AddIcon />}
                         onClick={() => handleAddAptitudeDraftSlot('fill_blank')}
                         sx={{ flex: 1, minWidth: 220, py: 1.5, borderRadius: 2, borderStyle: 'dashed', fontWeight: 700 }}
                       >
                         Add Fill in the Blanks
                       </Button>
                     </Box>
                   )}

                   <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4, pt: 3, borderTop: '1px solid', borderColor: 'divider', flexWrap: 'wrap' }}>
                     <Button
                       variant="outlined"
                       disabled={loading}
                       onClick={() => {
                         setSelectedQuestion(null);
                         if (questions.length > 0) setStep(4);
                         else setStep(2);
                       }}
                     >
                       Cancel
                     </Button>
                     {!selectedQuestion && (
                       <Button
                         variant="outlined"
                         color="secondary"
                         disabled={loading}
                         onClick={() => handleSaveAptitudeQuestions(true)}
                         sx={{ fontWeight: 700 }}
                       >
                         {loading ? 'Saving...' : 'Save & Add Next'}
                       </Button>
                     )}
                     <Button
                       variant="contained"
                       disabled={loading}
                       onClick={() => handleSaveAptitudeQuestions(false)}
                       sx={{
                         px: 4,
                         fontWeight: 700,
                         color: '#fff',
                         backgroundImage: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                       }}
                     >
                       {loading ? 'Saving...' : selectedQuestion ? 'Update Aptitude Question' : 'Save & Finish'}
                     </Button>
                   </Box>
                 </Card>
               )}
            </Box>
          </Fade>
        )}

        {/* STEP 4: REVIEW & MANAGE DASHBOARD */}
        {step === 4 && (
          <Fade in={step === 4}>
            <Box>
              {/* Top Section */}
              <Card className="glass" sx={{ p: 4, borderRadius: 4, mb: 4, borderColor: 'divider' }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', mb: 1 }}>EXAM DASHBOARD</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Chip size="small" label={examContext.date} />
                      <Chip size="small" label={examContext.dept} />
                      <Chip size="small" label={`Yr ${examContext.year} • Sem ${examContext.sem}`} />
                      <Chip size="small" label={`Section: ${formatSectionDisplay(examContext.sec)}`} />
                    </Box>
                  </Box>
                </Box>
                
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {/* Row 1: Inputs */}
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, maxWidth: 600 }}>
                    <TextField
                      type="number"
                      size="small"
                      label="Questions Count"
                      sx={{ flex: '1 1 150px', '& .MuiOutlinedInput-root': { borderRadius: '10px', bgcolor: 'rgba(0,0,0,0.02)' } }}
                      value={questions.length}
                      disabled
                    />
                    <TextField
                      type="number"
                      size="small"
                      label="Time Duration (minutes)"
                      sx={{ flex: '1 1 150px', '& .MuiOutlinedInput-root': { borderRadius: '10px' } }}
                      value={examSettings.timer}
                      onChange={e => setExamSettings({...examSettings, timer: Number(e.target.value) || 0})}
                      onBlur={() => applySettingsToAll(examSettings)}
                      inputProps={{ min: 1 }}
                    />
                  </Box>

                  {/* Row 2: All 5 Toggle Buttons in One Row */}
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, pt: 1 }}>
                    {/* Exam Status */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Exam Status:</Typography>
                      <Box
                        onClick={() => applySettingsToAll({...examSettings, isLive: !examSettings.isLive})}
                        sx={{
                          width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                          bgcolor: examSettings.isLive ? '#10B981' : '#EF4444',
                          transition: 'background-color 0.3s ease',
                        }}
                      >
                        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examSettings.isLive ? 'left' : 'right', px: 1 }}>
                          {examSettings.isLive ? 'ON' : 'OFF'}
                        </Typography>
                        <Box sx={{
                          width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                          position: 'absolute', top: 4,
                          left: examSettings.isLive ? 'calc(100% - 32px)' : 4,
                          transition: 'left 0.3s ease',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                        }} />
                      </Box>
                    </Box>

                    {/* Shuffle Questions */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Shuffle Questions:</Typography>
                      <Box
                        onClick={() => applySettingsToAll({...examSettings, shuffleLogic: !examSettings.shuffleLogic})}
                        sx={{
                          width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                          bgcolor: examSettings.shuffleLogic ? '#10B981' : '#EF4444',
                          transition: 'background-color 0.3s ease',
                        }}
                      >
                        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examSettings.shuffleLogic ? 'left' : 'right', px: 1 }}>
                          {examSettings.shuffleLogic ? 'ON' : 'OFF'}
                        </Typography>
                        <Box sx={{
                          width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                          position: 'absolute', top: 4,
                          left: examSettings.shuffleLogic ? 'calc(100% - 32px)' : 4,
                          transition: 'left 0.3s ease',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                        }} />
                      </Box>
                    </Box>

                    {/* Show Previous Score */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Show Previous Score:</Typography>
                      <Box
                        onClick={() => applySettingsToAll({...examSettings, showPrev: !examSettings.showPrev})}
                        sx={{
                          width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                          bgcolor: examSettings.showPrev ? '#10B981' : '#EF4444',
                          transition: 'background-color 0.3s ease',
                        }}
                      >
                        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examSettings.showPrev ? 'left' : 'right', px: 1 }}>
                          {examSettings.showPrev ? 'ON' : 'OFF'}
                        </Typography>
                        <Box sx={{
                          width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                          position: 'absolute', top: 4,
                          left: examSettings.showPrev ? 'calc(100% - 32px)' : 4,
                          transition: 'left 0.3s ease',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                        }} />
                      </Box>
                    </Box>

                    {/* Copy Paste */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Copy Paste:</Typography>
                      <Box
                        onClick={() => applySettingsToAll({...examSettings, enableCopyPaste: !examSettings.enableCopyPaste})}
                        sx={{
                          width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                          bgcolor: examSettings.enableCopyPaste ? '#10B981' : '#EF4444',
                          transition: 'background-color 0.3s ease',
                        }}
                      >
                        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examSettings.enableCopyPaste ? 'left' : 'right', px: 1 }}>
                          {examSettings.enableCopyPaste ? 'ON' : 'OFF'}
                        </Typography>
                        <Box sx={{
                          width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                          position: 'absolute', top: 4,
                          left: examSettings.enableCopyPaste ? 'calc(100% - 32px)' : 4,
                          transition: 'left 0.3s ease',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                        }} />
                      </Box>
                    </Box>

                    {/* Auto Submit */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>Auto Submit:</Typography>
                      <Box
                        onClick={() => applySettingsToAll({...examSettings, autoSubmitTabSwitch: !examSettings.autoSubmitTabSwitch})}
                        sx={{
                          width: 80, height: 36, borderRadius: '20px', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', position: 'relative', px: 1,
                          bgcolor: examSettings.autoSubmitTabSwitch ? '#10B981' : '#EF4444',
                          transition: 'background-color 0.3s ease',
                        }}
                      >
                        <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.85rem', width: '100%', textAlign: examSettings.autoSubmitTabSwitch ? 'left' : 'right', px: 1 }}>
                          {examSettings.autoSubmitTabSwitch ? 'ON' : 'OFF'}
                        </Typography>
                        <Box sx={{
                          width: 28, height: 28, bgcolor: '#fff', borderRadius: '50%',
                          position: 'absolute', top: 4,
                          left: examSettings.autoSubmitTabSwitch ? 'calc(100% - 32px)' : 4,
                          transition: 'left 0.3s ease',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                        }} />
                      </Box>
                    </Box>
                  </Box>
                </Box>
              </Card>

              {/* Main Grid Section */}
              <Grid container spacing={3} sx={{ mb: 6 }}>
                {questions.map((q, idx) => {
                  const payload = safeParseQuestion(q.question);
                  const qIsAptitude = isAptitudeQuestion(q, payload);
                  const aptDraft = qIsAptitude ? mapQuestionRowToAptitudeDraft(q, payload) : null;
                  const fullText = qIsAptitude
                    ? (aptDraft?.q || payload.title || 'Aptitude Question')
                    : (payload.title || 'Untitled');
                  const displayTitle = fullText.length > 90 ? `${fullText.slice(0, 87)}...` : fullText;
                  const ansPreview = aptDraft
                    ? aptDraft.questionType === 'fill_blank'
                      ? `Ans: ${(aptDraft.acceptedAnswers || []).filter(Boolean).join(', ') || '-'}`
                      : `${aptDraft.options.length} Options • Ans: ${'ABCD'[aptDraft.correctIndex] || 'A'}`
                    : '';
                  return (
                    <Grid item xs={12} md={6} lg={4} key={q.id}>
                      <Card sx={{ p: 3, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column', position: 'relative', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)' } }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5, gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="overline" color="secondary.main" sx={{ fontWeight: 800 }}>Question {idx + 1}</Typography>
                          <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
                            {isGlobalSection(q.section) && (
                              <Chip size="small" label="GLOBAL" color="info" variant="filled" sx={{ fontWeight: 800, height: 22 }} />
                            )}
                            {qIsAptitude ? (
                              <>
                                <Chip size="small" label="APTITUDE" color="success" variant="filled" sx={{ fontWeight: 800, height: 22 }} />
                                <Chip size="small" label={aptDraft?.questionType === 'fill_blank' ? 'FILL BLANK' : 'MCQ'} variant="outlined" />
                              </>
                            ) : (
                              <Chip size="small" label={getLangLabel(payload.programmingLanguage || 'any')} variant="outlined" />
                            )}
                          </Box>
                        </Box>
                        <Typography variant="h6" sx={{ fontWeight: 800, mb: 1, lineHeight: 1.25 }}>{displayTitle}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: ansPreview ? 0.5 : 2 }}>
                          Topic: {q.subject || 'Uncategorized'}
                        </Typography>
                        {ansPreview && (
                          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700, mb: 2 }}>
                            {ansPreview}
                          </Typography>
                        )}
                        
                        <Box sx={{ mt: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.disabled' }}>ID: {q.id}</Typography>
                          <Box>
                            <IconButton color="secondary" onClick={() => navigate(`/admin/exam-analytics/ALL?date=${examContext.date}&dept=${examContext.dept}`)} title="View Analytics"><BarChartIcon fontSize="small" /></IconButton>
                            <IconButton color="primary" onClick={() => handleEdit(q)}><EditIcon fontSize="small" /></IconButton>
                            <IconButton color="error" onClick={() => handleDelete(q.id)}><DeleteIcon fontSize="small" /></IconButton>
                          </Box>
                        </Box>
                      </Card>
                    </Grid>
                  )
                })}
              </Grid>

              {/* Bottom Section */}
              <Box sx={{ textAlign: 'center', pb: 4 }}>
                {isParsing && <LinearProgress sx={{ mb: 3, borderRadius: '4px' }} color="primary" />}
                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                  <Button 
                    variant="contained" color="secondary" size="large" 
                    onClick={openAssignModal} 
                    startIcon={<AssignmentIndIcon />} 
                    sx={{ px: 5, py: 1.5, borderRadius: 2.5, fontWeight: 700, backgroundImage: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#fff' }}
                  >
                      Assign to Students
                  </Button>
                </Box>
                {renderCreationActionButtons(true)}
                </Box>
              </Box>
            </Fade>
          )}
          
          {/* STUDENT ASSIGNMENT MODAL (GRID BASED) */}
        {assignModalOpen && (
          <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, bgcolor: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, md: 4 } }}>
             <Fade in={assignModalOpen}>
                <Card className="glass" sx={{ p: 4, borderRadius: 4, width: '100%', maxWidth: 1000, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                   <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Box>
                         <Typography variant="h5" sx={{ fontWeight: 800 }}>Student Question Assignments</Typography>
                         <Typography variant="body2" color="text.secondary">
                            Tap the circular bubbles to assign specific questions to each student (Coding: {questions.filter(q => !isAptitudeQuestion(q)).length} • Aptitude: {questions.filter(q => isAptitudeQuestion(q)).length}).
                         </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                         {studentsList.length > 0 && (
                           <Button 
                              variant="contained" 
                              color="primary" 
                              size="small" 
                              onClick={handleAutoAssign}
                              sx={{ borderRadius: 2, fontWeight: 700, px: 3, py: 1, backgroundImage: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)', textTransform: 'none' }}
                           >
                              Auto Assign
                           </Button>
                         )}
                         <IconButton onClick={() => setAssignModalOpen(false)}><CloseIcon /></IconButton>
                      </Box>
                   </Box>
                   
                   <Box sx={{ flexGrow: 1, overflowY: 'auto', mt: 2, mb: 4, pr: 1 }}>
                      {studentsList.length === 0 ? (
                          <Box sx={{ textAlign: 'center', p: 4 }}>
                              <Typography color="text.secondary">No students found matching this exam's context.</Typography>
                          </Box>
                      ) : (
                          <Grid container spacing={2}>
                              {studentsList.map(student => (
                                  <Grid item xs={12} key={student.roll_number}>
                                      <Box sx={{ display: 'flex', alignItems: 'center', p: 2, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid', borderColor: 'divider', transition: '0.2s', '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' } }}>
                                          <Box sx={{ minWidth: 150 }}>
                                              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#2affff' }}>{student.roll_number}</Typography>
                                              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 160 }}>
                                                {student.full_name}{student.section ? ` • Sec ${student.section}` : ''}
                                              </Typography>
                                          </Box>
                                          
                                          <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
                                          
                                          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                                              {questions.map((q, idx) => {
                                                  const isAssigned = (bulkAssignments[student.roll_number] || []).includes(q.id);
                                                  const qIsApt = isAptitudeQuestion(q);
                                                  const activeColor = qIsApt ? '#10b981' : '#2affff';
                                                  return (
                                                      <Box 
                                                          key={q.id}
                                                          onClick={() => handleToggleQuestionForStudent(student.roll_number, q.id)}
                                                          sx={{ 
                                                              width: 40, height: 40, borderRadius: '50%', 
                                                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                              cursor: 'pointer', fontWeight: 900, fontSize: '0.9rem',
                                                              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                                              bgcolor: isAssigned ? activeColor : 'rgba(255,255,255,0.05)',
                                                              color: isAssigned ? '#000' : 'text.disabled',
                                                              boxShadow: isAssigned ? `0 0 15px ${qIsApt ? 'rgba(16, 185, 129, 0.4)' : 'rgba(42, 255, 255, 0.4)'}` : 'none',
                                                              border: '2px solid',
                                                              borderColor: isAssigned ? activeColor : 'rgba(255,255,255,0.1)',
                                                              '&:hover': { transform: 'scale(1.1)', borderColor: activeColor, color: isAssigned ? '#000' : activeColor }
                                                          }}
                                                          title={`Question ${idx + 1} (${qIsApt ? 'Aptitude' : 'Coding'})`}
                                                      >
                                                          {idx + 1}
                                                      </Box>
                                                  );
                                              })}
                                          </Box>
                                      </Box>
                                  </Grid>
                              ))}
                          </Grid>
                      )}
                   </Box>

                   <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                      <Button onClick={() => setAssignModalOpen(false)} variant="outlined" size="large">Cancel</Button>
                      <Button onClick={saveStudentAssignments} variant="contained" size="large" color="secondary" disabled={loading} sx={{ backgroundImage: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', px: 6 }}>
                          {loading ? 'Saving...' : 'Save Assignments'}
                      </Button>
                   </Box>
                </Card>
             </Fade>
          </Box>
        )}

        {/* AUTO ASSIGN SEPARATE COUNTS DIALOG */}
        <Dialog
          open={autoAssignDialogOpen}
          onClose={() => setAutoAssignDialogOpen(false)}
          maxWidth="xs"
          fullWidth
          sx={{ zIndex: 10000 }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>Auto Assign Questions</DialogTitle>
          <DialogContent dividers>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Specify how many random <strong>Coding</strong> and <strong>Aptitude</strong> questions to assign to each student.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <TextField
                type="number"
                size="small"
                fullWidth
                label="Coding Questions Count"
                value={autoAssignCodingCount}
                onChange={(e) => setAutoAssignCodingCount(e.target.value)}
                disabled={questions.filter(q => !isAptitudeQuestion(q)).length === 0}
                inputProps={{ min: 0, max: questions.filter(q => !isAptitudeQuestion(q)).length }}
                helperText={`Available coding questions: ${questions.filter(q => !isAptitudeQuestion(q)).length}`}
              />
              <TextField
                type="number"
                size="small"
                fullWidth
                label="Aptitude Questions Count"
                value={autoAssignAptitudeCount}
                onChange={(e) => setAutoAssignAptitudeCount(e.target.value)}
                disabled={questions.filter(q => isAptitudeQuestion(q)).length === 0}
                inputProps={{ min: 0, max: questions.filter(q => isAptitudeQuestion(q)).length }}
                helperText={`Available aptitude questions: ${questions.filter(q => isAptitudeQuestion(q)).length}`}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setAutoAssignDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              onClick={handleConfirmAutoAssign}
              variant="contained"
              sx={{
                fontWeight: 700,
                backgroundImage: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
                color: '#fff',
              }}
            >
              Auto Assign
            </Button>
          </DialogActions>
        </Dialog>

      </Box>
    </AdminLayout>
  );
}
