import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Box, Typography, Button, IconButton, Chip, Divider, Stack, Grid, CircularProgress, Tooltip, FormControl, InputLabel, Select, MenuItem, Tabs, Tab, LinearProgress, Dialog, DialogContent, DialogTitle } from '@mui/material';
import DialogActions from '@mui/material/DialogActions';
import { PlayArrow, Fullscreen, FullscreenExit, BugReport, Terminal, History, Leaderboard, EmojiEvents, Assignment, ChevronLeft, ChevronRight, Refresh, CheckCircle, Cancel, ContentCopy, Code as CodeIcon, Quiz as QuizIcon, Check as CheckIcon, Timer, Send as SendIcon, Close as CloseIcon } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import Editor from '@monaco-editor/react';
import { studentAPI, codingAPI } from '@/lib/api';
import { studentAuthAPI, AvailableExam } from '@/lib/student-auth-api';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { useToast } from '@/hooks/use-toast';
import StudentLayout from '@/components/layouts/StudentLayout';

import { ML_DOMAINS, getLangLabel, ALL_LANG_OPTIONS } from '@/components/admin/QuestionForm';
import { mlExecAPI, BASE_SERVER_URL } from '@/lib/api';

type CodingRuntimeLanguage = 'python' | 'java' | 'cpp' | 'c' | 'data_structures_c' | 'js';
const SUPPORTED_LANGUAGES: CodingRuntimeLanguage[] = ['python', 'java', 'cpp', 'c', 'data_structures_c', 'js'];
const DEFAULT_CODE: any = {
  python: 'print("Hello World")',
  java: 'public class Solution {\n    public static void main(String[] args) {\n        System.out.println("Hello World");\n    }\n}',
  c: '#include <stdio.h>\n\nint main() {\n    printf("Hello World");\n    return 0;\n}',
  data_structures_c: '#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    printf("Hello World");\n    return 0;\n}',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello World";\n    return 0;\n}',
  js: 'console.log("Hello World");'
};

interface RunSnapshot {
  code: string;
  language: string;
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  statusText: string;
  stdout: string;
  stderr: string;
  executionTime: number;
}

const readStoredJson = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const isDefaultTemplateCode = (val?: string) => {
  const trimmed = (val || '').trim();
  if (!trimmed) return true;
  return Object.values(DEFAULT_CODE).some((tpl: any) => String(tpl).trim() === trimmed);
};

const parseQuestion = (qStr: string, rawRow?: any) => {
  try {
    const p = JSON.parse(qStr);
    const isAptitude =
      p.kind === 'aptitude' ||
      p.questionCategory === 'aptitude' ||
      rawRow?.question_type === 'fill_blank';
    const questionType: 'mcq' | 'fill_blank' =
      p.questionType === 'fill_blank' || rawRow?.question_type === 'fill_blank' ? 'fill_blank' : 'mcq';

    let options: string[] = [];
    const pickNonEmptyOpts = (candidate: unknown): string[] => {
      if (Array.isArray(candidate)) {
        const cleaned = candidate.map((v: any) => String(v ?? '')).filter((v) => v.trim() !== '');
        if (cleaned.length > 0) return candidate.map((v: any) => String(v ?? '').trim()).filter(Boolean);
      } else if (typeof candidate === 'string' && candidate.trim().startsWith('[')) {
        try {
          const arr = JSON.parse(candidate);
          if (Array.isArray(arr)) {
            const cleaned = arr.map((v: any) => String(v ?? '').trim()).filter(Boolean);
            if (cleaned.length > 0) return cleaned;
          }
        } catch {}
      }
      return [];
    };

    const jsonOpts = pickNonEmptyOpts(p.options);
    const rowOpts = pickNonEmptyOpts(rawRow?.options);
    if (jsonOpts.length > 0) {
      options = jsonOpts;
    } else if (rowOpts.length > 0) {
      options = rowOpts;
    } else if (rawRow && (rawRow.option_a || rawRow.option_b || rawRow.option_c || rawRow.option_d)) {
      options = [rawRow.option_a, rawRow.option_b, rawRow.option_c, rawRow.option_d]
        .filter((v: any) => v != null && String(v).trim() !== '')
        .map((v: any) => String(v));
    }

    let hiddenCount = 0;
    const rawHidden = p.hiddenCases || p.hidden_test_cases || p.hiddenTestCases;
    if (Array.isArray(rawHidden)) hiddenCount = rawHidden.length;
    else if (typeof rawHidden === 'string' && rawHidden.trim().startsWith('[')) {
      try {
        const parsedHidden = JSON.parse(rawHidden);
        if (Array.isArray(parsedHidden)) hiddenCount = parsedHidden.length;
      } catch {}
    }

    const descriptionText = p.description || p.questionText || qStr;
    const defaultAptTitle = descriptionText.length > 72 ? `${descriptionText.slice(0, 69)}...` : descriptionText;

    return {
      title: p.title || (isAptitude ? defaultAptTitle || 'Aptitude Question' : 'Untitled'),
      description: descriptionText,
      difficulty: p.difficulty || 'Medium',
      inputFormat: p.inputFormat || '',
      outputFormat: p.outputFormat || '',
      testCases: p.testCases || p.cases || [],
      hiddenCount,
      isAptitude,
      questionType,
      options,
      imageUrl: p.imageUrl || rawRow?.image_url || '',
    };
  } catch {
    return {
      title: 'Untitled',
      description: qStr,
      difficulty: 'Medium',
      inputFormat: '',
      outputFormat: '',
      testCases: [],
      hiddenCount: 0,
      isAptitude: rawRow?.question_type === 'fill_blank',
      questionType: (rawRow?.question_type === 'fill_blank' ? 'fill_blank' : 'mcq') as 'mcq' | 'fill_blank',
      options: [] as string[],
      imageUrl: rawRow?.image_url || '',
    };
  }
};

const isAptitudeRow = (q?: any): boolean => {
  if (!q) return false;
  return parseQuestion(q.question || '{}', q).isAptitude;
};

const normCtxDept = (v: unknown) => String(v || '').replace(/[\s()._-]/g, '').toLowerCase();
const normCtxYear = (v: unknown) =>
  String(v || '').toLowerCase().replace(/[\s()._-]/g, '').replace(/year|st|nd|rd|th/g, '');
const normCtxSem = (v: unknown) => {
  const c = String(v || '').toLowerCase().replace(/[\s()._-]/g, '').replace(/semester|sem/g, '');
  if (c === 'i' || c === '1') return '1';
  if (c === 'ii' || c === '2') return '2';
  return c;
};
const normCtxSection = (v: unknown) =>
  String(v || '').toLowerCase().replace(/section/g, '').replace(/[^a-z0-9]/g, '');
const isGlobalSection = (v: unknown) => {
  const n = normCtxSection(v);
  return n === 'all' || n === 'global';
};
const normalizeExamDateOnly = (raw: unknown): string => {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T00:00:00(?:\.0+)?Z?$/i.test(str)) return str.slice(0, 10);
  const dt = new Date(str);
  if (!isNaN(dt.getTime())) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
};

const formatTime = (seconds: number) => {
  const safe = Math.max(0, Number.isFinite(seconds) ? Math.floor(seconds) : 0);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

const formatTimeParts = (seconds: number) => {
  const safe = Math.max(0, Number.isFinite(seconds) ? Math.floor(seconds) : 0);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return {
    formattedHours: hours.toString().padStart(2, '0'),
    formattedMinutes: minutes.toString().padStart(2, '0'),
    formattedSeconds: secs.toString().padStart(2, '0'),
  };
};

const ResizeHandle = ({ dir }: { dir: 'h' | 'v' }) => (
  <PanelResizeHandle style={{ width: dir === 'h' ? '2px' : '100%', height: dir === 'v' ? '2px' : '100%', cursor: dir === 'h' ? 'col-resize' : 'row-resize' }}>
    <Box sx={{ width: '100%', height: '100%', bgcolor: 'rgba(255,255,255,0.05)', transition: '0.2s', '&:hover': { bgcolor: '#2affff', boxShadow: '0 0 10px rgba(42, 255, 255, 0.5)' } }} />
  </PanelResizeHandle>
);

const DiffBadge = ({ d }: { d: string }) => {
  const colors: any = { Easy: '#22c55e', Medium: '#f59e0b', Hard: '#ef4444' };
  return <Chip label={d.toUpperCase()} size="small" sx={{ height: 20, bgcolor: 'rgba(0,0,0,0.4)', color: colors[d] || '#71717a', border: `1px solid ${colors[d] || '#71717a'}80`, fontWeight: 900, fontSize: '0.6rem', letterSpacing: 1 }} />;
};

const MonoBox = ({ children, error, sx }: any) => (
  <Box sx={{ p: 1.5, bgcolor: 'rgba(9, 9, 11, 0.8)', border: `1px solid ${error ? 'rgba(248,113,113,0.3)' : 'rgba(255,255,255,0.08)'}`, borderRadius: '10px', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem', color: error ? '#fca5a5' : '#fff', whiteSpace: 'pre-wrap', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.5)', ...sx }}>{children}</Box>
);

export default function CodingExams() {
  const { student, logout, isAuthenticated } = useStudentAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [loading, setLoading] = useState(true);
  const [activeExams, setActiveExams] = useState<AvailableExam[]>([]);
  const [selectedExam, setSelectedExam] = useState<AvailableExam | null>(() => {
    const saved = localStorage.getItem('codingExamSelected');
    return saved ? JSON.parse(saved) : null;
  });
  const [showAttemptedDialog, setShowAttemptedDialog] = useState(false);
  const [examResultSummary, setExamResultSummary] = useState<{
    examTitle: string;
    solvedCount: number;
    totalCount: number;
    questionStatuses: { title: string; status: 'solved' | 'failed' | 'unattempted'; isAptitude?: boolean }[];
  } | null>(null);
  const [questions, setQuestions] = useState<any[]>(() => {
    const saved = localStorage.getItem('codingExamQuestions');
    return saved ? JSON.parse(saved) : [];
  });
  const [idx, setIdx] = useState<number | null>(() => {
    const saved = localStorage.getItem('codingExamIdx');
    return saved ? (saved === 'null' ? null : parseInt(saved, 10)) : null;
  });
  const [codes, setCodes] = useState<Record<number, string>>(() => {
    const saved = localStorage.getItem('codingExamCodes');
    return saved ? JSON.parse(saved) : {};
  });
  const [solvedStatus, setSolvedStatus] = useState<Record<number, 'solved' | 'failed'>>(() => {
    const saved = localStorage.getItem('codingExamSolvedStatus');
    return saved ? JSON.parse(saved) : {};
  });
  
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<CodingRuntimeLanguage>(() => {
    const locked = localStorage.getItem('codingExamLockedLanguage');
    if (locked) {
      if (locked === 'java') return 'java';
      if (locked === 'cpp') return 'cpp';
      if (locked === 'c') return 'c';
      if (locked === 'data_structures_c') return 'data_structures_c';
      if (locked === 'js') return 'js';
    }
    return 'python';
  });
  const [timeLeft, setTimeLeft] = useState(() => {
    const savedEndTime = localStorage.getItem('codingExamEndTime');
    if (savedEndTime) {
      const remaining = Math.max(0, Math.floor((parseInt(savedEndTime, 10) - Date.now()) / 1000));
      return remaining;
    }
    return 0;
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [leftTab, setLeftTab] = useState(0);
  const [bottomTab, setBottomTab] = useState(0);
  const [examSettings, setExamSettings] = useState(() => {
    const saved = localStorage.getItem('codingExamSettings');
    return saved ? JSON.parse(saved) : { 
      enableCopyPaste: true, 
      autoSubmitTabSwitch: false 
    };
  });
  
  const [filterDept, setFilterDept] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterSem, setFilterSem] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterSubject, setFilterSubject] = useState('');

  const departments = useMemo(() => {
    const set = new Set<string>();
    activeExams.forEach(e => { if (e.department) set.add(e.department); });
    return Array.from(set).sort();
  }, [activeExams]);

  const years = useMemo(() => {
    const set = new Set<string>();
    activeExams.forEach(e => { if (e.year) set.add(e.year); });
    return Array.from(set).sort();
  }, [activeExams]);

  const semesters = useMemo(() => {
    const set = new Set<string>();
    activeExams.forEach(e => { if (e.semester) set.add(e.semester); });
    return Array.from(set).sort();
  }, [activeExams]);

  const sections = useMemo(() => {
    const set = new Set<string>();
    activeExams.forEach(e => { if (e.section) set.add(e.section); });
    return Array.from(set).sort();
  }, [activeExams]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    activeExams.forEach(e => { if (e.subject) set.add(e.subject); });
    return Array.from(set).sort();
  }, [activeExams]);

  const isMaster = !!student?.isMaster;
  const dashboardPath = student?.isMaster ? '/student/master-dashboard' : '/student/dashboard';

  const examsToDisplay = useMemo(() => {
    if (isMaster) {
      return activeExams.filter(e => {
        if (filterDept && e.department !== filterDept) return false;
        if (filterYear && e.year !== filterYear) return false;
        if (filterSem && e.semester !== filterSem) return false;
        if (filterSection && e.section !== filterSection && !(!isGlobalSection(filterSection) && isGlobalSection(e.section))) {
          return false;
        }
        if (filterSubject && e.subject !== filterSubject) return false;
        return true;
      });
    } else {
      return activeExams;
    }
  }, [isMaster, activeExams, filterDept, filterYear, filterSem, filterSection, filterSubject]);

  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompiling, setIsCompiling] = useState(false);
  const [lockedLanguage, setLockedLanguage] = useState<string | null>(() => {
    const saved = localStorage.getItem('codingExamLockedLanguage');
    return saved && ML_DOMAINS.includes(saved) ? saved : null;
  });
  const [questionLanguages, setQuestionLanguages] = useState<Record<number, CodingRuntimeLanguage>>(() =>
    readStoredJson('codingExamLanguages', {})
  );
  const [savedQuestions, setSavedQuestions] = useState<Record<number, boolean>>(() =>
    readStoredJson('codingExamSavedQuestions', {})
  );
  const [editedQuestions, setEditedQuestions] = useState<Record<number, boolean>>(() =>
    readStoredJson('codingExamEditedQuestions', {})
  );
  const [ranQuestions, setRanQuestions] = useState<Record<number, boolean>>(() =>
    readStoredJson('codingExamRanQuestions', {})
  );
  const [runSnapshots, setRunSnapshots] = useState<Record<number, RunSnapshot>>(() =>
    readStoredJson('codingExamRunSnapshots', {})
  );
  const [dbSubmittedQuestions, setDbSubmittedQuestions] = useState<Record<number, boolean>>({});
  const [aptitudeAnswers, setAptitudeAnswers] = useState<Record<number, string>>(() =>
    readStoredJson('codingExamAptitudeAnswers', {})
  );
  const [visitedQuestions, setVisitedQuestions] = useState<Record<number, boolean>>(() =>
    readStoredJson('codingExamVisitedQuestions', {})
  );
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>(() =>
    readStoredJson('codingExamMarkedForReview', {})
  );
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const clearCodingExamStorage = () => {
    localStorage.removeItem('codingExamSelected');
    localStorage.removeItem('codingExamQuestions');
    localStorage.removeItem('codingExamIdx');
    localStorage.removeItem('codingExamCodes');
    localStorage.removeItem('codingExamLanguages');
    localStorage.removeItem('codingExamSolvedStatus');
    localStorage.removeItem('codingExamSavedQuestions');
    localStorage.removeItem('codingExamEditedQuestions');
    localStorage.removeItem('codingExamRanQuestions');
    localStorage.removeItem('codingExamRunSnapshots');
    localStorage.removeItem('codingExamAptitudeAnswers');
    localStorage.removeItem('codingExamVisitedQuestions');
    localStorage.removeItem('codingExamMarkedForReview');
    localStorage.removeItem('codingExamEndTime');
    localStorage.removeItem('codingExamLockedLanguage');
    localStorage.removeItem('codingExamSettings');
  };

  useEffect(() => {
    if (selectedExam) {
      localStorage.setItem('codingExamSelected', JSON.stringify(selectedExam));
    } else {
      localStorage.removeItem('codingExamSelected');
    }
  }, [selectedExam]);

  useEffect(() => {
    if (questions && questions.length > 0) {
      localStorage.setItem('codingExamQuestions', JSON.stringify(questions));
    } else {
      localStorage.removeItem('codingExamQuestions');
    }
  }, [questions]);

  useEffect(() => {
    localStorage.setItem('codingExamIdx', idx === null ? 'null' : idx.toString());
  }, [idx]);

  useEffect(() => {
    localStorage.setItem('codingExamCodes', JSON.stringify(codes));
  }, [codes]);

  useEffect(() => {
    localStorage.setItem('codingExamLanguages', JSON.stringify(questionLanguages));
  }, [questionLanguages]);

  useEffect(() => {
    localStorage.setItem('codingExamSolvedStatus', JSON.stringify(solvedStatus));
  }, [solvedStatus]);

  useEffect(() => {
    localStorage.setItem('codingExamSavedQuestions', JSON.stringify(savedQuestions));
  }, [savedQuestions]);

  useEffect(() => {
    localStorage.setItem('codingExamEditedQuestions', JSON.stringify(editedQuestions));
  }, [editedQuestions]);

  useEffect(() => {
    localStorage.setItem('codingExamRanQuestions', JSON.stringify(ranQuestions));
  }, [ranQuestions]);

  useEffect(() => {
    localStorage.setItem('codingExamRunSnapshots', JSON.stringify(runSnapshots));
  }, [runSnapshots]);

  useEffect(() => {
    localStorage.setItem('codingExamAptitudeAnswers', JSON.stringify(aptitudeAnswers));
  }, [aptitudeAnswers]);

  useEffect(() => {
    localStorage.setItem('codingExamVisitedQuestions', JSON.stringify(visitedQuestions));
  }, [visitedQuestions]);

  useEffect(() => {
    localStorage.setItem('codingExamMarkedForReview', JSON.stringify(markedForReview));
  }, [markedForReview]);

  useEffect(() => {
    if (idx !== null) {
      setVisitedQuestions((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
    }
  }, [idx]);

  useEffect(() => {
    if (lockedLanguage) {
      localStorage.setItem('codingExamLockedLanguage', lockedLanguage);
    } else {
      localStorage.removeItem('codingExamLockedLanguage');
    }
  }, [lockedLanguage]);

  useEffect(() => {
    localStorage.setItem('codingExamSettings', JSON.stringify(examSettings));
  }, [examSettings]);
  
  const [results, setResults] = useState<any[]>([]);
  const [runSummary, setRunSummary] = useState<any>(null);
  const [statusText, setStatusText] = useState('');
  const [statusType, setStatusType] = useState<'success' | 'error' | null>(null);
  const [customIn, setCustomIn] = useState('');
  const [customOut, setCustomOut] = useState<any>(null);
  const [isCustomRun, setIsCustomRun] = useState(false);

  // ── ML/CVPR/RL output state ──
  const [mlGraphs,   setMlGraphs]   = useState<any[]>([]);
  const [mlImages,   setMlImages]   = useState<any[]>([]);
  const [mlMetrics,  setMlMetrics]  = useState<any>({});
  const [mlAudio,    setMlAudio]    = useState<any[]>([]);
  const [mlExecId,  setMlExecId]  = useState<number | null>(null);
  const [execHistory, setExecHistory] = useState<any[]>([]);
  const [questionDatasets, setQuestionDatasets] = useState<any[]>([]);
  const [isMLDomain, setIsMLDomain] = useState(false);
  const [autoGrade,  setAutoGrade]  = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Execution lifecycle status for UI
  type ExecStatus = 'IDLE' | 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'SECURITY_BLOCKED' | 'RATE_LIMITED';
  const [execStatus,       setExecStatus]       = useState<ExecStatus>('IDLE');
  const [submissionLocked, setSubmissionLocked] = useState(false);
  const [aiSuspected,      setAiSuspected]      = useState(false);

  // Sync isMLDomain whenever lockedLanguage changes
  useEffect(() => {
    setIsMLDomain(!!lockedLanguage && ML_DOMAINS.includes(lockedLanguage));
  }, [lockedLanguage]);

  // ── ML shim offset: the shim prepends ~65 lines before student code ──────────
  // Error "line 66" in combined file = student's line 1. Subtract offset for display.
  const ML_SHIM_LINES = 65;
  const adjustLine = (rawLine: string | undefined): string => {
    if (!rawLine) return '?';
    const n = parseInt(rawLine, 10);
    if (isNaN(n)) return '?';
    if (isMLDomain && n > ML_SHIM_LINES) return String(n - ML_SHIM_LINES);
    return String(n);
  };

  // ── Fetch available exams ──
  useEffect(() => {
    if (!isAuthenticated) { navigate('/student/login'); return; }
    (async () => {
      setLoading(true);
      try {
        const res = await studentAuthAPI.getAvailableCodingExams();
        setActiveExams(Array.isArray(res) ? res : []);
      } catch (err) { toast({ title: 'Sync Error', description: 'Failed to fetch coding assessments.', variant: 'destructive' }); }
      finally { setLoading(false); }
    })();
  }, [isAuthenticated, navigate]);

  const timerEffectRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const aptitudeAnswersRef = useRef<Record<number, string>>(aptitudeAnswers);
  aptitudeAnswersRef.current = aptitudeAnswers;
  const submitEntireExamRef = useRef<(forceNavigate?: boolean) => Promise<void>>(async () => {});

  const updateAptitudeDraft = (qIndex: number, value?: string) => {
    const next = { ...aptitudeAnswersRef.current };
    if (value === undefined) {
      delete next[qIndex];
    } else {
      next[qIndex] = value;
    }
    aptitudeAnswersRef.current = next;
    try {
      localStorage.setItem('codingExamAptitudeAnswers', JSON.stringify(next));
    } catch {}
    setAptitudeAnswers(next);
    if (value !== undefined) {
      setEditedQuestions((prev) => ({ ...prev, [qIndex]: true }));
    }
  };

  // ── Browser Fullscreen Handler ──
  useEffect(() => {
    if (isFullscreen) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => setIsFullscreen(false));
      }
    } else {
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // ── Timer Effect ──
  useEffect(() => {
    if (selectedExam && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          const savedEndTime = localStorage.getItem('codingExamEndTime');
          if (savedEndTime) {
            const remaining = Math.max(0, Math.floor((parseInt(savedEndTime, 10) - Date.now()) / 1000));
            return remaining;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
    if (selectedExam && timeLeft === 0 && !timerEffectRef.current) { 
        timerEffectRef.current = true;
        toast({ title: 'Time Expired', description: 'Exam time limit reached. Auto-submitting active draft...', variant: 'destructive' });
        const hasAptDraft = Object.values(aptitudeAnswersRef.current).some((v) => String(v ?? '').trim() !== '');
        if (idx !== null || Object.keys(codes).length > 0 || hasAptDraft) {
          submitEntireExamRef.current(true);
        } else {
          clearCodingExamStorage();
          navigate(dashboardPath);
        }
    }
  }, [selectedExam, timeLeft, idx]);

  // ── Start specific exam ──
  const handleStartExam = async (exam: AvailableExam) => {
    setLoading(true);
    try {


      const ctxParams = student?.isMaster
        ? {
            department: exam.department,
            section:    exam.section,
            year:       exam.year,
            semester:   exam.semester,
          }
        : {
            department: student?.department,
            section:    student?.section,
            year:       student?.year,
            semester:   student?.semester,
          };
      console.log('[Student CodingExams] requesting with section:', ctxParams.section, 'dept:', ctxParams.department, 'year:', ctxParams.year, 'sem:', ctxParams.semester);
      const data = await studentAPI.getCodingQuestions('exam', ctxParams);
      console.log('[Student CodingExams] fetched count:', Array.isArray(data) ? data.length : 0, 'sections:', Array.isArray(data) ? [...new Set(data.map((q:any)=>q.section))] : []);
      if (Array.isArray(data)) {
        const examDateFromId = String(exam.id || '').split('_')[0];
        const examDateStr = normalizeExamDateOnly(exam.exam_date) || (examDateFromId && examDateFromId !== 'no-date' ? examDateFromId : '');

        const filtered = data.filter(q => {
            let parsed: any = {};
            try { parsed = JSON.parse(q.question); } catch {}
            if (parsed.isActive !== true && parsed.isLive !== true) return false;

            const qDateStr = normalizeExamDateOnly(q.exam_date);
            if (examDateStr) {
              if (qDateStr !== examDateStr) return false;
            } else if (qDateStr) {
              return false;
            }

            const assigned = Array.isArray(parsed.assignedStudents)
              ? parsed.assignedStudents.map((r: any) => String(r || '').trim().toUpperCase()).filter(Boolean)
              : [];
            const hasAssignedList = assigned.length > 0;
            const roll = student?.rollNumber?.trim().toUpperCase();
            const isExplicitlyAssigned = Boolean(roll && assigned.includes(roll));
            const isMasterUser = !!student?.isMaster;

            if (hasAssignedList && !isExplicitlyAssigned && !isMasterUser) {
                return false;
            }

            if (isExplicitlyAssigned) return true;

            if (normCtxDept(q.department) !== normCtxDept(exam.department)) return false;
            if (normCtxYear(q.year) !== normCtxYear(exam.year)) return false;
            if (normCtxSem(q.semester) !== normCtxSem(exam.semester)) return false;

            const qIsGlobal = isGlobalSection(q.section);
            if (isGlobalSection(exam.section)) {
              return qIsGlobal;
            }
            return qIsGlobal || normCtxSection(q.section) === normCtxSection(exam.section);
        });

        if (student?.id && !student?.isMaster && filtered.length > 0) {
          const subRes = await codingAPI.getSubmissions(student.id, undefined, exam.id);
          const uniqueSubmittedIds = new Set(
            (Array.isArray(subRes?.submissions) ? subRes.submissions : [])
              .map((sub: any) => Number(sub.question_id ?? sub.questionId))
              .filter((qid: number) => Number.isFinite(qid) && qid > 0)
          );
          if (uniqueSubmittedIds.size >= filtered.length) {
            toast({
              title: 'Already Attempted',
              description: 'You already completed this examination.',
              variant: 'destructive'
            });
            setShowAttemptedDialog(true);
            setLoading(false);
            return;
          }
        }

        if (filtered.length > 0) {
          const codingQs = filtered.filter((q) => !isAptitudeRow(q));
          const settingsSource =
            codingQs.find((q) => !isGlobalSection(q.section)) ||
            codingQs[0] ||
            filtered.find((q) => !isGlobalSection(q.section)) ||
            filtered[0];
          const firstP = JSON.parse(settingsSource.question);
          let finalQs = filtered;
          if (firstP.shuffleLogic) {
             finalQs = [...filtered].sort(() => Math.random() - 0.5);
          }
          setQuestions(finalQs);
          setSelectedExam(exam);
          setExamSettings({
              enableCopyPaste: firstP.enableCopyPaste !== false,
              autoSubmitTabSwitch: firstP.autoSubmitTabSwitch === true
          });

          const mlQuestion = codingQs.find((q) => {
            try {
              const p = JSON.parse(q.question);
              return p.programmingLanguage && ML_DOMAINS.includes(p.programmingLanguage);
            } catch {
              return false;
            }
          });
          const progLang: string | undefined = mlQuestion
            ? JSON.parse(mlQuestion.question).programmingLanguage
            : (codingQs.length > 0 ? firstP.programmingLanguage : undefined);
          const isMlDomainExam = !!progLang && ML_DOMAINS.includes(progLang);
          let resolvedLang: typeof language = 'python';
          if (progLang) {
            if (isMlDomainExam) {
              resolvedLang = 'python';
            } else if (progLang === 'java') {
              resolvedLang = 'java';
            } else if (progLang === 'cpp') {
              resolvedLang = 'cpp';
            } else if (progLang === 'c') {
              resolvedLang = 'c';
            } else if (progLang === 'data_structures_c') {
              resolvedLang = 'data_structures_c';
            } else if (progLang === 'js') {
              resolvedLang = 'js';
            } else {
              resolvedLang = 'python';
            }
          }
          setLanguage(resolvedLang);
          if (isMlDomainExam && progLang) {
            setLockedLanguage(progLang);
            console.log('[Student CodingExams] ML Domain active:', progLang, '→ runtime:', resolvedLang);
          } else {
            setLockedLanguage(null);
            localStorage.removeItem('codingExamLockedLanguage');
          }

          setIdx(0);
          try {
            if (document.documentElement.requestFullscreen) {
              document.documentElement.requestFullscreen();
            }
          } catch (e) { console.warn('Fullscreen request failed', e); }

          setCodes({});
          setQuestionLanguages({});
          setSolvedStatus({});
          setSavedQuestions({});
          setEditedQuestions({});
          setRanQuestions({});
          setRunSnapshots({});
          setDbSubmittedQuestions({});
          aptitudeAnswersRef.current = {};
          setAptitudeAnswers({});
          setVisitedQuestions({ 0: true });
          setMarkedForReview({});
          setResults([]);
          setRunSummary(null);
          setStatusText('');
          setStatusType(null);
          setCustomOut(null);
          setExecStatus('IDLE');
          timerEffectRef.current = false;
          isSubmittingRef.current = false;
          const timeLimitMins = Number(exam.time_limit) > 0 ? Number(exam.time_limit) : 60;
          const endTime = Date.now() + timeLimitMins * 60 * 1000;
          localStorage.setItem('codingExamEndTime', endTime.toString());
          setTimeLeft(timeLimitMins * 60);
          setCode(DEFAULT_CODE[resolvedLang] || '');
          toast({ title: 'Assessment Started', description: `Good luck with your ${exam.subject} exam.` });
        } else {
          toast({ title: 'Error', description: 'No questions assigned for this assessment.', variant: 'destructive' });
        }
      }
    } catch (err) { toast({ title: 'Error', description: 'Failed to initialize exam workspace.', variant: 'destructive' }); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (location.state?.autoStartExam && student) {
      handleStartExam(location.state.autoStartExam);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, student]);

  // ── Load datasets when question changes ──
  useEffect(() => {
    if (idx === null || !questions[idx] || isAptitudeRow(questions[idx])) {
      setQuestionDatasets([]);
      return;
    }
    const qId = questions[idx]?.id;
    if (!qId) return;
    mlExecAPI.getDatasets(qId).then((r: any) => {
      setQuestionDatasets(Array.isArray(r?.datasets) ? r.datasets : []);
    }).catch(() => {});
  }, [idx]);

  // ── Load execution history + submission lock status when question changes ──
  useEffect(() => {
    if (!student?.id || idx === null || !questions[idx]) return;
    const curQ = questions[idx];
    if (isAptitudeRow(curQ)) {
      setSubmissionLocked(Boolean(dbSubmittedQuestions[idx]));
      setExecHistory([]);
      setMlGraphs([]); setMlImages([]); setMlMetrics({}); setAutoGrade(null); setMlAudio([]);
      setAiSuspected(false); setExecStatus('IDLE');
      return;
    }

    const qId  = curQ?.id;
    const eId  = selectedExam?.id ? String(selectedExam.id) : undefined;

    mlExecAPI.getHistory(student.id, { limit: 10, questionId: String(qId) }).then((r: any) => {
      setExecHistory(Array.isArray(r?.history) ? r.history : []);
    }).catch(() => {});

    if (qId && eId) {
      mlExecAPI.getSubmissionStatus(student.id, qId, eId).then((r: any) => {
        setSubmissionLocked(!!r?.locked);
        if (r?.locked) {
          setSolvedStatus(prev => ({ ...prev, [idx]: 'solved' }));
          setDbSubmittedQuestions(prev => ({ ...prev, [idx]: true }));
        }
      }).catch(() => {});
    }

    setMlGraphs([]); setMlImages([]); setMlMetrics({}); setAutoGrade(null); setMlAudio([]);
    setAiSuspected(false); setExecStatus('IDLE');
  }, [idx, student?.id]);

  // Sync editor language and code state when switching questions
  useEffect(() => {
    if (idx !== null && questions[idx] && !isAptitudeRow(questions[idx]) && !(lockedLanguage && ML_DOMAINS.includes(lockedLanguage))) {
      const savedLang = questionLanguages[idx];
      if (savedLang && savedLang !== language) {
        setLanguage(savedLang);
      }
    }
  }, [idx]);

  useEffect(() => {
    if (idx !== null && questions[idx] && !isAptitudeRow(questions[idx])) {
      const savedCode = codes[idx] || '';
      if (savedCode) {
        setCode(savedCode);
      } else {
        setCode(DEFAULT_CODE[language] || '');
      }
    }
  }, [idx, questions, codes, language]);

  // Pre-populate solvedStatus for all questions when selectedExam is loaded
  useEffect(() => {
    if (!selectedExam || !student?.id || student.isMaster || questions.length === 0) return;

    codingAPI.getSubmissions(student.id, undefined, selectedExam.id).then((res: any) => {
      if (res && Array.isArray(res.submissions)) {
        const newSolvedStatus: Record<number, 'solved' | 'failed'> = {};
        const newDbSubmitted: Record<number, boolean> = {};
        res.submissions.forEach((sub: any) => {
          const qIdx = questions.findIndex(q => q.id === sub.question_id || q.id === sub.questionId);
          if (qIdx !== -1) {
            newSolvedStatus[qIdx] =
              Number(sub.score) >= 100 || sub.status === 'Accepted' ? 'solved' : 'failed';
            newDbSubmitted[qIdx] = true;
          }
        });
        setSolvedStatus(prev => ({ ...prev, ...newSolvedStatus }));
        setDbSubmittedQuestions(prev => ({ ...prev, ...newDbSubmitted }));
      }
    }).catch(err => console.error('Failed to sync submissions:', err));
  }, [selectedExam, student?.id, questions]);

  // ── Anti-Cheat Logic ──
  useEffect(() => {
    if (!selectedExam) return;

    const handleCopyPaste = (e: ClipboardEvent) => {
      if (!examSettings.enableCopyPaste) {
        e.preventDefault();
        toast({ title: 'Action Blocked', description: 'Copy-Paste is disabled for this examination.', variant: 'destructive' });
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && examSettings.autoSubmitTabSwitch && idx !== null && !isSubmittingRef.current) {
        toast({ title: 'Violation Detected', description: 'Tab switching detected. Auto-submitting exam...', variant: 'destructive' });
        submitEntireExamRef.current(true);
      }
    };

    window.addEventListener('copy', handleCopyPaste);
    window.addEventListener('paste', handleCopyPaste);
    window.addEventListener('cut', handleCopyPaste);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('copy', handleCopyPaste);
      window.removeEventListener('paste', handleCopyPaste);
      window.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [selectedExam, examSettings, idx]);

  const finishExamWithSummary = (finalSolvedStatus: Record<number, 'solved' | 'failed'>) => {
    const totalCount = Math.max(questions.length, 1);
    const questionStatuses = questions.map((q, qIndex) => {
      const p = parseQuestion(q.question, q);
      return {
        title: p.title || `Question ${qIndex + 1}`,
        status: finalSolvedStatus[qIndex] || ('unattempted' as const),
        isAptitude: p.isAptitude,
      };
    });
    const solvedCount = questionStatuses.filter((item) => item.status === 'solved').length;
    const examTitle = selectedExam?.subject || 'Coding Assessment';

    if (document.exitFullscreen && document.fullscreenElement) {
      try {
        document.exitFullscreen();
      } catch {}
    }
    clearCodingExamStorage();
    setIdx(null);
    setSelectedExam(null);
    setQuestions([]);
    setCodes({});
    setQuestionLanguages({});
    setSolvedStatus({});
    setSavedQuestions({});
    setEditedQuestions({});
    setRanQuestions({});
    setRunSnapshots({});
    setDbSubmittedQuestions({});
    aptitudeAnswersRef.current = {};
    setAptitudeAnswers({});
    setVisitedQuestions({});
    setMarkedForReview({});
    setShowSubmitConfirm(false);
    isSubmittingRef.current = false;
    setExamResultSummary({
      examTitle,
      solvedCount,
      totalCount,
      questionStatuses,
    });
  };

  const resetTransientQuestionOutput = () => {
    setResults([]);
    setRunSummary(null);
    setStatusText('');
    setStatusType(null);
    setCustomOut(null);
    setExecStatus('IDLE');
    setBottomTab(0);
  };

  const getEffectiveDrafts = () => {
    const curIsApt = idx !== null && isAptitudeRow(questions[idx]);
    const effectiveCodes = idx !== null && !curIsApt ? { ...codes, [idx]: code } : { ...codes };
    const effectiveLangs = idx !== null && !curIsApt ? { ...questionLanguages, [idx]: language } : { ...questionLanguages };
    return { effectiveCodes, effectiveLangs };
  };

  const isQuestionAttempted = (
    qIndex: number,
    draftCodes: Record<number, string>,
    curSolved: Record<number, 'solved' | 'failed'>,
  ) => {
    const curQ = questions[qIndex];
    if (isAptitudeRow(curQ)) {
      const val = aptitudeAnswersRef.current[qIndex] ?? aptitudeAnswers[qIndex] ?? '';
      return Boolean(String(val).trim()) || Boolean(curSolved[qIndex]);
    }
    if (
      editedQuestions[qIndex] ||
      savedQuestions[qIndex] ||
      ranQuestions[qIndex] ||
      Boolean(curSolved[qIndex]) ||
      !isDefaultTemplateCode(draftCodes[qIndex])
    ) {
      return true;
    }
    const anyOtherAttempted = questions.some(
      (otherQ, otherIdx) => {
        if (otherIdx === qIndex) return false;
        if (isAptitudeRow(otherQ)) {
          return Boolean(String(aptitudeAnswers[otherIdx] ?? '').trim()) || Boolean(curSolved[otherIdx]);
        }
        return (
          editedQuestions[otherIdx] ||
          savedQuestions[otherIdx] ||
          ranQuestions[otherIdx] ||
          Boolean(curSolved[otherIdx]) ||
          !isDefaultTemplateCode(draftCodes[otherIdx])
        );
      }
    );
    return qIndex === idx && !anyOtherAttempted && Boolean((draftCodes[qIndex] || '').trim());
  };

  // Evaluate a single question via ML sandbox or Judge0, optionally persisting the submission.
  const evaluateQuestionCode = async (
    qIndex: number,
    qCode: string,
    qLang: CodingRuntimeLanguage,
    options: { isSubmit: boolean; updateUi: boolean; forceEval?: boolean; tabSwitched?: boolean },
  ): Promise<{ passedCount: number; totalCount: number; allPassed: boolean; statusText: string; hiddenFailed?: boolean } | null> => {
    const curQ = questions[qIndex];
    if (!student || !curQ) return null;

    const parsed = parseQuestion(curQ.question);
    const testCases = parsed.testCases || [];
    const domain = lockedLanguage && ML_DOMAINS.includes(lockedLanguage) ? lockedLanguage : undefined;
    const isMlExec = Boolean(domain || (lockedLanguage && !SUPPORTED_LANGUAGES.includes(lockedLanguage as CodingRuntimeLanguage)));

    const cachedSnap = runSnapshots[qIndex];
    let snapshot: RunSnapshot | null =
      !options.forceEval && options.isSubmit && cachedSnap && cachedSnap.code === qCode && cachedSnap.language === qLang
        ? cachedSnap
        : null;
    let hiddenFailed = false;

    if (!snapshot) {
      if (isMlExec) {
        let dsType = qIndex === idx ? questionDatasets[0]?.dataset_type : undefined;
        if (!dsType && qIndex !== idx) {
          const dsRes: any = await mlExecAPI.getDatasets(curQ.id).catch(() => null);
          dsType = Array.isArray(dsRes?.datasets) ? dsRes.datasets[0]?.dataset_type : undefined;
        }

        const result = await mlExecAPI.runCode({
          code: qCode,
          language: qLang,
          domain: domain || undefined,
          stdin: testCases.map((tc: any) => tc.input || '').join('\n'),
          studentId: student.id,
          questionId: curQ.id,
          examId: selectedExam?.id ? String(selectedExam.id) : undefined,
          isSubmit: false,
          datasetType: dsType,
        });

        if (!result || result.error === true || result.error === 'true') {
          const status = result?.status || 'ERROR';
          if (options.updateUi) {
            if (status === 'RATE_LIMITED') {
              setExecStatus('RATE_LIMITED');
              toast({ title: '⏱ Rate Limited', description: result?.message || 'Too many requests. Please wait 60 seconds.', variant: 'destructive' });
            } else if (status === 'QUEUE_FULL' || status === 'QUEUE_TIMEOUT') {
              setExecStatus('RATE_LIMITED');
              toast({ title: '🔄 Server Busy', description: result?.message || 'Server is busy. Please try again.', variant: 'destructive' });
            } else if (status === 'SECURITY_BLOCKED') {
              setExecStatus('SECURITY_BLOCKED');
              setCustomOut({ stdout: '', stderr: result?.error || 'Code blocked.' });
              setStatusType('error');
              setStatusText('Security Blocked');
            } else {
              setExecStatus('FAILED');
              toast({ title: 'Execution Failed', description: result?.message || result?.error || 'Server returned an error.', variant: 'destructive' });
            }
          }
          return null;
        }

        const graphs = Array.isArray(result.graphs) ? result.graphs : [];
        const images = Array.isArray(result.images) ? result.images : [];
        const stdout = result?.stdout || '';
        const stderr = result?.stderr || result?.compileError || '';

        if (result?.status === 'SECURITY_BLOCKED') {
          if (options.updateUi) {
            setExecStatus('SECURITY_BLOCKED');
            setCustomOut({ stdout: '', stderr: result.error || 'Code blocked by security scanner.' });
            setStatusType('error');
            setStatusText('Security Blocked');
            setResults([{ testCase: 1, passed: false, status: 'Security Blocked', actualOutput: '', error: result.error || 'Dangerous import detected.' }]);
          }
          return { passedCount: 0, totalCount: Math.max(testCases.length, 1), allPassed: false, statusText: 'Security Blocked' };
        }

        const statusOk = !stderr && result?.status !== 'Failed' && result?.status !== 'TIMEOUT';
        const timedOut = result?.timedOut || result?.status === 'TIMEOUT';

        let passedCount = 0;
        let detailedResults: any[] = [];
        let finalStatusOk = statusOk;

        if (statusOk && testCases.length > 0) {
          for (let i = 0; i < testCases.length; i++) {
            const expected = (testCases[i].output || '').trim();
            const expectedLines = expected.split('\\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
            const isPassed = expectedLines.length === 0 ? true : expectedLines.every((line: string) => stdout.includes(line));
            if (isPassed) passedCount++;
            detailedResults.push({
              testCase: i + 1,
              passed: isPassed,
              status: isPassed ? 'Accepted' : 'Wrong Answer',
              actualOutput: stdout,
              expectedOutput: expected,
              error: '',
            });
          }
          finalStatusOk = passedCount === testCases.length;
        } else {
          passedCount = statusOk ? 1 : 0;
          detailedResults = [{ testCase: 1, passed: statusOk, status: statusOk ? 'Accepted' : 'Failed', actualOutput: stdout, error: stderr }];
        }

        const totalTC = testCases.length > 0 ? testCases.length : 1;
        const resolvedStatusText = finalStatusOk ? 'Accepted' : timedOut ? 'Timed Out' : 'Failed';

        if (options.updateUi) {
          setMlGraphs(graphs);
          setMlImages(images);
          setMlMetrics(result.metrics || {});
          setMlAudio(result.audioOut || []);
          setAutoGrade(result.autoGrade || null);
          if (result?.executionId) setMlExecId(result.executionId);
          if (result?.aiSuspected) setAiSuspected(true);
          setExecStatus(timedOut ? 'TIMEOUT' : statusOk ? 'SUCCESS' : 'FAILED');
          setCustomOut({ stdout, stderr });
          setStatusType(finalStatusOk ? 'success' : 'error');
          setStatusText(resolvedStatusText);
          setResults(detailedResults);
          setRunSummary({ passed: passedCount, total: totalTC });
          if (graphs.length > 0) { setTimeout(() => setBottomTab(3), 300); }
          else if (images.length > 0) { setTimeout(() => setBottomTab(4), 300); }
        }

        snapshot = {
          code: qCode,
          language: qLang,
          passedCount,
          totalCount: totalTC,
          allPassed: finalStatusOk,
          statusText: resolvedStatusText,
          stdout,
          stderr,
          executionTime: result?.executionTimeMs || 0,
        };
      } else {
        const evalRes = await codingAPI.runCode({
          code: qCode,
          language: qLang,
          questionId: curQ.id,
          isSubmit: options.isSubmit,
          includeHidden: true,
          studentId: student.id,
          examId: selectedExam?.id ? String(selectedExam.id) : undefined,
        });

        const rawResults = Array.isArray(evalRes?.detailedResults) ? evalRes.detailedResults : [];
        const detailedResults = rawResults.map((r: any) => ({
          testCase: r.testCase,
          passed: Boolean(r.passed),
          status: r.status || (r.passed ? 'Accepted' : 'Wrong Answer'),
          actualOutput: r.actualOutput || '',
          expectedOutput: r.expectedOutput || '',
          error: r.compileError || r.runtimeError || r.error || '',
          isHidden: Boolean(r.isHidden),
        }));

        const totalCount = Number(evalRes?.total) || detailedResults.length || 1;
        const passedCount = Number(evalRes?.passed) || 0;
        const allPassed =
          evalRes?.result === 'Accepted' &&
          passedCount >= totalCount &&
          detailedResults.every((r: any) => r.passed);
        const finalStatus: 'success' | 'error' = allPassed ? 'success' : 'error';
        const overallStatusText = allPassed
          ? 'Accepted'
          : (evalRes?.result || detailedResults.find((r: any) => !r.passed)?.status || 'Wrong Answer');

        const firstVisibleOut = detailedResults.find((r: any) => !r.isHidden && r.actualOutput)?.actualOutput || '';
        const firstErr = detailedResults.find((r: any) => r.error)?.error || '';
        hiddenFailed = detailedResults.some((r: any) => r.isHidden && !r.passed);

        const combinedStdout = detailedResults
          .map((r: any) => (!r.isHidden && r.actualOutput) ? `TC ${r.testCase}: ${r.actualOutput}` : '')
          .filter(Boolean)
          .join('\n');
        const combinedStderr = detailedResults
          .map((r: any) => r.error ? `TC ${r.testCase}: ${r.error}` : '')
          .filter(Boolean)
          .join('\n');

        if (options.updateUi) {
          setExecStatus(allPassed ? 'SUCCESS' : (overallStatusText === 'Time Limit Exceeded' ? 'TIMEOUT' : 'FAILED'));
          setResults(detailedResults);
          setStatusType(finalStatus);
          setStatusText(overallStatusText);
          setRunSummary({ passed: passedCount, total: totalCount });
          setCustomOut({ stdout: firstVisibleOut, stderr: firstErr });
        }

        snapshot = {
          code: qCode,
          language: qLang,
          passedCount,
          totalCount,
          allPassed,
          statusText: overallStatusText,
          stdout: combinedStdout,
          stderr: combinedStderr,
          executionTime: Number(evalRes?.execTime) || 0,
        };
      }

      setRunSnapshots((prev) => ({ ...prev, [qIndex]: snapshot! }));
      setRanQuestions((prev) => ({ ...prev, [qIndex]: true }));
      setSolvedStatus((prev) => ({
        ...prev,
        [qIndex]: snapshot!.allPassed ? 'solved' : 'failed',
      }));
    }

    if (options.isSubmit && snapshot) {
      const score = Math.round((snapshot.passedCount / Math.max(snapshot.totalCount, 1)) * 100);
      await codingAPI.saveSubmission({
        studentId: String(student.id),
        questionId: String(curQ.id),
        examId: String(selectedExam?.id),
        code: qCode,
        language: qLang,
        status: snapshot.allPassed ? 'Accepted' : snapshot.statusText || 'Failed',
        passedTestCases: snapshot.passedCount,
        totalTestCases: snapshot.totalCount,
        score,
        executionTime: snapshot.executionTime || 0,
        memory: 0,
        tabSwitched: Boolean(options.tabSwitched),
        stdout: snapshot.stdout || undefined,
        stderr: snapshot.stderr || undefined,
      } as any);
    }

    return {
      passedCount: snapshot.passedCount,
      totalCount: snapshot.totalCount,
      allPassed: snapshot.allPassed,
      statusText: snapshot.statusText,
      hiddenFailed,
    };
  };

  // Switch to another question index while preserving current code/language and clearing transient output.
  const navigateToQuestion = (
    targetIdx: number,
    explicitCodes?: Record<number, string>,
    explicitLangs?: Record<number, CodingRuntimeLanguage>,
  ) => {
    let nextCodes = explicitCodes ?? codes;
    let nextLangs = explicitLangs ?? questionLanguages;
    if (!explicitCodes && idx !== null && questions[idx] && !isAptitudeRow(questions[idx])) {
      nextCodes = { ...codes, [idx]: code };
      nextLangs = { ...questionLanguages, [idx]: language };
      setCodes(nextCodes);
      setQuestionLanguages(nextLangs);
    }

    setIdx(targetIdx);
    setVisitedQuestions((prev) => (prev[targetIdx] ? prev : { ...prev, [targetIdx]: true }));
    const targetQ = questions[targetIdx];
    if (targetQ && !isAptitudeRow(targetQ)) {
      const isMlLocked = !!lockedLanguage && ML_DOMAINS.includes(lockedLanguage);
      const targetLang = isMlLocked ? language : (nextLangs[targetIdx] || language);
      const targetCode = nextCodes[targetIdx] || DEFAULT_CODE[targetLang] || '';
      if (!isMlLocked) setLanguage(targetLang);
      setCode(targetCode);
    }
    resetTransientQuestionOutput();
  };

  const handleToggleReview = () => {
    if (idx === null) return;
    setMarkedForReview((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  // Save current question draft & language and advance to next question (if available).
  const handleSaveAndNext = () => {
    if (idx === null || !questions[idx]) return;
    const curIsApt = isAptitudeRow(questions[idx]);
    const nextCodes = curIsApt ? codes : { ...codes, [idx]: code };
    const nextLangs = curIsApt ? questionLanguages : { ...questionLanguages, [idx]: language };
    if (!curIsApt) {
      setCodes(nextCodes);
      setQuestionLanguages(nextLangs);
    }
    setSavedQuestions((prev) => ({ ...prev, [idx]: true }));

    if (idx < questions.length - 1) {
      const nextIdx = idx + 1;
      navigateToQuestion(nextIdx, nextCodes, nextLangs);
      toast({
        title: `Question ${idx + 1} Saved`,
        description: `Moved to Question ${nextIdx + 1} of ${questions.length}.`,
      });
    } else {
      toast({
        title: `Question ${idx + 1} Saved`,
        description: 'You are on the last question. Click Submit Test to submit your exam.',
      });
    }
  };

  // Preserve current question draft & language and move to the previous question.
  const handlePreviousQuestion = () => {
    if (idx === null || idx <= 0) return;
    const curIsApt = isAptitudeRow(questions[idx]);
    const nextCodes = curIsApt ? codes : { ...codes, [idx]: code };
    const nextLangs = curIsApt ? questionLanguages : { ...questionLanguages, [idx]: language };
    if (!curIsApt) {
      setCodes(nextCodes);
      setQuestionLanguages(nextLangs);
    }
    navigateToQuestion(idx - 1, nextCodes, nextLangs);
  };

  const handleRequestExamSubmit = () => {
    if (idx !== null && !isAptitudeRow(questions[idx])) {
      setCodes((prev) => ({ ...prev, [idx]: code }));
      setQuestionLanguages((prev) => ({ ...prev, [idx]: language }));
    }
    setShowSubmitConfirm(true);
  };

  const submitEntireExam = async (forceNavigate = false) => {
    if (!student || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setShowSubmitConfirm(false);
    setIsSubmitting(true);
    setExecStatus('PENDING');

    const { effectiveCodes, effectiveLangs } = getEffectiveDrafts();
    const nextSolvedStatus: Record<number, 'solved' | 'failed'> = { ...solvedStatus };

    try {
      const aptitudeItemsToSave: { qIndex: number; questionId: string; answer: string }[] = [];
      const codingIndicesToEvaluate: number[] = [];

      for (let i = 0; i < questions.length; i++) {
        const curQ = questions[i];
        const qIsApt = isAptitudeRow(curQ);

        if (qIsApt) {
          const latestAptMap = aptitudeAnswersRef.current;
          const aptAns = String(latestAptMap[i] ?? aptitudeAnswers[i] ?? '').trim();
          const wasAptTouched = Boolean(editedQuestions[i] || savedQuestions[i]) || aptAns !== '';
          if (dbSubmittedQuestions[i] && !wasAptTouched) {
            continue;
          }
          if (aptAns === '' && !isQuestionAttempted(i, effectiveCodes, nextSolvedStatus)) {
            continue;
          }
          aptitudeItemsToSave.push({
            qIndex: i,
            questionId: String(curQ.id),
            answer: aptAns,
          });
          continue;
        }

        const wasTouchedInSession =
          Boolean(editedQuestions[i] || savedQuestions[i] || ranQuestions[i]) ||
          !isDefaultTemplateCode(effectiveCodes[i]);

        // Preserve already-submitted DB questions that weren't modified in this session.
        if (dbSubmittedQuestions[i] && !wasTouchedInSession) {
          continue;
        }

        if (!isQuestionAttempted(i, effectiveCodes, nextSolvedStatus)) {
          continue;
        }

        codingIndicesToEvaluate.push(i);
      }

      // Persist all aptitude answers first in one batched atomic request (with retry + 404 fallback)
      if (aptitudeItemsToSave.length > 0) {
        const saveAllAptitude = async () => {
          try {
            return await codingAPI.saveAptitudeSubmissionsBulk({
              studentId: String(student.id),
              examId: selectedExam?.id ? String(selectedExam.id) : undefined,
              items: aptitudeItemsToSave.map(({ questionId, answer }) => ({ questionId, answer })),
              tabSwitched: forceNavigate,
            });
          } catch (bulkErr: any) {
            // Backward-compatible fallback if an older backend doesn't have /bulk yet
            if (bulkErr?.status === 404) {
              const results = await Promise.all(
                aptitudeItemsToSave.map(async (item) => {
                  const res = await codingAPI.saveAptitudeSubmission({
                    studentId: String(student.id),
                    questionId: item.questionId,
                    examId: selectedExam?.id ? String(selectedExam.id) : undefined,
                    answer: item.answer,
                    tabSwitched: forceNavigate,
                  });
                  return { questionId: Number(item.questionId), passed: Boolean(res?.passed) };
                })
              );
              return { success: true, results };
            }
            throw bulkErr;
          }
        };

        let bulkRes: any = null;
        try {
          bulkRes = await saveAllAptitude();
        } catch (firstErr) {
          await new Promise((resolve) => setTimeout(resolve, 400));
          try {
            bulkRes = await saveAllAptitude();
          } catch (retryErr) {
            if (!forceNavigate) {
              throw retryErr;
            }
            console.error('[Submit Exam] Forced submit aptitude save failed:', retryErr);
          }
        }

        if (bulkRes?.results && Array.isArray(bulkRes.results)) {
          const resultByQId = new Map<string, boolean>();
          for (const r of bulkRes.results) {
            resultByQId.set(String(r.questionId), Boolean(r.passed));
          }
          const savedAptFlags: Record<number, boolean> = {};
          for (const item of aptitudeItemsToSave) {
            const passed = resultByQId.get(item.questionId) ?? false;
            nextSolvedStatus[item.qIndex] = passed ? 'solved' : 'failed';
            savedAptFlags[item.qIndex] = true;
          }
          setDbSubmittedQuestions((prev) => ({ ...prev, ...savedAptFlags }));
        }
      }

      for (const i of codingIndicesToEvaluate) {
        const qLang = effectiveLangs[i] || language;
        const qCode = effectiveCodes[i] ?? DEFAULT_CODE[qLang] ?? '';

        try {
          const outcome = await evaluateQuestionCode(i, qCode, qLang, {
            isSubmit: true,
            updateUi: i === idx,
            tabSwitched: forceNavigate,
          });
          if (outcome) {
            nextSolvedStatus[i] = outcome.allPassed ? 'solved' : 'failed';
          }
        } catch (err) {
          console.error(`[Submit Exam] Failed to evaluate question ${i + 1}:`, err);
          nextSolvedStatus[i] = nextSolvedStatus[i] || 'failed';
        }
      }

      toast({
        title: 'Exam Submitted',
        description: `Submitted ${Object.keys(nextSolvedStatus).length} of ${questions.length} question(s).`,
      });
      finishExamWithSummary(nextSolvedStatus);
    } catch (err: any) {
      setExecStatus('FAILED');
      toast({
        title: 'Submission Failed',
        description: err?.message || 'Failed to submit your examination.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  };
  submitEntireExamRef.current = submitEntireExam;

  // ── Execution Logic (Run current problem) ──
  const execCode = async (mode: 'run' | 'submit', forceNavigate = false) => {
    if (mode === 'submit') {
      await submitEntireExam(forceNavigate);
      return;
    }
    if (!student || idx === null || !questions[idx]) return;
    setIsRunning(true);
    setExecStatus('PENDING');
    setBottomTab(0);
    setMlGraphs([]); setMlImages([]); setMlMetrics({}); setAutoGrade(null); setMlAudio([]);

    try {
      setExecStatus('RUNNING');
      const outcome = await evaluateQuestionCode(idx, code, language, {
        isSubmit: false,
        updateUi: true,
        forceEval: true,
      });

      if (outcome?.hiddenFailed) {
        toast({
          title: 'Hidden Test Cases Failed',
          description: `Visible sample passed, but ${outcome.passedCount}/${outcome.totalCount} total test cases passed. Hardcoded output will not be accepted.`,
          variant: 'destructive',
        });
      } else if (outcome?.allPassed) {
        toast({
          title: 'All Test Cases Passed',
          description: `${outcome.passedCount}/${outcome.totalCount} visible and hidden test cases passed.`,
        });
      }
    } catch (err: any) {
      setExecStatus('FAILED');
      setStatusType('error');
      setStatusText('Error');
      toast({ title: 'Execution Failed', description: err?.message || 'Internal kernel error during execution.', variant: 'destructive' });
    } finally {
      setIsRunning(false);
    }
  };

  const runCustom = async () => {
    if (idx === null || !questions[idx]) return;
    setIsCustomRun(true);
    setBottomTab(1); // CONSOLE
    try {
      const domain = lockedLanguage && ML_DOMAINS.includes(lockedLanguage) ? lockedLanguage : undefined;
      if (domain || (lockedLanguage && !SUPPORTED_LANGUAGES.includes(lockedLanguage as CodingRuntimeLanguage))) {
        const res = await mlExecAPI.runCode({
          code,
          language,
          domain: domain || undefined,
          stdin: customIn,
          studentId: student?.id,
          questionId: questions[idx].id,
          examId: selectedExam?.id ? String(selectedExam.id) : undefined,
        });
        setCustomOut({
          stdout: res.stdout || '',
          stderr: res.stderr || res.compileError || '',
        });
      } else {
        const res = await studentAPI.runCode({ code, language, stdin: customIn });
        setCustomOut(res);
      }
    } catch (err) { toast({ title: 'Error', description: 'Custom execution failed.', variant: 'destructive' }); }
    finally { setIsCustomRun(false); }
  };

  const attemptedBlockedDialog = (
    <Dialog 
      open={showAttemptedDialog} 
      onClose={() => setShowAttemptedDialog(false)} 
      maxWidth="sm" 
      fullWidth 
      PaperProps={{ 
        style: { 
          backgroundColor: '#0d0d0f', 
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '24px',
          padding: '16px'
        } 
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <Typography sx={{ color: '#fff', fontWeight: 900, letterSpacing: 1 }}>ASSESSMENT BLOCKED</Typography>
      </DialogTitle>
      <DialogContent sx={{ p: 4, textAlign: 'center', bgcolor: '#0d0d0f' }}>
        <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
          You already attempted this test.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
        <button 
          className="pill-btn-teal" 
          style={{ padding: '12px 32px', fontSize: '0.95rem', fontWeight: 800, cursor: 'pointer' }}
          onClick={() => setShowAttemptedDialog(false)}
        >
          OKAY
        </button>
      </DialogActions>
    </Dialog>
  );

  const submitConfirmDialog = (() => {
    const { effectiveCodes } = getEffectiveDrafts();
    const attemptedCount = questions.filter((_, i) => isQuestionAttempted(i, effectiveCodes, solvedStatus)).length;
    const unattemptedCount = Math.max(0, questions.length - attemptedCount);
    return (
      <Dialog
        open={showSubmitConfirm}
        onClose={() => !isSubmitting && setShowSubmitConfirm(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          style: {
            backgroundColor: '#0d0d0f',
            border: '1px solid rgba(42, 255, 255, 0.25)',
            borderRadius: '20px',
            padding: '8px',
          },
        }}
      >
        <DialogTitle sx={{ m: 0, p: 2.5, textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 900, letterSpacing: 0.5 }}>
            SUBMIT CODING EXAM
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 3, bgcolor: '#0d0d0f', textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)', mb: 2.5, fontWeight: 600 }}>
            Are you sure you want to submit your examination? All saved and attempted solutions will be evaluated and recorded.
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 1.5,
              p: 2,
              borderRadius: '14px',
              bgcolor: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              mb: unattemptedCount > 0 ? 2 : 0,
            }}
          >
            <Box>
              <Typography variant="h5" sx={{ color: '#2affff', fontWeight: 900, fontFamily: 'monospace' }}>
                {attemptedCount}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontWeight: 700 }}>
                SAVED / ATTEMPTED
              </Typography>
            </Box>
            <Box>
              <Typography variant="h5" sx={{ color: unattemptedCount > 0 ? '#f59e0b' : 'rgba(255,255,255,0.4)', fontWeight: 900, fontFamily: 'monospace' }}>
                {unattemptedCount}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontWeight: 700 }}>
                UNATTEMPTED
              </Typography>
            </Box>
          </Box>
          {unattemptedCount > 0 && (
            <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 700, display: 'block' }}>
              You still have {unattemptedCount} unattempted question(s) remaining.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1.5 }}>
          <Button
            variant="outlined"
            fullWidth
            disabled={isSubmitting}
            onClick={() => setShowSubmitConfirm(false)}
            sx={{ borderColor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 800, borderRadius: '10px' }}
          >
            CANCEL
          </Button>
          <Button
            variant="contained"
            fullWidth
            disabled={isSubmitting}
            onClick={() => submitEntireExam(false)}
            sx={{ bgcolor: '#2affff', color: '#000', fontWeight: 900, borderRadius: '10px', '&:hover': { bgcolor: '#00e5e5' } }}
          >
            {isSubmitting ? <CircularProgress size={16} sx={{ color: '#000' }} /> : 'CONFIRM SUBMIT'}
          </Button>
        </DialogActions>
      </Dialog>
    );
  })();

  const examResultSummaryDialog = (
    <Dialog
      open={!!examResultSummary}
      onClose={() => setExamResultSummary(null)}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        style: {
          backgroundColor: '#0d0d0f',
          border: '1px solid rgba(42, 255, 255, 0.25)',
          borderRadius: '24px',
          padding: '12px',
        },
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2.5, textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <EmojiEvents sx={{ fontSize: 40, color: '#2affff', mb: 1 }} />
        <Typography variant="h5" sx={{ color: '#fff', fontWeight: 900, letterSpacing: 0.5 }}>
          {examResultSummary?.examTitle} Completed
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ p: 3.5, bgcolor: '#0d0d0f' }}>
        <Box
          sx={{
            p: 3,
            mb: 3,
            borderRadius: '16px',
            textAlign: 'center',
            bgcolor: 'rgba(42, 255, 255, 0.08)',
            border: '1px solid rgba(42, 255, 255, 0.25)',
          }}
        >
          <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 2, display: 'block', mb: 0.5 }}>
            FINAL SCORE
          </Typography>
          <Typography variant="h2" sx={{ color: '#fff', fontWeight: 950, fontFamily: 'monospace' }}>
            {examResultSummary?.solvedCount ?? 0}/{examResultSummary?.totalCount ?? 0}
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.65)', mt: 0.75, fontWeight: 600 }}>
            {examResultSummary?.solvedCount} out of {examResultSummary?.totalCount} question(s) passed
          </Typography>
          {(() => {
            const statuses = examResultSummary?.questionStatuses || [];
            const aptItems = statuses.filter((q) => q.isAptitude);
            if (aptItems.length === 0) return null;
            const codingItems = statuses.filter((q) => !q.isAptitude);
            const codingPassed = codingItems.filter((q) => q.status === 'solved').length;
            const aptPassed = aptItems.filter((q) => q.status === 'solved').length;
            return (
              <Stack direction="row" spacing={1.5} justifyContent="center" flexWrap="wrap" sx={{ mt: 2 }}>
                {codingItems.length > 0 && (
                  <Chip
                    label={`CODING SCORE: ${codingPassed}/${codingItems.length}`}
                    sx={{
                      bgcolor: 'rgba(99, 102, 241, 0.16)',
                      border: '1px solid rgba(99, 102, 241, 0.35)',
                      color: '#a5b4fc',
                      fontWeight: 900,
                      fontFamily: 'monospace',
                    }}
                  />
                )}
                <Chip
                  label={`APTITUDE SCORE: ${aptPassed}/${aptItems.length}`}
                  sx={{
                    bgcolor: 'rgba(34, 197, 94, 0.16)',
                    border: '1px solid rgba(34, 197, 94, 0.35)',
                    color: '#86efac',
                    fontWeight: 900,
                    fontFamily: 'monospace',
                  }}
                />
              </Stack>
            );
          })()}
        </Box>

        <Stack spacing={1.25}>
          {examResultSummary?.questionStatuses.map((qs, qIdx) => (
            <Box
              key={qIdx}
              sx={{
                p: 1.5,
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Typography variant="body2" sx={{ color: '#fff', fontWeight: 700 }}>
                Q{qIdx + 1}. {qs.title}
              </Typography>
              <Chip
                size="small"
                label={
                  qs.status === 'solved'
                    ? (qs.isAptitude ? 'CORRECT (100)' : 'PASSED (100)')
                    : qs.status === 'failed'
                      ? (qs.isAptitude ? 'INCORRECT' : 'FAILED')
                      : (qs.isAptitude ? 'NOT ANSWERED' : 'NOT EXECUTED')
                }
                sx={{
                  fontWeight: 900,
                  fontSize: '0.68rem',
                  bgcolor: qs.status === 'solved'
                    ? 'rgba(34, 197, 94, 0.16)'
                    : qs.status === 'failed'
                      ? 'rgba(239, 68, 68, 0.16)'
                      : 'rgba(255, 255, 255, 0.08)',
                  color: qs.status === 'solved' ? '#22c55e' : qs.status === 'failed' ? '#f87171' : 'rgba(255,255,255,0.6)',
                }}
              />
            </Box>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', gap: 1.5, pb: 2.5, px: 3 }}>
        <Button
          variant="outlined"
          onClick={() => {
            setExamResultSummary(null);
            navigate('/student/previous-scores');
          }}
          sx={{ borderColor: 'rgba(42,255,255,0.4)', color: '#2affff', fontWeight: 800, borderRadius: '12px', px: 2.5 }}
        >
          View Previous Scores
        </Button>
        <Button
          variant="contained"
          onClick={() => {
            setExamResultSummary(null);
            navigate(dashboardPath);
          }}
          sx={{ bgcolor: '#2affff', color: '#000', fontWeight: 900, borderRadius: '12px', px: 3, '&:hover': { bgcolor: '#00e5e5' } }}
        >
          Back to Dashboard
        </Button>
      </DialogActions>
    </Dialog>
  );

  if (loading) return (
    <StudentLayout user={student} onLogout={logout}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '70vh', gap: 3 }}>
        <CircularProgress sx={{ color: '#2affff', filter: 'drop-shadow(0 0 8px rgba(42, 255, 255, 0.4))' }} />
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)', fontWeight: 900, letterSpacing: 2 }}>SECURE EVALUATION ENVIRONMENT STARTING...</Typography>
      </Box>
    </StudentLayout>
  );

  if (!selectedExam) return (
    <StudentLayout user={student} onLogout={logout}>
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 2, md: 6 } }}>
        <Box sx={{ mb: 6 }}>
          <Typography variant="h3" sx={{ color: '#fff', fontWeight: 950, mb: 2, letterSpacing: -2, background: 'linear-gradient(to right, #fff, rgba(255,255,255,0.4))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>CODING ASSESSMENTS</Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>Select your scheduled coding examination below.</Typography>
        </Box>

        {isMaster && (
          <Box className="premium-glass-card" sx={{ p: 3, mb: 6, borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6} md={2.4}>
                <FormControl fullWidth size="small" variant="outlined" sx={{ '& .MuiOutlinedInput-root': { color: '#fff', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: '#2affff' }, '&.Mui-focused fieldset': { borderColor: '#2affff' } }, '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.5)' } }}>
                  <InputLabel id="dept-filter-label">Department</InputLabel>
                  <Select
                    labelId="dept-filter-label"
                    id="dept-filter"
                    value={filterDept}
                    label="Department"
                    onChange={(e) => setFilterDept(e.target.value)}
                    MenuProps={{ PaperProps: { sx: { bgcolor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', '& .MuiMenuItem-root': { color: '#fff', '&:hover': { bgcolor: 'rgba(42, 255, 255, 0.1)' } } } } }}
                  >
                    <MenuItem value=""><em>All Departments</em></MenuItem>
                    {departments.map((d) => (
                      <MenuItem key={d} value={d}>{d}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2.4}>
                <FormControl fullWidth size="small" variant="outlined" sx={{ '& .MuiOutlinedInput-root': { color: '#fff', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: '#2affff' }, '&.Mui-focused fieldset': { borderColor: '#2affff' } }, '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.5)' } }}>
                  <InputLabel id="year-filter-label">Year</InputLabel>
                  <Select
                    labelId="year-filter-label"
                    id="year-filter"
                    value={filterYear}
                    label="Year"
                    onChange={(e) => setFilterYear(e.target.value)}
                    MenuProps={{ PaperProps: { sx: { bgcolor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', '& .MuiMenuItem-root': { color: '#fff', '&:hover': { bgcolor: 'rgba(42, 255, 255, 0.1)' } } } } }}
                  >
                    <MenuItem value=""><em>All Years</em></MenuItem>
                    {years.map((y) => (
                      <MenuItem key={y} value={y}>{y}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2.4}>
                <FormControl fullWidth size="small" variant="outlined" sx={{ '& .MuiOutlinedInput-root': { color: '#fff', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: '#2affff' }, '&.Mui-focused fieldset': { borderColor: '#2affff' } }, '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.5)' } }}>
                  <InputLabel id="sem-filter-label">Semester</InputLabel>
                  <Select
                    labelId="sem-filter-label"
                    id="sem-filter"
                    value={filterSem}
                    label="Semester"
                    onChange={(e) => setFilterSem(e.target.value)}
                    MenuProps={{ PaperProps: { sx: { bgcolor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', '& .MuiMenuItem-root': { color: '#fff', '&:hover': { bgcolor: 'rgba(42, 255, 255, 0.1)' } } } } }}
                  >
                    <MenuItem value=""><em>All Semesters</em></MenuItem>
                    {semesters.map((s) => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2.4}>
                <FormControl fullWidth size="small" variant="outlined" sx={{ '& .MuiOutlinedInput-root': { color: '#fff', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: '#2affff' }, '&.Mui-focused fieldset': { borderColor: '#2affff' } }, '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.5)' } }}>
                  <InputLabel id="sec-filter-label">Section</InputLabel>
                  <Select
                    labelId="sec-filter-label"
                    id="sec-filter"
                    value={filterSection}
                    label="Section"
                    onChange={(e) => setFilterSection(e.target.value)}
                    MenuProps={{ PaperProps: { sx: { bgcolor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', '& .MuiMenuItem-root': { color: '#fff', '&:hover': { bgcolor: 'rgba(42, 255, 255, 0.1)' } } } } }}
                  >
                    <MenuItem value=""><em>All Sections</em></MenuItem>
                    {sections.map((s) => (
                      <MenuItem key={s} value={s}>{isGlobalSection(s) ? 'Global (ALL)' : s}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={12} md={2.4}>
                <FormControl fullWidth size="small" variant="outlined" sx={{ '& .MuiOutlinedInput-root': { color: '#fff', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: '#2affff' }, '&.Mui-focused fieldset': { borderColor: '#2affff' } }, '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.5)' } }}>
                  <InputLabel id="subject-filter-label">Subject</InputLabel>
                  <Select
                    labelId="subject-filter-label"
                    id="subject-filter"
                    value={filterSubject}
                    label="Subject"
                    onChange={(e) => setFilterSubject(e.target.value)}
                    MenuProps={{ PaperProps: { sx: { bgcolor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', '& .MuiMenuItem-root': { color: '#fff', '&:hover': { bgcolor: 'rgba(42, 255, 255, 0.1)' } } } } }}
                  >
                    <MenuItem value=""><em>All Subjects</em></MenuItem>
                    {subjects.map((s) => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        )}

        <Grid container spacing={4}>
          {examsToDisplay.map((exam) => (
            <Grid item xs={12} sm={6} md={4} key={exam.id}>
              <Box className="premium-glass-card" sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column', transition: '0.4s', '&:hover': { transform: 'translateY(-12px)', border: '1px solid rgba(42, 255, 255, 0.4)' } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, mb: 4 }}>
                  <Box sx={{ p: 1.5, borderRadius: '14px', bgcolor: 'rgba(42, 255, 255, 0.1)', border: '1px solid rgba(42, 255, 255, 0.2)' }}><CodeIcon sx={{ color: '#2affff', fontSize: 28 }} /></Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 1 }}>{exam.subject?.toUpperCase()}</Typography>
                    <Typography variant="h6" sx={{ color: '#fff', fontWeight: 900 }}>{exam.subject}</Typography>
                  </Box>
                </Box>
                <Stack spacing={1.5} sx={{ mb: 5, flexGrow: 1 }}>
                   <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontWeight: 700 }}>EXAM DATE: {normalizeExamDateOnly(exam.exam_date) || 'N/A'}</Typography>
                   <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontWeight: 700 }}>DURATION: {exam.time_limit} MINS</Typography>
                   {(exam.question_count > 0 || (exam.aptitude_count ?? 0) > 0) && (
                     <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                       {(exam.coding_count ?? 0) > 0 && (
                         <Chip size="small" label={`${exam.coding_count} CODING`} sx={{ height: 20, fontSize: '0.62rem', fontWeight: 900, bgcolor: 'rgba(42,255,255,0.12)', color: '#2affff' }} />
                       )}
                       {(exam.aptitude_count ?? 0) > 0 && (
                         <Chip size="small" label={`${exam.aptitude_count} APTITUDE`} sx={{ height: 20, fontSize: '0.62rem', fontWeight: 900, bgcolor: 'rgba(16,185,129,0.16)', color: '#34d399' }} />
                       )}
                     </Stack>
                   )}
                   {isMaster && (
                     <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 700 }}>
                       SECTION: {isGlobalSection(exam.section) ? 'Global (ALL)' : exam.section}
                     </Typography>
                   )}
                </Stack>
                <button className="pill-btn-teal" style={{ width: '100%', padding: '16px', fontWeight: 900 }} onClick={() => handleStartExam(exam)}>
                  {(exam.coding_count ?? 1) === 0 && (exam.aptitude_count ?? 0) > 0 ? 'START EXAM' : 'START PROBLEM'}
                </button>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Box>
      {examResultSummaryDialog}
      {attemptedBlockedDialog}
    </StudentLayout>
  );

  if (idx === null) {
    const { effectiveCodes } = getEffectiveDrafts();
    const hasAnyAttempted = questions.some((_, i) => isQuestionAttempted(i, effectiveCodes, solvedStatus));
    return (
      <StudentLayout user={student} onLogout={logout}>
        <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 2, md: 6 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 6, flexWrap: 'wrap', gap: 3 }}>
            <Box>
              <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 2 }}>EXAM DASHBOARD</Typography>
              <Typography variant="h3" sx={{ color: '#fff', fontWeight: 950, mb: 2, letterSpacing: -1 }}>{selectedExam.subject}</Typography>
              <Stack direction="row" spacing={2}>
                 <Chip icon={<Timer fontSize="small" />} label={`${formatTime(timeLeft)} REMAINING`} sx={{ bgcolor: 'rgba(42, 255, 255, 0.1)', color: '#2affff', fontWeight: 900, borderRadius: '8px', border: '1px solid rgba(42, 255, 255, 0.2)', px: 1 }} />
                 <Chip
                   icon={<CheckCircle fontSize="small" />}
                   label={`${Object.values(solvedStatus).filter((v) => v === 'solved').length}/${questions.length} SOLVED`}
                   sx={{ bgcolor: 'rgba(34, 197, 94, 0.12)', color: '#22c55e', fontWeight: 900, borderRadius: '8px', border: '1px solid rgba(34, 197, 94, 0.3)', px: 1 }}
                 />
              </Stack>
            </Box>
            <Button variant="contained" disabled={isSubmitting} onClick={() => {
              if (hasAnyAttempted) {
                setShowSubmitConfirm(true);
              } else {
                finishExamWithSummary(solvedStatus);
              }
            }} sx={{ bgcolor: hasAnyAttempted ? '#22c55e' : '#f87171', color: '#000', fontWeight: 900, px: 4, py: 1.5, borderRadius: '10px', '&:hover': { bgcolor: hasAnyAttempted ? '#16a34a' : '#ef4444' } }}>
              {isSubmitting ? <CircularProgress size={18} sx={{ color: '#000' }} /> : (hasAnyAttempted ? 'FINISH & SUBMIT EXAM' : 'EXIT')}
            </Button>
          </Box>
          
          <Grid container spacing={3}>
            {questions.map((q, i) => {
              const p = parseQuestion(q.question, q);
              const isSolved = solvedStatus[i] === 'solved';
              const isFailed = solvedStatus[i] === 'failed';
              const isAptAnswered = p.isAptitude && String(aptitudeAnswers[i] ?? '').trim() !== '';
              const isSaved = Boolean(savedQuestions[i] || isAptAnswered);
              return (
                <Grid item xs={12} sm={6} md={4} key={i}>
                  <Box 
                    className="premium-glass-card" 
                    onClick={() => navigateToQuestion(i)} 
                    sx={{ p: 4, cursor: 'pointer', height: '100%', display: 'flex', flexDirection: 'column', transition: '0.3s', '&:hover': { transform: 'translateY(-5px)', border: '1px solid #2affff' }, border: isSolved ? '1px solid rgba(34, 197, 94, 0.5)' : isFailed ? '1px solid rgba(248, 113, 113, 0.5)' : isSaved ? '1px solid rgba(42, 255, 255, 0.45)' : '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                       <Typography variant="caption" sx={{ color: isSolved ? '#22c55e' : '#2affff', fontWeight: 900, letterSpacing: 1 }}>QUESTION {i + 1}</Typography>
                       {isSolved && <CheckCircle sx={{ color: '#22c55e', fontSize: 20 }} />}
                       {!isSolved && isFailed && <Cancel sx={{ color: '#f87171', fontSize: 20 }} />}
                       {!isSolved && !isFailed && isSaved && (
                         <Chip label={p.isAptitude ? 'ANSWERED' : 'SAVED'} size="small" sx={{ height: 20, bgcolor: 'rgba(42,255,255,0.14)', color: '#2affff', fontWeight: 900, fontSize: '0.6rem', letterSpacing: 0.8 }} />
                       )}
                    </Box>
                    <Typography variant="h6" sx={{ color: '#fff', fontWeight: 800, mb: 3, flexGrow: 1 }}>{p.title}</Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      {p.isAptitude ? (
                        <>
                          <Chip label="APTITUDE" size="small" sx={{ height: 20, bgcolor: 'rgba(16,185,129,0.16)', color: '#34d399', border: '1px solid rgba(16,185,129,0.35)', fontWeight: 900, fontSize: '0.6rem', letterSpacing: 1 }} />
                          <Chip label={p.questionType === 'fill_blank' ? 'FILL BLANK' : 'MCQ'} size="small" sx={{ height: 20, bgcolor: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.75)', fontWeight: 800, fontSize: '0.6rem' }} />
                        </>
                      ) : (
                        <DiffBadge d={p.difficulty} />
                      )}
                    </Stack>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>
        {submitConfirmDialog}
        {examResultSummaryDialog}
        {attemptedBlockedDialog}
      </StudentLayout>
    );
  }

  const parsedQ = parseQuestion(questions[idx]?.question || '{}', questions[idx]);
  const { formattedHours, formattedMinutes, formattedSeconds } = formatTimeParts(timeLeft);

  const paletteSections: Array<{ title: string; items: Array<{ q: any; globalIndex: number }> }> = (() => {
    const codingItems: Array<{ q: any; globalIndex: number }> = [];
    const aptitudeItems: Array<{ q: any; globalIndex: number }> = [];
    questions.forEach((qItem, qPos) => {
      if (isAptitudeRow(qItem)) {
        aptitudeItems.push({ q: qItem, globalIndex: qPos });
      } else {
        codingItems.push({ q: qItem, globalIndex: qPos });
      }
    });
    if (codingItems.length > 0 && aptitudeItems.length > 0) {
      return [
        { title: 'Coding', items: codingItems },
        { title: 'Aptitude', items: aptitudeItems },
      ];
    }
    return [
      {
        title: selectedExam.subject || (aptitudeItems.length > 0 ? 'Aptitude' : 'Coding Assessment'),
        items: questions.map((qItem, qPos) => ({ q: qItem, globalIndex: qPos })),
      },
    ];
  })();

  const getPaletteStatus = (qPos: number): 'current' | 'review' | 'answered' | 'not-answered' | 'not-attempted' => {
    if (qPos === idx) return 'current';
    if (markedForReview[qPos]) return 'review';
    const qItem = questions[qPos];
    const itemIsApt = isAptitudeRow(qItem);
    const isAnswered = itemIsApt
      ? Boolean(String(aptitudeAnswers[qPos] ?? '').trim()) || Boolean(dbSubmittedQuestions[qPos])
      : Boolean(
          dbSubmittedQuestions[qPos] ||
          solvedStatus[qPos] === 'solved' ||
          savedQuestions[qPos] ||
          ranQuestions[qPos] ||
          !isDefaultTemplateCode(codes[qPos])
        );
    if (isAnswered) return 'answered';
    if (visitedQuestions[qPos]) return 'not-answered';
    return 'not-attempted';
  };

  return (
    <StudentLayout user={student} onLogout={logout} noPadding hideNav={idx !== null}>
      <Box sx={{ height: '100vh', width: '100vw', bgcolor: '#000000', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top CBT Header Bar matching Quiz Online Test layout */}
        <Box
          sx={{
            bgcolor: '#0f172a',
            borderBottom: '1px solid #1e293b',
            height: '48px',
            minHeight: '48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: { xs: 1.5, sm: 3 },
            flexShrink: 0,
            gap: 1,
          }}
        >
          <Button
            onClick={() => {
              if (!isAptitudeRow(questions[idx])) {
                setCodes((prev) => ({ ...prev, [idx]: code }));
                setQuestionLanguages((prev) => ({ ...prev, [idx]: language }));
              }
              setIdx(null);
            }}
            size="small"
            sx={{ color: '#cbd5e1', fontWeight: 700, fontSize: '0.78rem', textTransform: 'none', minWidth: 70, '&:hover': { color: '#ffffff' } }}
          >
            &larr; Back
          </Button>

          <Typography
            variant="subtitle1"
            noWrap
            sx={{
              fontWeight: 700,
              color: '#ffffff',
              fontSize: { xs: '0.9rem', sm: '1.02rem' },
              letterSpacing: '0.01em',
              textAlign: 'center',
              flex: 1,
            }}
          >
            Online Test - {selectedExam.subject || 'Coding Assessment'}
          </Typography>

          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              size="small"
              label={parsedQ.isAptitude ? 'APTITUDE' : 'CODING'}
              sx={{
                height: 22,
                bgcolor: parsedQ.isAptitude ? 'rgba(16,185,129,0.16)' : 'rgba(25,118,210,0.2)',
                color: parsedQ.isAptitude ? '#34d399' : '#60a5fa',
                border: parsedQ.isAptitude ? '1px solid rgba(16,185,129,0.35)' : '1px solid rgba(96,165,250,0.35)',
                fontWeight: 800,
                fontSize: '0.62rem',
                letterSpacing: 0.8,
              }}
            />
            <IconButton size="small" onClick={() => setIsFullscreen(!isFullscreen)} sx={{ color: '#94a3b8', '&:hover': { color: '#fff' } }}>
              {isFullscreen ? <FullscreenExit sx={{ fontSize: 18 }} /> : <Fullscreen sx={{ fontSize: 18 }} />}
            </IconButton>
          </Stack>
        </Box>

        {/* Main Two-Column Split (Left Question/IDE + Controls + Legend | Right Timer + Palette) */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            flex: 1,
            height: 'calc(100vh - 48px)',
            width: '100%',
            overflow: 'hidden',
          }}
        >
          {/* Left Main Pane */}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              bgcolor: '#000000',
              borderRight: { md: '1px solid #1e293b' },
              overflow: 'hidden',
            }}
          >
            {/* Question Content Area */}
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {parsedQ.isAptitude ? (
                <Box
                  sx={{
                    flex: 1,
                    overflowY: 'auto',
                    p: { xs: 2, sm: 3.5, md: 4 },
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  <Box sx={{ width: '100%', maxWidth: 850, mx: 'auto', py: { xs: 1, md: 2 } }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#ffffff', fontSize: { xs: '1.05rem', md: '1.2rem' } }}>
                        {questions[idx]?.subject || selectedExam.subject || 'Aptitude'} - Question {idx + 1}
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip
                          size="small"
                          label={parsedQ.questionType === 'fill_blank' ? 'FILL IN BLANK' : 'MCQ'}
                          sx={{ height: 22, bgcolor: 'rgba(255,255,255,0.06)', color: '#cbd5e1', fontWeight: 700, fontSize: '0.68rem' }}
                        />
                        {submissionLocked && (
                          <Chip size="small" label="SUBMITTED" sx={{ height: 22, fontSize: '0.65rem', fontWeight: 800, bgcolor: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.4)' }} />
                        )}
                      </Stack>
                    </Box>

                    <Divider sx={{ borderColor: '#1e293b', mb: 3.5 }} />

                    <Typography
                      variant="body1"
                      sx={{
                        color: '#f8fafc',
                        fontSize: { xs: '0.98rem', md: '1.08rem' },
                        lineHeight: 1.8,
                        mb: 4,
                        whiteSpace: 'pre-wrap',
                        fontWeight: 500,
                      }}
                    >
                      {parsedQ.description}
                    </Typography>

                    {parsedQ.imageUrl && (
                      <Box sx={{ mb: 4 }}>
                        <Box
                          component="img"
                          src={parsedQ.imageUrl}
                          alt="Question Diagram"
                          onClick={() => setSelectedImage(parsedQ.imageUrl)}
                          sx={{
                            maxHeight: 320,
                            maxWidth: '100%',
                            borderRadius: 1.5,
                            border: '1px solid #334155',
                            p: 0.5,
                            bgcolor: '#0f172a',
                            cursor: 'pointer',
                          }}
                        />
                      </Box>
                    )}

                    {parsedQ.questionType === 'fill_blank' ? (
                      <Box sx={{ maxWidth: 540, mt: 2 }}>
                        <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, mb: 1, display: 'block' }}>
                          Type your answer:
                        </Typography>
                        <input
                          type="text"
                          disabled={submissionLocked}
                          value={aptitudeAnswers[idx] || ''}
                          onChange={(e) => {
                            updateAptitudeDraft(idx, e.target.value);
                          }}
                          placeholder="Enter answer here..."
                          style={{
                            width: '100%',
                            padding: '12px 16px',
                            fontSize: '1rem',
                            borderRadius: 8,
                            border: '2px solid #3b82f6',
                            outline: 'none',
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            fontWeight: 500,
                          }}
                        />
                      </Box>
                    ) : (
                      <Stack spacing={2.2} sx={{ width: '100%', maxWidth: 850 }}>
                        {(parsedQ.options || []).map((optText: string, optIdx: number) => {
                          const optVal = String(optIdx);
                          const isSelected = aptitudeAnswers[idx] === optVal;
                          const letter = String.fromCharCode(65 + optIdx);
                          return (
                            <Box
                              key={optIdx}
                              onClick={() => {
                                if (submissionLocked) return;
                                updateAptitudeDraft(idx, optVal);
                              }}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                cursor: submissionLocked ? 'default' : 'pointer',
                                py: 1.25,
                                px: 2,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor: isSelected ? '#22c55e' : '#1e293b',
                                bgcolor: isSelected ? 'rgba(34, 197, 94, 0.12)' : '#0a0f1d',
                                transition: 'all 0.15s ease',
                                '&:hover': submissionLocked
                                  ? {}
                                  : {
                                      bgcolor: isSelected ? 'rgba(34, 197, 94, 0.18)' : '#0f172a',
                                      borderColor: isSelected ? '#22c55e' : '#334155',
                                    },
                              }}
                            >
                              <Box
                                sx={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: '4px',
                                  border: isSelected ? '2px solid #22c55e' : '2px solid #64748b',
                                  bgcolor: isSelected ? '#22c55e' : '#0f172a',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  mr: 2,
                                  flexShrink: 0,
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {isSelected && <CheckIcon sx={{ color: '#ffffff', fontSize: 18, stroke: '#ffffff', strokeWidth: 1 }} />}
                              </Box>
                              <Typography
                                sx={{
                                  fontSize: '1.02rem',
                                  color: isSelected ? '#ffffff' : '#e2e8f0',
                                  fontWeight: isSelected ? 700 : 500,
                                }}
                              >
                                <span style={{ fontWeight: 700, marginRight: '10px', color: isSelected ? '#22c55e' : '#94a3b8' }}>
                                  {letter}.
                                </span>
                                {optText}
                              </Typography>
                            </Box>
                          );
                        })}

                        {aptitudeAnswers[idx] && !submissionLocked && (
                          <Box sx={{ pt: 0.5 }}>
                            <Button
                              size="small"
                              variant="text"
                              onClick={() => updateAptitudeDraft(idx, undefined)}
                              sx={{ color: '#94a3b8', fontWeight: 600, textTransform: 'none', '&:hover': { color: '#fff' } }}
                            >
                              Clear Selected Option
                            </Button>
                          </Box>
                        )}
                      </Stack>
                    )}
                  </Box>
                </Box>
              ) : (
        <PanelGroup direction="horizontal">
          <Panel defaultSize={38} minSize={30}>
            <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#0b0b0d', borderRight: '1px solid rgba(255,255,255,0.08)' }}>
              <Tabs 
                value={leftTab} 
                onChange={(_, v) => setLeftTab(v)} 
                sx={{ 
                  minHeight: 45, 
                  bgcolor: '#0f0f12',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                  '& .MuiTabs-indicator': { bgcolor: '#2affff', height: 3 }, 
                  '& .MuiTab-root': { color: 'rgba(255,255,255,0.5)', fontWeight: 800, fontSize: '0.75rem', letterSpacing: '0.05em' } 
                }}
              >
                <Tab label="PROBLEM" />
                <Tab label="HISTORY" />
                <Tab label="RANKING" />
              </Tabs>

              <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 3 }}>
                {leftTab === 0 && (
                  <Box>
                    {/* Title + Difficulty */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: '#fff' }}>{parsedQ.title}</Typography>
                      <DiffBadge d={parsedQ.difficulty} />
                    </Box>

                    {/* Problem Description */}
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', lineHeight: 1.8, mb: 3, whiteSpace: 'pre-wrap' }}>{parsedQ.description}</Typography>

                    {/* Input Format */}
                    {parsedQ.inputFormat && (
                      <Box sx={{ mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Box sx={{ width: 3, height: 16, bgcolor: '#2affff', borderRadius: 1 }} />
                          <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 1, fontSize: '0.72rem' }}>INPUT FORMAT</Typography>
                        </Box>
                        <MonoBox sx={{ color: 'rgba(255,255,255,0.75)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{parsedQ.inputFormat}</MonoBox>
                      </Box>
                    )}

                    {/* Output Format */}
                    {parsedQ.outputFormat && (
                      <Box sx={{ mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Box sx={{ width: 3, height: 16, bgcolor: '#a78bfa', borderRadius: 1 }} />
                          <Typography variant="caption" sx={{ color: '#a78bfa', fontWeight: 900, letterSpacing: 1, fontSize: '0.72rem' }}>OUTPUT FORMAT</Typography>
                        </Box>
                        <MonoBox sx={{ color: 'rgba(255,255,255,0.75)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{parsedQ.outputFormat}</MonoBox>
                      </Box>
                    )}

                    {/* All Test Cases */}
                    {parsedQ.testCases?.map((tc: any, i: number) => {
                      const tcResult = results?.find((r: any) => r.testCase === i + 1);
                      return (
                        <Box
                          key={i}
                          className="premium-glass-card"
                          sx={{
                            p: 2.5,
                            mb: 2.5,
                            border: tcResult
                              ? (tcResult.passed ? '1.5px solid rgba(34, 197, 94, 0.4)' : '1.5px solid rgba(239, 68, 68, 0.4)')
                              : '1px solid rgba(255,255,255,0.06)',
                            boxShadow: tcResult
                              ? (tcResult.passed ? '0 0 15px rgba(34, 197, 94, 0.05)' : '0 0 15px rgba(239, 68, 68, 0.05)')
                              : 'none',
                            transition: 'all 0.3s ease',
                          }}
                        >
                          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                            <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 1.5 }}>
                              TEST CASE {i + 1}
                            </Typography>
                            {tcResult && (
                              <Chip
                                label={tcResult.status?.toUpperCase() || (tcResult.passed ? 'PASSED' : 'FAILED')}
                                size="small"
                                sx={{
                                  height: 20,
                                  fontSize: '0.62rem',
                                  fontWeight: 900,
                                  letterSpacing: 1,
                                  bgcolor: tcResult.passed ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                  color: tcResult.passed ? '#22c55e' : '#f87171',
                                  border: tcResult.passed ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                                }}
                              />
                            )}
                          </Stack>

                          <Box sx={{ mb: tc.output ? 1.5 : 0 }}>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontWeight: 700, display: 'block', mb: 0.5, letterSpacing: 0.5 }}>Input</Typography>
                            <MonoBox>{tc.input || '(empty)'}</MonoBox>
                          </Box>

                          {tc.output && (
                            <Box sx={{ mb: tcResult ? 1.5 : 0 }}>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontWeight: 700, display: 'block', mb: 0.5, letterSpacing: 0.5 }}>Expected Output</Typography>
                              <MonoBox>{tc.output}</MonoBox>
                            </Box>
                          )}

                          {tcResult && (
                            <Box sx={{ mt: 1.5 }}>
                              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontWeight: 700, display: 'block', mb: 0.5, letterSpacing: 0.5 }}>
                                {tcResult.passed ? 'Your Output' : 'Actual Output / Error'}
                              </Typography>
                              <MonoBox error={!tcResult.passed} sx={{ bgcolor: tcResult.passed ? 'rgba(9, 9, 11, 0.8)' : 'rgba(239, 68, 68, 0.04)' }}>
                                {tcResult.actualOutput || tcResult.error || 'No output returned'}
                              </MonoBox>
                            </Box>
                          )}
                        </Box>
                      );
                    })}

                    {(parsedQ.hiddenCount > 0 || results.some((r: any) => r.isHidden)) && (() => {
                      const hiddenRes = results.filter((r: any) => r.isHidden);
                      const hiddenPassed = hiddenRes.filter((r: any) => r.passed).length;
                      const hasEvaluatedHidden = hiddenRes.length > 0;
                      const allHiddenPassed = hasEvaluatedHidden && hiddenPassed === hiddenRes.length;
                      return (
                        <Box
                          className="premium-glass-card"
                          sx={{
                            p: 2.5,
                            mb: 2.5,
                            border: hasEvaluatedHidden
                              ? (allHiddenPassed ? '1.5px solid rgba(34, 197, 94, 0.4)' : '1.5px solid rgba(239, 68, 68, 0.4)')
                              : '1px solid rgba(255,255,255,0.06)',
                          }}
                        >
                          <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Typography variant="caption" sx={{ color: '#a78bfa', fontWeight: 900, letterSpacing: 1.5 }}>
                              HIDDEN TEST CASES ({hasEvaluatedHidden ? hiddenRes.length : parsedQ.hiddenCount})
                            </Typography>
                            <Chip
                              label={
                                hasEvaluatedHidden
                                  ? `${allHiddenPassed ? 'PASSED' : 'FAILED'} (${hiddenPassed}/${hiddenRes.length})`
                                  : 'CHECKED ON RUN & SUBMIT'
                              }
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: '0.62rem',
                                fontWeight: 900,
                                letterSpacing: 1,
                                bgcolor: !hasEvaluatedHidden
                                  ? 'rgba(167,139,250,0.12)'
                                  : allHiddenPassed
                                    ? 'rgba(34, 197, 94, 0.15)'
                                    : 'rgba(239, 68, 68, 0.15)',
                                color: !hasEvaluatedHidden
                                  ? '#a78bfa'
                                  : allHiddenPassed
                                    ? '#22c55e'
                                    : '#f87171',
                              }}
                            />
                          </Stack>
                        </Box>
                      );
                    })()}
                  </Box>
                )}
              </Box>
            </Box>
          </Panel>
          <ResizeHandle dir="h" />
          <Panel defaultSize={62}>
            <PanelGroup direction="vertical">
              <Panel defaultSize={60}>
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#0d0d0f' }}>
                  <Box sx={{ height: 40, bgcolor: '#111113', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', px: 2, justifyContent: 'space-between' }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box sx={{ display: 'flex', gap: 0.8 }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#ff5f56' }} />
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#ffbd2e' }} />
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#27c93f' }} />
                      </Box>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 800, ml: 2, fontFamily: 'monospace' }}>
                        {language === 'java' ? 'Solution.java' : `solution.${language === 'python' ? 'py' : language === 'cpp' ? 'cpp' : language === 'js' ? 'js' : 'c'}`}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <FormControl size="small" variant="standard" sx={{ minWidth: 115 }}>
                        <Select
                          value={language}
                          onChange={(e: any) => {
                            const isMlLocked = !!lockedLanguage && ML_DOMAINS.includes(lockedLanguage);
                            if (isMlLocked) return;
                            const newLang = e.target.value as CodingRuntimeLanguage;
                            setLanguage(newLang);
                            if (idx !== null) {
                              setQuestionLanguages((prev) => ({ ...prev, [idx]: newLang }));
                            }
                            const currentTrimmed = code.trim();
                            const isDefaultTemplate =
                              !currentTrimmed ||
                              Object.values(DEFAULT_CODE).some((tpl: any) => String(tpl).trim() === currentTrimmed);
                            if (isDefaultTemplate) {
                              const nextCode = DEFAULT_CODE[newLang] || '';
                              setCode(nextCode);
                              if (idx !== null) {
                                setCodes((prev) => ({ ...prev, [idx]: nextCode }));
                              }
                            }
                          }}
                          disabled={isSubmitting || (!!lockedLanguage && ML_DOMAINS.includes(lockedLanguage))}
                          disableUnderline
                          title={lockedLanguage && ML_DOMAINS.includes(lockedLanguage) ? `ML Environment: ${getLangLabel(lockedLanguage)}` : 'Select programming language'}
                          sx={{
                            color: lockedLanguage && ML_DOMAINS.includes(lockedLanguage) ? '#f59e0b' : '#2affff',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            fontFamily: 'monospace',
                            '& .MuiSelect-icon': { color: lockedLanguage && ML_DOMAINS.includes(lockedLanguage) ? '#f59e0b' : '#2affff' },
                            '& .MuiSelect-select': { py: 0 }
                          }}
                        >
                          <MenuItem value="python" sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>Python</MenuItem>
                          <MenuItem value="java"   sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>Java</MenuItem>
                          <MenuItem value="c"      sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>C</MenuItem>
                          <MenuItem value="data_structures_c" sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>Data Structures Using C</MenuItem>
                          <MenuItem value="cpp"    sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>C++</MenuItem>
                          <MenuItem value="js"     sx={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>JavaScript</MenuItem>
                        </Select>
                      </FormControl>
                      {lockedLanguage && ML_DOMAINS.includes(lockedLanguage) && (
                        <Chip
                          label={`🔒 ${getLangLabel(lockedLanguage)}`}
                          size="small"
                          sx={{ height: 20, bgcolor: 'rgba(245,158,11,0.15)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.4)', fontWeight: 900, fontSize: '0.65rem', letterSpacing: 0.5 }}
                        />
                      )}
                      {results.some(r => !r.passed && r.error) && (
                        <Chip 
                          label={`ERR L:${adjustLine(results.find(r => !r.passed && r.error)?.error?.match(/line (\d+)/i)?.[1])}`} 
                          size="small" 
                          sx={{ height: 20, bgcolor: 'rgba(248,113,113,0.1)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)', fontWeight: 900, fontSize: '0.65rem' }} 
                        />
                      )}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(42, 255, 255, 0.1)', px: 1.5, py: 0.5, borderRadius: '6px', border: '1px solid rgba(42, 255, 255, 0.2)' }}>
                        <Timer sx={{ fontSize: 16, color: '#2affff' }} />
                        <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, fontFamily: 'monospace', letterSpacing: 1 }}>
                          {formatTime(timeLeft)}
                        </Typography>
                      </Box>
                      <IconButton size="small" onClick={() => setIsFullscreen(!isFullscreen)} sx={{ color: 'rgba(255,255,255,0.3)' }}>
                        {isFullscreen ? <FullscreenExit sx={{ fontSize: 18 }} /> : <Fullscreen sx={{ fontSize: 18 }} />}
                      </IconButton>
                    </Stack>
                  </Box>
                  <Box sx={{ flexGrow: 1, overflow: 'hidden', minHeight: 0 }}>
                    <Editor 
                       height="100%" 
                       language={language === 'js' ? 'javascript' : language === 'data_structures_c' ? 'c' : language} 
                       theme="vs-dark" 
                       value={code} 
                       onChange={(v) => {
                          const nextVal = v || '';
                          setCode(nextVal);
                          if (idx !== null) {
                            const prevLoaded = codes[idx] ?? DEFAULT_CODE[language] ?? '';
                            setCodes(prev => ({ ...prev, [idx]: nextVal }));
                            if (nextVal !== prevLoaded) {
                              setEditedQuestions(prev => (prev[idx] ? prev : { ...prev, [idx]: true }));
                              if (!dbSubmittedQuestions[idx] && runSnapshots[idx] && runSnapshots[idx].code !== nextVal) {
                                setSolvedStatus(prev => {
                                  if (!prev[idx]) return prev;
                                  const next = { ...prev };
                                  delete next[idx];
                                  return next;
                                });
                              }
                            }
                          }
                       }} 
                       options={{ minimap: { enabled: false }, fontSize: 13, fontFamily: "'JetBrains Mono', monospace", padding: { top: 12 }, lineNumbersMinChars: 3, scrollBeyondLastLine: false, automaticLayout: true }} 
                    />
                  </Box>
                </Box>
              </Panel>
              <ResizeHandle dir="v" />
              <Panel defaultSize={10} minSize={6}>
                <Box sx={{ height: '100%', bgcolor: '#0d0d0f', borderTop: '1px solid rgba(255,255,255,0.05)', p: 1.5, overflowY: 'auto' }}>
                  <Typography variant="caption" sx={{ color: '#fff', fontWeight: 900, display: 'block', mb: 1, letterSpacing: 1 }}>PROBLEMS ({results.filter(r => !r.passed).length})</Typography>
                  {results.filter(r => !r.passed).map((r, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Cancel sx={{ fontSize: 14, color: '#f87171' }} />
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700, fontFamily: 'monospace' }}>
                        Line {adjustLine(r.error?.match(/line (\d+)/i)?.[1])}: {r.error || r.status || 'Assertion Error'}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Panel>
              <ResizeHandle dir="v" />
              <Panel defaultSize={25}>
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'rgba(17, 17, 19, 0.4)', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: '#0f0f12', borderBottom: '1px solid rgba(255,255,255,0.1)', px: 1, justifyContent: 'space-between' }}>
                    <Tabs 
                      value={bottomTab} 
                      onChange={(_, v) => setBottomTab(v)} 
                      sx={{ 
                        minHeight: 45, 
                        '& .MuiTabs-indicator': { bgcolor: '#2affff', height: 3 }, 
                        '& .MuiTab-root': { color: 'rgba(255,255,255,0.5)', fontWeight: 800, fontSize: '0.7rem', minWidth: 70 } 
                      }}
                    >
                      <Tab label="RESULTS" />
                      <Tab label="CONSOLE" />
                      <Tab label="CUSTOM" />
                      {(isMLDomain || mlGraphs.length > 0) && (
                        <Tab label={`GRAPHS ${mlGraphs.length > 0 ? `(${mlGraphs.length})` : ''}`} sx={{ color: mlGraphs.length > 0 ? '#a855f7 !important' : 'inherit' }} />
                      )}
                      {(isMLDomain || mlImages.length > 0) && (
                        <Tab label={`IMAGES ${mlImages.length > 0 ? `(${mlImages.length})` : ''}`} sx={{ color: mlImages.length > 0 ? '#f59e0b !important' : 'inherit' }} />
                      )}
                      {(isMLDomain || Object.keys(mlMetrics).length > 0) && (
                        <Tab label="METRICS" sx={{ color: Object.keys(mlMetrics).length > 0 ? '#22c55e !important' : 'inherit' }} />
                      )}
                      {questionDatasets.length > 0 && (
                        <Tab label={`DATASET (${questionDatasets.length})`} sx={{ color: '#2affff !important' }} />
                      )}
                      {(isMLDomain || mlAudio.length > 0) && (
                        <Tab label={`AUDIO OUT`} sx={{ color: mlAudio.length > 0 ? '#ec4899 !important' : 'inherit' }} />
                      )}
                    </Tabs>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 1, flexShrink: 0 }}>
                      {execStatus !== 'IDLE' && (
                        <Chip
                          size="small"
                          label={execStatus}
                          sx={{
                            height: 20,
                            fontSize: '0.6rem',
                            fontWeight: 900,
                            letterSpacing: 0.5,
                            bgcolor: execStatus === 'SUCCESS'          ? 'rgba(34,197,94,0.15)'
                                   : execStatus === 'FAILED'           ? 'rgba(248,113,113,0.15)'
                                   : execStatus === 'TIMEOUT'          ? 'rgba(245,158,11,0.15)'
                                   : execStatus === 'SECURITY_BLOCKED' ? 'rgba(239,68,68,0.2)'
                                   : execStatus === 'RATE_LIMITED'     ? 'rgba(168,85,247,0.15)'
                                   : 'rgba(42,255,255,0.1)',
                            color: execStatus === 'SUCCESS'          ? '#22c55e'
                                 : execStatus === 'FAILED'           ? '#f87171'
                                 : execStatus === 'TIMEOUT'          ? '#f59e0b'
                                 : execStatus === 'SECURITY_BLOCKED' ? '#ef4444'
                                 : execStatus === 'RATE_LIMITED'     ? '#a855f7'
                                 : '#2affff',
                            border: '1px solid currentColor',
                          }}
                        />
                      )}
                      {aiSuspected && (
                        <Chip size="small" label="⚠ AI DETECTED" sx={{ height: 20, fontSize: '0.6rem', fontWeight: 900, bgcolor: 'rgba(245,158,11,0.15)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.4)' }} />
                      )}
                      {submissionLocked && (
                        <Chip size="small" label="🔒 SUBMITTED" sx={{ height: 20, fontSize: '0.6rem', fontWeight: 900, bgcolor: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.4)' }} />
                      )}
                      {!submissionLocked && (
                        <Button
                          variant="contained"
                          onClick={() => execCode('run')}
                          disabled={isRunning || isSubmitting || execStatus === 'RATE_LIMITED'}
                          sx={{ bgcolor: '#2affff', color: '#000', fontWeight: 900, fontSize: '0.7rem', px: 2.5, borderRadius: '8px', '&:hover': { bgcolor: '#00e5e5' }, minWidth: 80 }}
                        >
                          {isRunning ? <CircularProgress size={14} sx={{ color: '#000' }} /> : 'RUN'}
                        </Button>
                      )}
                      {(!submissionLocked || idx < questions.length - 1) && (
                        <Button
                          variant="contained"
                          onClick={handleSaveAndNext}
                          disabled={isSubmitting || isRunning}
                          sx={{ bgcolor: '#2affff', color: '#000', fontWeight: 900, fontSize: '0.7rem', px: 2.5, borderRadius: '8px', '&:hover': { bgcolor: '#00e5e5' }, minWidth: 115, whiteSpace: 'nowrap' }}
                        >
                          SAVE &amp; NEXT
                        </Button>
                      )}
                    </Stack>
                  </Box>
                  <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2 }}>
                    {bottomTab === 0 && (
                      <Stack spacing={2}>
                        {results.length === 0 && !isRunning && !isSubmitting && <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', textAlign: 'center', py: 4 }}>// AWAITING EXECUTION COMMAND</Typography>}
                        {results.map((r, i) => (
                          <Box key={i} className="premium-glass-card" sx={{ p: 2, borderLeft: `3px solid ${r.passed ? '#22c55e' : '#f87171'}` }}>
                            <Typography variant="caption" sx={{ fontWeight: 900, color: r.passed ? '#22c55e' : '#f87171' }}>
                              {r.isHidden ? `HIDDEN TEST CASE ${r.testCase}` : `TEST CASE ${r.testCase}`}: {r.status}
                            </Typography>
                            {r.error && <MonoBox error sx={{ mt: 1 }}>{r.error}</MonoBox>}
                            {!r.error && (
                              <MonoBox error={r.isHidden && !r.passed} sx={{ mt: 1 }}>
                                {r.isHidden
                                  ? (r.passed ? 'Hidden test case passed.' : 'Output did not match hidden test case expected result.')
                                  : r.actualOutput}
                              </MonoBox>
                            )}
                          </Box>
                        ))}
                      </Stack>
                    )}

                    {bottomTab === 1 && (
                       <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                         {customOut?.stdout && (
                           <Box>
                             <Typography variant="caption" sx={{ color: '#22c55e', fontWeight: 900, letterSpacing: 1 }}>STDOUT</Typography>
                             <MonoBox sx={{ mt: 0.5 }}>{customOut.stdout}</MonoBox>
                           </Box>
                         )}
                         {customOut?.stderr && (
                           <Box>
                             <Typography variant="caption" sx={{ color: '#f87171', fontWeight: 900, letterSpacing: 1 }}>STDERR</Typography>
                             <MonoBox error sx={{ mt: 0.5 }}>{customOut.stderr}</MonoBox>
                           </Box>
                         )}
                         {!customOut && <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', textAlign: 'center', py: 4 }}>// Console output will appear here after execution</Typography>}
                       </Box>
                    )}

                    {bottomTab === 2 && (
                       <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                         <textarea value={customIn} onChange={(e) => setCustomIn(e.target.value)} placeholder="Enter custom STDIN..." style={{ width: '100%', height: 100, backgroundColor: '#000', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px', fontFamily: 'monospace' }} />
                         <button className="pill-btn-teal" onClick={runCustom} disabled={isCustomRun}>EXECUTE CUSTOM</button>
                         {customOut && <MonoBox sx={{ mt: 1 }}>{customOut.stdout || customOut.stderr || 'No output'}</MonoBox>}
                       </Box>
                    )}

                    {bottomTab === 3 && (
                      <Box>
                        {mlGraphs.length === 0 ? (
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', textAlign: 'center', py: 4, display: 'block' }}>
                            // Matplotlib graphs will appear here after execution
                          </Typography>
                        ) : (
                          <Grid container spacing={2}>
                            {mlGraphs.map((g, i) => (
                              <Grid item xs={12} md={6} key={i}>
                                <Box sx={{ p: 1.5, border: '1px solid rgba(168,85,247,0.3)', borderRadius: 3, bgcolor: 'rgba(168,85,247,0.03)' }}>
                                  <Typography variant="caption" sx={{ color: '#a855f7', fontWeight: 900, display: 'block', mb: 1, fontFamily: 'monospace' }}>
                                    📊 {g.filename || `Graph ${i + 1}`}
                                  </Typography>
                                  <img
                                    src={g.url ? `${BASE_SERVER_URL}${g.url}` : g.base64}
                                    alt={g.filename || `Graph ${i + 1}`}
                                    onClick={() => setSelectedImage(g.url ? `${BASE_SERVER_URL}${g.url}` : g.base64)}
                                    style={{ width: '100%', borderRadius: 8, display: 'block', cursor: 'pointer', transition: '0.2s', '&:hover': { opacity: 0.8 } } as any}
                                  />
                                </Box>
                              </Grid>
                            ))}
                          </Grid>
                        )}
                      </Box>
                    )}

                    {bottomTab === 4 && (
                      <Box>
                        {mlImages.length === 0 ? (
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', textAlign: 'center', py: 4, display: 'block' }}>
                            // OpenCV processed images will appear here
                          </Typography>
                        ) : (
                          <Grid container spacing={2}>
                            {mlImages.map((img, i) => (
                              <Grid item xs={12} sm={6} md={4} key={i}>
                                <Box sx={{ p: 1.5, border: '1px solid rgba(245,158,11,0.3)', borderRadius: 3, bgcolor: 'rgba(245,158,11,0.03)' }}>
                                  <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 900, display: 'block', mb: 1, fontFamily: 'monospace' }}>
                                    🖼️ {img.filename || `Image ${i + 1}`}
                                  </Typography>
                                  <img
                                    src={img.url ? `${BASE_SERVER_URL}${img.url}` : img.base64}
                                    alt={img.filename || `Image ${i + 1}`}
                                    onClick={() => setSelectedImage(img.url ? `${BASE_SERVER_URL}${img.url}` : img.base64)}
                                    style={{ width: '100%', borderRadius: 8, display: 'block', cursor: 'pointer', transition: '0.2s', '&:hover': { opacity: 0.8 } } as any}
                                  />
                                </Box>
                              </Grid>
                            ))}
                          </Grid>
                        )}
                      </Box>
                    )}

                    {bottomTab === 5 && (
                      <Box>
                        {autoGrade && (
                          <Box sx={{ mb: 3, p: 2.5, border: '1px solid rgba(42,255,255,0.2)', borderRadius: 3, bgcolor: 'rgba(42,255,255,0.03)' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                              <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 1 }}>AUTO GRADE</Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Chip
                                  label={autoGrade.passed ? 'PASSED' : 'FAILED'}
                                  size="small"
                                  sx={{ bgcolor: autoGrade.passed ? 'rgba(34,197,94,0.2)' : 'rgba(248,113,113,0.2)', color: autoGrade.passed ? '#22c55e' : '#f87171', fontWeight: 900, fontSize: '0.65rem' }}
                                />
                                <Typography variant="h5" sx={{ color: autoGrade.score >= 70 ? '#22c55e' : autoGrade.score >= 40 ? '#f59e0b' : '#f87171', fontWeight: 900, fontFamily: 'monospace' }}>
                                  {autoGrade.score}/100
                                </Typography>
                              </Box>
                            </Box>
                            {autoGrade.breakdown?.length > 0 && (
                              <Stack spacing={1}>
                                {autoGrade.breakdown.map((b: any, i: number) => (
                                  <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.5, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                      <Typography variant="caption" sx={{ color: b.passed ? '#22c55e' : '#f87171', fontFamily: 'monospace', fontWeight: 700 }}>{b.passed ? '✓' : '✗'}</Typography>
                                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>{b.label || b.metric}</Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                      <Typography variant="caption" sx={{ color: '#fff', fontFamily: 'monospace', fontWeight: 700 }}>{typeof b.value === 'number' ? b.value.toFixed(4) : b.value}</Typography>
                                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace', fontSize: '0.6rem' }}>
                                        {b.lowerIsBetter ? `≤ ${b.threshold}` : `≥ ${b.threshold}`}
                                      </Typography>
                                      <Typography variant="caption" sx={{ color: '#2affff', fontFamily: 'monospace', fontSize: '0.65rem' }}>{b.score}/{b.maxScore}pt</Typography>
                                    </Box>
                                  </Box>
                                ))}
                              </Stack>
                            )}
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', display: 'block', mt: 1.5, fontFamily: 'monospace', fontSize: '0.65rem' }}>
                              {autoGrade.summary}
                              {autoGrade.visualBonus > 0 && ` (visual bonus: +${autoGrade.visualBonus}pts)`}
                            </Typography>
                          </Box>
                        )}

                        {Object.keys(mlMetrics).length === 0 ? (
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', textAlign: 'center', py: 4, display: 'block' }}>
                            // Print metrics using: print(f"METRIC: accuracy={'{'}acc:.4f{'}'}")
                          </Typography>
                        ) : (
                          <Grid container spacing={2}>
                            {Object.entries(mlMetrics).map(([name, value]) => (
                              <Grid item xs={6} sm={4} md={3} key={name}>
                                <Box sx={{ p: 2, border: '1px solid rgba(34,197,94,0.3)', borderRadius: 3, bgcolor: 'rgba(34,197,94,0.03)', textAlign: 'center' }}>
                                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontWeight: 700, letterSpacing: 1, display: 'block' }}>
                                    {name.toUpperCase()}
                                  </Typography>
                                  <Typography variant="h5" sx={{ color: '#22c55e', fontWeight: 900, fontFamily: 'monospace', mt: 0.5 }}>
                                    {typeof value === 'number' ? value.toFixed(4) : String(value)}
                                  </Typography>
                                </Box>
                              </Grid>
                            ))}
                          </Grid>
                        )}

                        {execHistory.length > 0 && (
                          <Box sx={{ mt: 3 }}>
                            <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 1, display: 'block', mb: 1.5 }}>EXECUTION HISTORY</Typography>
                            <Stack spacing={1}>
                              {execHistory.slice(0, 8).map((h: any, i) => (
                                <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, border: '1px solid rgba(255,255,255,0.06)', borderRadius: 2, bgcolor: 'rgba(255,255,255,0.01)' }}>
                                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                    <Chip
                                      size="small"
                                      label={h.status}
                                      sx={{
                                        height: 18,
                                        fontSize: '0.6rem',
                                        fontWeight: 900,
                                        bgcolor: h.status === 'Accepted' ? 'rgba(34,197,94,0.15)' : h.status === 'TIMEOUT' ? 'rgba(245,158,11,0.15)' : h.status === 'SECURITY_BLOCKED' ? 'rgba(239,68,68,0.15)' : 'rgba(248,113,113,0.15)',
                                        color:   h.status === 'Accepted' ? '#22c55e' : h.status === 'TIMEOUT' ? '#f59e0b' : h.status === 'SECURITY_BLOCKED' ? '#ef4444' : '#f87171',
                                      }}
                                    />
                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>{h.execution_time_ms}ms</Typography>
                                    {h.has_graphs ? <Chip size="small" label="📊" sx={{ height: 16, fontSize: '0.6rem', bgcolor: 'rgba(168,85,247,0.15)', color: '#a855f7' }} /> : null}
                                  </Box>
                                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.65rem' }}>
                                    {new Date(h.created_at).toLocaleTimeString()}
                                  </Typography>
                                </Box>
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </Box>
                    )}

                    {bottomTab === 6 && (
                      <Box>
                        <Typography variant="caption" sx={{ color: '#2affff', fontWeight: 900, letterSpacing: 1, display: 'block', mb: 2 }}>AVAILABLE DATASETS</Typography>
                        <Stack spacing={2}>
                          {questionDatasets.map((ds: any, i) => (
                            <Box key={i} sx={{ p: 2, border: '1px solid rgba(42,255,255,0.15)', borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Box>
                                <Typography variant="body2" sx={{ color: '#fff', fontWeight: 700, fontFamily: 'monospace' }}>{ds.dataset_name}</Typography>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)' }}>
                                  Type: {ds.dataset_type.toUpperCase()} · Size: {(ds.dataset_size / 1024).toFixed(1)} KB
                                </Typography>
                              </Box>
                              <Chip
                                label={ds.dataset_type.toUpperCase()}
                                size="small"
                                sx={{
                                  bgcolor: ds.dataset_type === 'csv' ? 'rgba(34,197,94,0.15)' : ds.dataset_type === 'rl' ? 'rgba(168,85,247,0.15)' : ds.dataset_type === 'audio' ? 'rgba(236,72,153,0.15)' : 'rgba(245,158,11,0.15)',
                                  color: ds.dataset_type === 'csv' ? '#22c55e' : ds.dataset_type === 'rl' ? '#a855f7' : ds.dataset_type === 'audio' ? '#ec4899' : '#f59e0b',
                                  fontWeight: 900,
                                  fontSize: '0.65rem',
                                }}
                              />
                            </Box>
                          ))}
                        </Stack>
                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', mt: 2, display: 'block', fontFamily: 'monospace' }}>
                          // Datasets are auto-mounted at /datasets/ in your execution environment
                        </Typography>
                      </Box>
                    )}

                    {/* AUDIO OUT PREVIEW */}
                    {bottomTab === 7 && (
                      <Box>
                        {mlAudio.length === 0 ? (
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.2)', textAlign: 'center', py: 4, display: 'block' }}>
                            // Generated audio outputs will appear here
                          </Typography>
                        ) : (
                          <Grid container spacing={2}>
                            {mlAudio.map((a, i) => (
                              <Grid item xs={12} key={i}>
                                <Box sx={{ p: 2, border: '1px solid rgba(236,72,153,0.3)', borderRadius: 3, bgcolor: 'rgba(236,72,153,0.03)' }}>
                                  <Typography variant="caption" sx={{ color: '#ec4899', fontWeight: 900, display: 'block', mb: 1, fontFamily: 'monospace' }}>
                                    🎵 {a.filename || `Audio ${i + 1}`}
                                  </Typography>
                                  <audio controls src={a.base64} style={{ width: '100%', height: 40 }} />
                                </Box>
                              </Grid>
                            ))}
                          </Grid>
                        )}
                      </Box>
                    )}
                  </Box>
                </Box>
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
              )}
            </Box>

            {/* Bottom Actions Bar + Status Legend (Matching Online Test UI) */}
            <Box sx={{ bgcolor: '#000000', flexShrink: 0, borderTop: '1px solid #1e293b' }}>
              <Box
                sx={{
                  px: { xs: 2, sm: 3.5, md: 4 },
                  py: 1.4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1.5,
                }}
              >
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                  <Button
                    onClick={handleToggleReview}
                    variant="contained"
                    disableElevation
                    sx={{
                      background: (markedForReview[idx] ? '#730000' : '#8b0000') + ' !important',
                      backgroundColor: (markedForReview[idx] ? '#730000' : '#8b0000') + ' !important',
                      color: '#ffffff !important',
                      borderRadius: '9999px !important',
                      textTransform: 'none',
                      fontWeight: 600,
                      px: { xs: 2, sm: 3 },
                      py: 0.85,
                      fontSize: { xs: '0.8rem', sm: '0.86rem' },
                      boxShadow: 'none !important',
                      '&:hover': { background: '#700000 !important', backgroundColor: '#700000 !important' },
                    }}
                  >
                    {markedForReview[idx] ? 'Marked for review' : 'Mark for review'}
                  </Button>

                  <Button
                    onClick={handlePreviousQuestion}
                    disabled={idx <= 0 || isSubmitting || isRunning}
                    variant="contained"
                    disableElevation
                    sx={{
                      background: '#1976d2 !important',
                      backgroundColor: '#1976d2 !important',
                      color: '#ffffff !important',
                      borderRadius: '9999px !important',
                      textTransform: 'none',
                      fontWeight: 600,
                      px: { xs: 2.5, sm: 3.5 },
                      py: 0.85,
                      fontSize: { xs: '0.8rem', sm: '0.86rem' },
                      boxShadow: 'none !important',
                      '&:hover': { background: '#1565c0 !important', backgroundColor: '#1565c0 !important' },
                      '&.Mui-disabled': { background: '#1e293b !important', backgroundColor: '#1e293b !important', color: '#64748b !important', opacity: 0.6 },
                    }}
                  >
                    Previous
                  </Button>

                  <Button
                    onClick={handleSaveAndNext}
                    disabled={idx >= questions.length - 1 || isSubmitting || isRunning}
                    variant="contained"
                    disableElevation
                    sx={{
                      background: '#1976d2 !important',
                      backgroundColor: '#1976d2 !important',
                      color: '#ffffff !important',
                      borderRadius: '9999px !important',
                      textTransform: 'none',
                      fontWeight: 600,
                      px: { xs: 2.5, sm: 3.5 },
                      py: 0.85,
                      fontSize: { xs: '0.8rem', sm: '0.86rem' },
                      boxShadow: 'none !important',
                      '&:hover': { background: '#1565c0 !important', backgroundColor: '#1565c0 !important' },
                      '&.Mui-disabled': { background: '#1e293b !important', backgroundColor: '#1e293b !important', color: '#64748b !important', opacity: 0.6 },
                    }}
                  >
                    Next
                  </Button>
                </Stack>

                <Button
                  onClick={handleRequestExamSubmit}
                  disabled={isSubmitting || isRunning}
                  variant="contained"
                  disableElevation
                  sx={{
                    background: '#2e7d32 !important',
                    backgroundColor: '#2e7d32 !important',
                    color: '#ffffff !important',
                    borderRadius: '9999px !important',
                    textTransform: 'none',
                    fontWeight: 600,
                    px: { xs: 2.5, sm: 4 },
                    py: 0.85,
                    fontSize: { xs: '0.8rem', sm: '0.86rem' },
                    boxShadow: 'none !important',
                    '&:hover': { background: '#256629 !important', backgroundColor: '#256629 !important' },
                  }}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Test'}
                </Button>
              </Box>

              {/* Status Legend Bar */}
              <Box
                sx={{
                  bgcolor: '#080d1a',
                  borderTop: '1px solid #1e293b',
                  py: 1.2,
                  px: { xs: 2, sm: 3.5 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  flexWrap: 'wrap',
                  rowGap: 1,
                  columnGap: { xs: 2.5, sm: 4 },
                  minHeight: 44,
                }}
              >
                {[
                  { label: 'Current', bgcolor: '#1976d2' },
                  { label: 'Not Attempted', bgcolor: 'transparent', border: '1.8px solid #94a3b8' },
                  { label: 'Answered', bgcolor: '#2e7d32' },
                  { label: 'Not Answered', bgcolor: '#ea580c' },
                  { label: 'Review', bgcolor: '#8b0000' },
                ].map((item) => (
                  <Box key={item.label} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                    <Box
                      sx={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        bgcolor: item.bgcolor,
                        border: item.border || 'none',
                        flexShrink: 0,
                      }}
                    />
                    <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 600, fontSize: '0.8rem' }}>
                      {item.label}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>

          {/* Right Sidebar: Time Left + Question Palette */}
          <Box
            sx={{
              width: { xs: '100%', md: '260px', lg: '280px' },
              minWidth: { xs: '100%', md: '260px', lg: '280px' },
              maxHeight: { xs: '190px', md: 'none' },
              bgcolor: '#090d16',
              display: 'flex',
              flexDirection: 'column',
              height: { xs: 'auto', md: '100%' },
              overflow: 'hidden',
              borderLeft: { md: '1px solid #1e293b' },
              borderTop: { xs: '1px solid #1e293b', md: 'none' },
              flexShrink: 0,
            }}
          >
            {/* Time Left */}
            <Box sx={{ flexShrink: 0 }}>
              <Box sx={{ bgcolor: '#0f172a', py: 0.9, px: 2, textAlign: 'center', borderBottom: '1px solid #1e293b' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#ffffff', fontSize: '0.9rem' }}>
                  Time Left
                </Typography>
              </Box>
              <Box
                sx={{
                  py: { xs: 1.2, md: 2.2 },
                  px: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2.8,
                  bgcolor: '#000000',
                  borderBottom: '1px solid #1e293b',
                }}
              >
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#ffffff', lineHeight: 1 }}>
                    {formattedHours}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.74rem', mt: 0.5, display: 'block' }}>
                    hours
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#ffffff', lineHeight: 1 }}>
                    {formattedMinutes}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.74rem', mt: 0.5, display: 'block' }}>
                    minutes
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: timeLeft <= 60 ? '#ef4444' : '#ffffff', lineHeight: 1 }}>
                    {formattedSeconds}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.74rem', mt: 0.5, display: 'block' }}>
                    seconds
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* Section Question Grids */}
            <Box sx={{ flex: 1, overflowY: 'auto' }}>
              {paletteSections.map((sec) => (
                <Box key={sec.title} sx={{ mb: 1.5 }}>
                  <Box
                    sx={{
                      bgcolor: '#0f172a',
                      py: 0.8,
                      px: 2,
                      textAlign: 'center',
                      borderBottom: '1px solid #1e293b',
                      borderTop: '1px solid #1e293b',
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#ffffff', fontSize: '0.86rem' }}>
                      {sec.title}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      p: 2,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: 1.2,
                    }}
                  >
                    {sec.items.map(({ q: qObj, globalIndex: qPos }) => {
                      const status = getPaletteStatus(qPos);
                      let bgColor = '#1e293b';
                      let textColor = '#94a3b8';
                      let borderStyle = '1px solid #334155';
                      if (status === 'current') {
                        bgColor = '#1976d2';
                        textColor = '#ffffff';
                        borderStyle = 'none';
                      } else if (status === 'review') {
                        bgColor = '#8b0000';
                        textColor = '#ffffff';
                        borderStyle = 'none';
                      } else if (status === 'answered') {
                        bgColor = '#2e7d32';
                        textColor = '#ffffff';
                        borderStyle = 'none';
                      } else if (status === 'not-answered') {
                        bgColor = '#ea580c';
                        textColor = '#ffffff';
                        borderStyle = 'none';
                      }
                      return (
                        <Box
                          key={qObj?.id ?? qPos}
                          component="button"
                          onClick={() => navigateToQuestion(qPos)}
                          sx={{
                            width: '100%',
                            aspectRatio: '1/1',
                            bgcolor: bgColor,
                            color: textColor,
                            border: borderStyle,
                            borderRadius: '10px 4px 4px 4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            p: 0,
                            '&:hover': { opacity: 0.88, transform: 'scale(1.05)' },
                          }}
                        >
                          {qPos + 1}
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Graph Pop-up Modal */}
      <Dialog 
        open={!!selectedImage} 
        onClose={() => setSelectedImage(null)} 
        maxWidth="lg" 
        fullWidth 
        PaperProps={{ style: { backgroundColor: '#0d0d0f', border: '1px solid rgba(255,255,255,0.1)' } }}
      >
        <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ color: '#fff', fontWeight: 900, letterSpacing: 1 }}>IMAGE PREVIEW</Typography>
          <IconButton onClick={() => setSelectedImage(null)} sx={{ color: '#fff' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ borderColor: 'rgba(255,255,255,0.1)', p: 2, display: 'flex', justifyContent: 'center', bgcolor: '#000' }}>
          {selectedImage && <img src={selectedImage} alt="Preview" style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8 }} />}
        </DialogContent>
      </Dialog>

      {submitConfirmDialog}
      {examResultSummaryDialog}
      {attemptedBlockedDialog}
    </StudentLayout>
  );
}
