import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  Chip,
  Paper,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  Assessment as AssessmentIcon
} from '@mui/icons-material';
import Editor from '@monaco-editor/react';

import { codingAPI, mlExecAPI } from '@/lib/api';
import { summarizeCodingExamSubmissions, extractCodingQuestionColumns, CodingQuestionColumn, toMonacoLanguage } from '@/lib/coding-exam-summary';
import { useAdmin } from '@/context/AdminContext';
import { useToast } from '@/hooks/use-toast';
import { useLookupData, useLookupSubjectsForFilter, isSuperDeptName, normalizeDeptKey } from '@/hooks/use-lookup-data';
import { ALL_LANG_OPTIONS } from '@/components/admin/QuestionForm';
import AdminLayout from '@/components/layouts/AdminLayout';
import * as XLSX from 'xlsx';

export default function SubmissionsDashboard({ type = 'ALL' }: { type?: string }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { logout, isAuthenticated, department } = useAdmin();

  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSub, setSelectedSub] = useState<any>(null);
  const [activeSubIdx, setActiveSubIdx] = useState(0);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRowKeys, setSelectedRowKeys] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // ML Execution output state
  const [mlExecData, setMlExecData] = useState<{
    execution: any; graphs: any[]; images: any[]; metrics: any[];
  } | null>(null);
  const [mlLoading, setMlLoading] = useState(false);
  
  const [editingScore, setEditingScore] = useState<string>('');
  const [isUpdatingScore, setIsUpdatingScore] = useState(false);
  const [isRescoringAptitude, setIsRescoringAptitude] = useState(false);

  const [statusFilter, setStatusFilter] = useState(() => {
    return localStorage.getItem('sub_statusFilter') || 'ALL';
  });
  const [examIdFilter, setExamIdFilter] = useState(type);

  const isDeptLocked = Boolean(department && !isSuperDeptName(department));

  const [filterDate, setFilterDate] = useState(() => {
    return localStorage.getItem('sub_filterDate') || '';
  });
  const [filterDept, setFilterDept] = useState(() => {
    if (department && !isSuperDeptName(department)) return department;
    return localStorage.getItem('sub_filterDept') || 'ALL';
  });
  const [filterYear, setFilterYear] = useState(() => {
    return localStorage.getItem('sub_filterYear') || 'ALL';
  });
  const [filterSemester, setFilterSemester] = useState(() => {
    return localStorage.getItem('sub_filterSemester') || 'ALL';
  });
  const [filterSection, setFilterSection] = useState(() => {
    return localStorage.getItem('sub_filterSection') || 'ALL';
  });
  const [filterLanguage, setFilterLanguage] = useState(() => {
    return localStorage.getItem('sub_filterLanguage') || 'ALL';
  });

  useEffect(() => {
    localStorage.setItem('sub_statusFilter', statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    localStorage.setItem('sub_filterDate', filterDate);
  }, [filterDate]);

  useEffect(() => {
    if (isDeptLocked && department && normalizeDeptKey(filterDept) !== normalizeDeptKey(department)) {
      setFilterDept(department);
    }
  }, [isDeptLocked, department, filterDept]);

  useEffect(() => {
    localStorage.setItem('sub_filterDept', isDeptLocked && department ? department : filterDept);
  }, [filterDept, isDeptLocked, department]);

  useEffect(() => {
    localStorage.setItem('sub_filterYear', filterYear);
  }, [filterYear]);

  useEffect(() => {
    localStorage.setItem('sub_filterSemester', filterSemester);
  }, [filterSemester]);

  const { departments: DEPARTMENTS, years: YEARS, semesters: SEMESTERS, sections: SECTIONS } = useLookupData();

  useEffect(() => { setExamIdFilter(type); }, [type]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin');
      return;
    }
    fetchSubmissions();
  }, [isAuthenticated, statusFilter, examIdFilter, type, filterDate, filterDept, filterYear, filterSemester, filterSection, filterLanguage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, examIdFilter, type, filterDate, filterDept, filterYear, filterSemester, filterSection, filterLanguage]);

  const isExamResponsesMode = examIdFilter === 'Exams' || (examIdFilter !== 'ALL' && examIdFilter !== 'Practice');

  const effectiveFilterDept = isDeptLocked && department ? department : filterDept;

  const fetchSubmissions = async () => {
    setLoading(true);
    setSelectedRowKeys(new Set());
    try {
      const params: any = { 
        limit: isExamResponsesMode ? 10000 : 500,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        examId: examIdFilter !== 'ALL' ? examIdFilter : undefined,
        date: filterDate || undefined,
        department: effectiveFilterDept !== 'ALL' ? effectiveFilterDept : undefined,
        year: filterYear !== 'ALL' ? filterYear : undefined,
        semester: filterSemester !== 'ALL' ? filterSemester : undefined,
        section: filterSection !== 'ALL' ? filterSection : undefined,
        language: filterLanguage !== 'ALL' ? filterLanguage : undefined
      };
      const res = await codingAPI.getAdminSubmissions(params);
      setSubmissions(res.submissions || []);
    } catch (err: any) {
      toast({ title: 'Error', description: err?.message || 'Failed to fetch submissions', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const filteredSubmissions = useMemo(() => {
    const activeDeptKey = effectiveFilterDept && effectiveFilterDept !== 'ALL'
      ? normalizeDeptKey(effectiveFilterDept)
      : '';
    const filtered = submissions.filter(sub => {
      if (activeDeptKey && sub.department && String(sub.department).trim().toUpperCase() !== 'ALL') {
        if (normalizeDeptKey(sub.department) !== activeDeptKey) return false;
      }
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        sub.student_name?.toLowerCase().includes(term) ||
        sub.roll_number?.toLowerCase().includes(term) ||
        sub.question_id?.toString().includes(searchTerm) ||
        sub.language?.toLowerCase().includes(term)
      );
    });

    // If viewing Exams Only or a specific Exam, aggregate by Student + Exam
    if (isExamResponsesMode) {
        const resultList = summarizeCodingExamSubmissions(filtered).map(summary => ({
            ...summary.representative,
            rowKey: `${summary.rollNumber}_${summary.examId || summary.representative.id}`,
            submissionIds: summary.submissionIds,
            student_name: summary.name,
            roll_number: summary.rollNumber,
            created_at: summary.submittedAt || summary.representative.created_at,
            tab_switched: !!summary.tabSwitched,
            score: `${summary.passedCount}/${summary.totalQuestions}`,
            question_id: `${summary.passedCount}/${summary.totalQuestions} executed`,
            executionCompletedCount: summary.executionCompletedCount,
            codingPassedCount: summary.codingPassedCount,
            totalCodingQuestions: summary.totalCodingQuestions,
            firstCodingTestCases: summary.firstCodingTestCases,
            secondCodingTestCases: summary.secondCodingTestCases,
            codingTestCasesByQuestion: summary.codingTestCasesByQuestion,
            assignedCodingQuestions: summary.assignedCodingQuestions,
            aptitudeCorrectCount: summary.aptitudeCorrectCount,
            aptitudeAttemptedCount: summary.aptitudeAttemptedCount,
            totalAptitudeQuestions: summary.totalAptitudeQuestions,
            programmingLanguage: summary.programmingLanguage,
            isAggregated: true,
        }));

        return [...resultList].sort((a, b) => 
          (a.roll_number || '').localeCompare(b.roll_number || '', undefined, { numeric: true, sensitivity: 'base' })
        );
    }

    return [...filtered]
      .map(sub => ({
        ...sub,
        rowKey: String(sub.id),
        submissionIds: [sub.id],
      }))
      .sort((a, b) => 
        (a.roll_number || '').localeCompare(b.roll_number || '', undefined, { numeric: true, sensitivity: 'base' })
      );
  }, [submissions, searchTerm, isExamResponsesMode]);

  const codingQuestionColumns = useMemo<CodingQuestionColumn[]>(
    () => (isExamResponsesMode ? extractCodingQuestionColumns(filteredSubmissions) : []),
    [isExamResponsesMode, filteredSubmissions]
  );

  const totalPages = Math.ceil(filteredSubmissions.length / itemsPerPage);
  const paginatedSubmissions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredSubmissions.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredSubmissions, currentPage, itemsPerPage]);

  const handleViewCode = async (sub: any) => {
    setMlExecData(null);
    setCopiedCode(false);
    if (sub.isAggregated) {
        const rollKey = (x: any) => String(x.roll_number || x.student_id || '').trim().toUpperCase();
        const examKey = (x: any) => String(x.exam_id || '').trim();
        const baseGroup = submissions.filter(
          s => rollKey(s) === rollKey(sub) && examKey(s) === examKey(sub)
        );
        const group = baseGroup.length > 0 ? baseGroup : [sub];

        setSelectedSub({ ...sub, group });
        setActiveSubIdx(0);
        setEditingScore(String(group[0]?.score ?? ''));
        setCodeModalOpen(true);
        setDetailLoading(true);
        try {
          const detailedGroup = await Promise.all(
            group.map((s) =>
              codingAPI.getSubmissionDetail(s.id)
                .then((res) => (res?.submission ? { ...s, ...res.submission } : s))
                .catch(() => s)
            )
          );
          setSelectedSub((prev: any) => prev ? { ...prev, group: detailedGroup } : prev);
          const first = detailedGroup[0];
          if (first) {
            setEditingScore(String(first.score ?? ''));
            fetchMlExec(first.student_id, first.question_id, first.exam_id);
          }
        } finally {
          setDetailLoading(false);
        }
        return;
    }

    setDetailLoading(true);
    try {
      const res = await codingAPI.getSubmissionDetail(sub.id);
      if (!res?.submission) {
        throw new Error(res?.error || 'Submission details not found');
      }
      setSelectedSub(res.submission);
      setActiveSubIdx(0);
      setEditingScore(String(res.submission.score ?? ''));
      setCodeModalOpen(true);
      fetchMlExec(res.submission.student_id, res.submission.question_id, res.submission.exam_id);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch submission details', variant: 'destructive' });
    } finally {
      setDetailLoading(false);
    }
  };

  const fetchMlExec = async (studentId: any, questionId: any, examId: any) => {
    if (!studentId || !questionId) return;
    setMlLoading(true);
    try {
      const data = await mlExecAPI.getAdminExecution(studentId, questionId, examId || null);
      if (data?.execution) setMlExecData(data);
      else setMlExecData(null);
    } catch {
      setMlExecData(null);
    } finally {
      setMlLoading(false);
    }
  };

  const handleUpdateScore = async () => {
    const numScore = parseInt(editingScore, 10);
    if (isNaN(numScore) || numScore < 0 || numScore > 100) {
      return toast({ title: 'Invalid Score', description: 'Score must be between 0 and 100', variant: 'destructive' });
    }
    
    setIsUpdatingScore(true);
    try {
      const res = await codingAPI.updateSubmissionScore(selectedSub.id, numScore);
      if (res.success) {
        toast({ title: 'Score Updated', description: 'The submission score was updated manually.' });
        setSelectedSub((prev: any) => ({ ...prev, score: numScore, status: 'Manual Grade' }));
        fetchSubmissions();
      } else {
        toast({ title: 'Error', description: res.error || 'Failed to update score', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'An error occurred while updating the score.', variant: 'destructive' });
    } finally {
      setIsUpdatingScore(false);
    }
  };

  const getRowKey = (sub: any) => String(sub.rowKey || sub.id);

  const getSubmissionIdsForRow = (sub: any): number[] =>
    Array.isArray(sub.submissionIds) && sub.submissionIds.length > 0 ? sub.submissionIds : [sub.id];

  const handleToggleSelectRow = (rowKey: string) => {
    setSelectedRowKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  const allPageSelected =
    paginatedSubmissions.length > 0 &&
    paginatedSubmissions.every((sub) => selectedRowKeys.has(getRowKey(sub)));

  const handleToggleSelectPage = () => {
    setSelectedRowKeys((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        paginatedSubmissions.forEach((sub) => next.delete(getRowKey(sub)));
      } else {
        paginatedSubmissions.forEach((sub) => next.add(getRowKey(sub)));
      }
      return next;
    });
  };

  const handleDeleteRow = async (sub: any) => {
    const ids = getSubmissionIdsForRow(sub);
    const confirmText =
      sub.isAggregated && ids.length > 1
        ? `Delete exam response for ${sub.student_name || 'this student'} (${sub.roll_number || sub.id}) across ${ids.length} question submission(s)?`
        : 'Are you sure you want to delete this submission?';
    if (!window.confirm(confirmText)) return;
    try {
      const res =
        ids.length > 1
          ? await codingAPI.bulkDeleteSubmissions(ids)
          : await codingAPI.deleteSubmission(ids[0]);
      if (res.success || !res.error) {
        toast({ title: 'Success', description: `${ids.length > 1 ? `${ids.length} submission records` : 'Submission'} deleted successfully` });
        fetchSubmissions();
      } else {
        toast({ title: 'Error', description: res.error || 'Failed to delete', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete submission', variant: 'destructive' });
    }
  };

  const handleBulkDelete = async () => {
    const selectedRows = filteredSubmissions.filter((sub) => selectedRowKeys.has(getRowKey(sub)));
    const allIds = Array.from(
      new Set(selectedRows.flatMap((sub) => getSubmissionIdsForRow(sub)).filter((id) => Number.isFinite(Number(id))))
    );
    if (allIds.length === 0) return;

    if (
      !window.confirm(
        `Bulk delete ${selectedRows.length} selected row(s) (${allIds.length} database submission record(s))? This cannot be undone.`
      )
    ) {
      return;
    }

    setIsBulkDeleting(true);
    try {
      const res = await codingAPI.bulkDeleteSubmissions(allIds);
      if (res.success || !res.error) {
        toast({
          title: 'Bulk Delete Complete',
          description: res.message || `Deleted ${allIds.length} submission record(s).`,
        });
        setSelectedRowKeys(new Set());
        fetchSubmissions();
      } else {
        toast({ title: 'Error', description: res.error || 'Bulk delete failed', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Bulk delete failed', variant: 'destructive' });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleRescoreAptitude = async () => {
    setIsRescoringAptitude(true);
    try {
      const res = await codingAPI.rescoreAptitude();
      toast({
        title: 'Aptitude Rescore Complete',
        description: `Updated ${res?.updatedCount || 0} of ${res?.totalScanned || 0} aptitude submission(s).`,
      });
      await fetchSubmissions();
    } catch (err: any) {
      toast({
        title: 'Rescore Failed',
        description: err?.message || 'Failed to rescore aptitude submissions.',
        variant: 'destructive',
      });
    } finally {
      setIsRescoringAptitude(false);
    }
  };

  const handleExport = () => {
    const data = isExamResponsesMode
      ? filteredSubmissions.map((s) => {
          const codingTcCols: Record<string, string> = {};
          codingQuestionColumns.forEach((col, colIdx) => {
            const label = col.title
              ? `Passed TC Q${colIdx + 1} (${col.title})`
              : `Passed TC Q${colIdx + 1} (#${col.questionId})`;
            const tc = s.codingTestCasesByQuestion?.[col.questionId];
            codingTcCols[label] = tc ? `${tc.passed}/${tc.total}` : '-';
          });
          return {
            ID: s.id,
            'Student Name': s.student_name,
            'Roll Number': s.roll_number,
            'Coding Score': s.totalCodingQuestions > 0 ? `${s.codingPassedCount}/${s.totalCodingQuestions} (${s.executionCompletedCount} executed)` : '0/0',
            Integrity: s.tab_switched ? 'Tab Switch' : 'Clean',
            ...codingTcCols,
            'Aptitude Score': s.totalAptitudeQuestions > 0 ? `${s.aptitudeCorrectCount}/${s.totalAptitudeQuestions}` : '-',
            'Programming Language': s.programmingLanguage || '-',
            Time: new Date(s.created_at).toLocaleString(),
          };
        })
      : submissions.map(s => ({
          ID: s.id, Student: s.student_name, Roll: s.roll_number,
          QuestionID: s.question_id, ExamID: s.exam_id || 'Practice',
          Subject: s.question_subject || '-',
          Language: s.language, Status: s.status, Score: s.score,
          TabSwitched: s.tab_switched ? 'Yes' : 'No',
          Time: new Date(s.created_at).toLocaleString()
        }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Submissions");
    XLSX.writeFile(wb, `Submissions_${Date.now()}.xlsx`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Accepted': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'Wrong Answer': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'Runtime Error': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'Compilation Error': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <AdminLayout onLogout={logout}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
              {type === 'Practice' ? 'Practice Responses' : type === 'Exams' ? 'Exam Responses' : 'Submissions Dashboard'}
            </h1>
            <p className="text-[var(--text-secondary)] font-medium mt-1">
              {type === 'Practice' ? 'History of student practice sessions.' : type === 'Exams' ? 'Overview of coding exam results.' : 'Track all coding assessment and practice records.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {isExamResponsesMode && (
              <button
                onClick={handleRescoreAptitude}
                disabled={isRescoringAptitude || loading}
                className="px-4 py-2 border border-[var(--primary)] text-[var(--primary)] rounded-lg font-semibold hover:bg-[rgba(99,102,241,0.08)] disabled:opacity-40 transition-colors flex items-center gap-2"
                title="Re-grade all submitted aptitude responses"
              >
                <AssessmentIcon style={{ fontSize: 18 }} />
                {isRescoringAptitude ? 'Rescoring...' : 'Rescore Aptitude'}
              </button>
            )}
            <button
              onClick={handleBulkDelete}
              disabled={selectedRowKeys.size === 0 || isBulkDeleting}
              className="px-4 py-2 rounded-lg font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              title="Delete selected responses"
            >
              <DeleteIcon style={{ fontSize: 18 }} />
              {isBulkDeleting ? 'Deleting...' : `Bulk Delete${selectedRowKeys.size > 0 ? ` (${selectedRowKeys.size})` : ''}`}
            </button>
            <button
              onClick={handleExport}
              className="px-4 py-2 border border-[var(--border)] rounded-lg text-[var(--text-primary)] hover:bg-[var(--border)] transition-colors flex items-center gap-2"
            >
              <DownloadIcon style={{ fontSize: 18 }} />
              Export
            </button>
            <button
              onClick={fetchSubmissions}
              className="btn-gradient px-4 py-2 rounded-lg font-semibold text-white flex items-center gap-2"
            >
              <RefreshIcon style={{ fontSize: 18 }} />
              Refresh
            </button>
          </div>
        </div>

        <Paper variant="outlined" sx={{ p: 2.5, bgcolor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <Typography variant="subtitle2" sx={{ color: 'var(--text-secondary)', fontWeight: 600, mb: 2 }}>
            Filters
          </Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                type="date"
                size="small"
                fullWidth
                label="Date"
                InputLabelProps={{ shrink: true }}
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                sx={{ '& .MuiInputBase-root': { color: 'var(--text-primary)' }, '& .MuiInputLabel-root': { color: 'var(--text-secondary)' } }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Department</InputLabel>
                <Select 
                  value={effectiveFilterDept} 
                  label="Department" 
                  onChange={(e) => setFilterDept(e.target.value)} 
                  disabled={isDeptLocked}
                  sx={{ color: 'var(--text-primary)' }}
                >
                  {!isDeptLocked && <MenuItem value="ALL">All Departments</MenuItem>}
                  {DEPARTMENTS.map((d) => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={1.5}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Year</InputLabel>
                <Select value={filterYear} label="Year" onChange={(e) => setFilterYear(e.target.value)} sx={{ color: 'var(--text-primary)' }}>
                  <MenuItem value="ALL">All Years</MenuItem>
                  {YEARS.map((y) => <MenuItem key={y.value} value={y.value}>{y.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={1.5}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Semester</InputLabel>
                <Select value={filterSemester} label="Semester" onChange={(e) => setFilterSemester(e.target.value)} sx={{ color: 'var(--text-primary)' }}>
                  <MenuItem value="ALL">All Semesters</MenuItem>
                  {SEMESTERS.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={1.5}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Section</InputLabel>
                <Select value={filterSection} label="Section" onChange={(e) => setFilterSection(e.target.value)} sx={{ color: 'var(--text-primary)' }}>
                  <MenuItem value="ALL">All Sections</MenuItem>
                  {SECTIONS.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={1.5}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Language</InputLabel>
                <Select value={filterLanguage} label="Language" onChange={(e) => setFilterLanguage(e.target.value)} sx={{ color: 'var(--text-primary)' }}>
                  <MenuItem value="ALL">All Languages</MenuItem>
                  <MenuItem value="aptitude">Aptitude (MCQ / Fill Blank)</MenuItem>
                  {ALL_LANG_OPTIONS.map((l) => <MenuItem key={l.value} value={l.value}>{l.label}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={1.5}>
              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: 'var(--text-secondary)' }}>Status</InputLabel>
                <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value as string)} sx={{ color: 'var(--text-primary)' }}>
                    <MenuItem value="ALL">All Statuses</MenuItem>
                    <MenuItem value="Accepted">Accepted</MenuItem>
                    <MenuItem value="Wrong Answer">Wrong Answer</MenuItem>
                    <MenuItem value="Runtime Error">Runtime Error</MenuItem>
                    <MenuItem value="Compilation Error">Compilation Error</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={1.5}>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <SearchIcon className="text-[var(--text-secondary)] text-sm" />
                </div>
                <input
                  type="text"
                  placeholder="Roll..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder-[var(--text-secondary)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </Grid>
          </Grid>
        </Paper>

        {/* Table */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[var(--shadow-medium)] overflow-hidden">
          {loading ? (
            <div className="text-center py-16">
              <div className="w-8 h-8 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-[var(--text-secondary)]">Loading submissions...</p>
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-[var(--text-secondary)]">No submissions found.</p>
            </div>
          ) : (
            <div>
              {selectedRowKeys.size > 0 && (
                <div className="px-6 py-3 bg-red-500/10 border-b border-red-500/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-red-500">
                      {selectedRowKeys.size} response(s) selected
                    </span>
                    {selectedRowKeys.size < filteredSubmissions.length && (
                      <button
                        onClick={() => setSelectedRowKeys(new Set(filteredSubmissions.map(getRowKey)))}
                        className="text-xs font-bold underline text-[var(--primary)] hover:opacity-80"
                      >
                        Select all {filteredSubmissions.length} filtered results
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedRowKeys(new Set())}
                      className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Clear
                    </button>
                  </div>
                  <button
                    onClick={handleBulkDelete}
                    disabled={isBulkDeleting}
                    className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <DeleteIcon style={{ fontSize: 15 }} />
                    {isBulkDeleting ? 'Deleting...' : `Delete Selected (${selectedRowKeys.size})`}
                  </button>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[rgba(99,102,241,0.02)] border-b border-[var(--border)]">
                    {isExamResponsesMode ? (
                      <tr>
                        <th className="px-4 py-4 text-left">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            onChange={handleToggleSelectPage}
                            aria-label="Select all rows on current page"
                            className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
                          />
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">ID</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Student Name</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Roll Number</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Coding Score</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Integrity</th>
                        {codingQuestionColumns.map((col, colIdx) => (
                          <th
                            key={col.questionId}
                            title={col.title ? `Q${colIdx + 1}: ${col.title} (#${col.questionId})` : `Coding Question #${col.questionId}`}
                            className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap"
                          >
                            <div>Coding Q{colIdx + 1} TC</div>
                            {col.title && (
                              <div className="text-[10px] font-medium normal-case tracking-normal opacity-75 max-w-[140px] truncate">
                                {col.title}
                              </div>
                            )}
                          </th>
                        ))}
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Aptitude Score</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Programming Language</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Actions</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Time</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Delete</th>
                      </tr>
                    ) : (
                      <tr>
                        <th className="px-4 py-4 text-left">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            onChange={handleToggleSelectPage}
                            aria-label="Select all rows on current page"
                            className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
                          />
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">ID</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Student</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Roll</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Subject</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">QID</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Integrity</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Score</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Lang</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Time</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Actions</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {paginatedSubmissions.map((sub) => {
                      const rKey = getRowKey(sub);
                      const isChecked = selectedRowKeys.has(rKey);
                      const renderTestCasesPill = (tc: { passed: number; total: number; title?: string } | null) => {
                        if (!tc) return <span className="text-xs text-[var(--text-secondary)] font-semibold">-</span>;
                        const allPass = tc.total > 0 && tc.passed >= tc.total;
                        const partial = tc.passed > 0 && tc.passed < tc.total;
                        return (
                          <span
                            title={tc.title || ''}
                            className={`px-2.5 py-1 text-xs font-bold rounded-full inline-block whitespace-nowrap ${
                              allPass
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                                : partial
                                  ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300'
                                  : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                            }`}
                          >
                            {tc.passed}/{tc.total}
                          </span>
                        );
                      };

                      if (isExamResponsesMode) {
                        const aptPct =
                          sub.totalAptitudeQuestions > 0
                            ? Math.round((sub.aptitudeCorrectCount / sub.totalAptitudeQuestions) * 100)
                            : 0;
                        return (
                          <tr key={rKey} className={`hover:bg-[rgba(99,102,241,0.02)] transition-colors ${isChecked ? 'bg-[rgba(99,102,241,0.06)]' : ''}`}>
                            <td className="px-4 py-4">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleSelectRow(rKey)}
                                aria-label={`Select ${sub.roll_number}`}
                                className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-4 text-sm text-[var(--text-primary)] font-medium">{sub.id}</td>
                            <td className="px-4 py-4 text-sm text-[var(--text-primary)] font-semibold whitespace-nowrap">{sub.student_name}</td>
                            <td className="px-4 py-4 text-sm text-[var(--text-primary)] font-mono whitespace-nowrap">{sub.roll_number}</td>
                            <td className="px-4 py-4 text-sm whitespace-nowrap">
                              {sub.totalCodingQuestions > 0 ? (
                                <div className="flex flex-col">
                                  <span
                                    className={`font-bold ${
                                      sub.codingPassedCount >= sub.totalCodingQuestions
                                        ? 'text-green-600 dark:text-green-400'
                                        : sub.codingPassedCount > 0
                                          ? 'text-yellow-600 dark:text-yellow-400'
                                          : 'text-red-600 dark:text-red-400'
                                    }`}
                                  >
                                    {sub.codingPassedCount}/{sub.totalCodingQuestions}
                                  </span>
                                  <span className="text-[11px] text-[var(--text-secondary)] font-semibold">
                                    {sub.executionCompletedCount}/{sub.totalCodingQuestions} executed
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-[var(--text-secondary)]">-</span>
                              )}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <Chip
                                label={sub.tab_switched ? 'Tab Switch' : 'Clean'}
                                color={sub.tab_switched ? 'warning' : 'success'}
                                size="small"
                                variant="outlined"
                              />
                            </td>
                            {codingQuestionColumns.map((col) => (
                              <td key={col.questionId} className="px-4 py-4 whitespace-nowrap">
                                {renderTestCasesPill(sub.codingTestCasesByQuestion?.[col.questionId] || null)}
                              </td>
                            ))}
                            <td className="px-4 py-4 text-sm whitespace-nowrap">
                              {sub.totalAptitudeQuestions > 0 ? (
                                <span
                                  className={`px-2.5 py-1 text-xs font-bold rounded-full inline-block ${
                                    aptPct >= 50
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                      : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                                  }`}
                                >
                                  {sub.aptitudeCorrectCount}/{sub.totalAptitudeQuestions} ({aptPct}%)
                                </span>
                              ) : (
                                <span className="text-xs text-[var(--text-secondary)] font-semibold">-</span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-sm text-[var(--text-primary)] font-bold uppercase whitespace-nowrap">
                              {sub.programmingLanguage || '-'}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <button
                                onClick={() => handleViewCode(sub)}
                                className="px-2.5 py-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-lg transition-colors flex items-center gap-1 text-blue-600 dark:text-blue-400 text-xs font-bold whitespace-nowrap"
                                title="View Student Submissions"
                              >
                                <VisibilityIcon style={{ fontSize: 16 }} />
                                <span>View Code</span>
                              </button>
                            </td>
                            <td className="px-4 py-4 text-sm text-[var(--text-secondary)] whitespace-nowrap">
                              {new Date(sub.created_at).toLocaleString()}
                            </td>
                            <td className="px-4 py-4 text-center">
                              <button
                                onClick={() => handleDeleteRow(sub)}
                                className="p-2 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-colors"
                                title="Delete Student Exam Response"
                              >
                                <DeleteIcon className="text-red-600 dark:text-red-400 text-lg" />
                              </button>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={rKey} className={`hover:bg-[rgba(99,102,241,0.02)] transition-colors ${isChecked ? 'bg-[rgba(99,102,241,0.06)]' : ''}`}>
                          <td className="px-4 py-4">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleSelectRow(rKey)}
                              aria-label={`Select submission ${sub.id}`}
                              className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-sm text-[var(--text-primary)] font-medium">{sub.id}</td>
                          <td className="px-6 py-4 text-sm text-[var(--text-primary)]">{sub.student_name}</td>
                          <td className="px-6 py-4 text-sm text-[var(--text-primary)]">{sub.roll_number}</td>
                          <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">{sub.question_subject || sub.subject || '-'}</td>
                          <td className="px-6 py-4 text-sm text-[var(--text-primary)] font-bold">{sub.question_id}</td>
                          <td className="px-6 py-4">
                            <Chip 
                                label={sub.tab_switched ? 'Tab Switch' : 'Clean'} 
                                color={sub.tab_switched ? 'warning' : 'success'} 
                                size="small" 
                                variant="outlined" 
                            />
                          </td>
                          <td className="px-6 py-4 text-sm text-[var(--text-primary)] font-bold">{sub.score}</td>
                          <td className="px-6 py-4 text-sm text-[var(--text-primary)] uppercase">{sub.language}</td>
                          <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">
                            {new Date(sub.created_at).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleViewCode(sub)}
                                className="px-2.5 py-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-lg transition-colors flex items-center gap-1 text-blue-600 dark:text-blue-400 text-xs font-bold whitespace-nowrap"
                                title="View Student Code"
                              >
                                <VisibilityIcon style={{ fontSize: 16 }} />
                                <span>View Code</span>
                              </button>
                              <button
                                onClick={() => handleDeleteRow(sub)}
                                className="p-2 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <DeleteIcon className="text-red-600 dark:text-red-400 text-lg" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* Pagination controls */}
          {!loading && filteredSubmissions.length > 0 && (
            <div className="px-6 py-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 bg-[rgba(99,102,241,0.01)]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">Show</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  className="px-2 py-1 text-xs bg-[var(--background)] border border-[var(--border)] rounded-md text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                >
                  {[10, 25, 50, 100].map(val => (
                    <option key={val} value={val}>{val}</option>
                  ))}
                </select>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">entries</span>
                <span className="text-xs font-semibold text-[var(--text-secondary)] ml-4">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredSubmissions.length)} of {filteredSubmissions.length} entries
                </span>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] text-[var(--text-primary)] hover:bg-[rgba(99,102,241,0.04)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    First
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] text-[var(--text-primary)] hover:bg-[rgba(99,102,241,0.04)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    Prev
                  </button>
                  
                  {/* Page Numbers */}
                  {(() => {
                    const pages = [];
                    const start = Math.max(1, currentPage - 2);
                    const end = Math.min(totalPages, start + 4);
                    const adjustedStart = Math.max(1, end - 4);
                    
                    for (let i = adjustedStart; i <= end; i++) {
                      pages.push(
                        <button
                          key={i}
                          onClick={() => setCurrentPage(i)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentPage === i ? 'bg-[var(--primary)] text-white' : 'border border-[var(--border)] text-[var(--text-primary)] hover:bg-[rgba(99,102,241,0.04)]'}`}
                        >
                          {i}
                        </button>
                      );
                    }
                    return pages;
                  })()}

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] text-[var(--text-primary)] hover:bg-[rgba(99,102,241,0.04)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    Next
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] text-[var(--text-primary)] hover:bg-[rgba(99,102,241,0.04)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    Last
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Code Modal */}
      {codeModalOpen && selectedSub && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[var(--shadow-large)] max-w-5xl w-full mx-4 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-[var(--border)] flex items-center justify-between flex-shrink-0 gap-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--text-primary)]">Submission Details</h2>
                <p className="text-[var(--text-secondary)] mt-1">
                  {selectedSub.student_name} ({selectedSub.roll_number})
                </p>
              </div>
              {selectedSub.isAggregated && (
                <div className="flex flex-wrap items-center gap-2 ml-auto mr-2">
                  {(selectedSub.totalCodingQuestions ?? 0) > 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      Coding: {selectedSub.codingPassedCount ?? 0}/{selectedSub.totalCodingQuestions}
                    </span>
                  )}
                  {(selectedSub.totalAptitudeQuestions ?? 0) > 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      Aptitude: {selectedSub.aptitudeCorrectCount ?? 0}/{selectedSub.totalAptitudeQuestions}
                    </span>
                  )}
                </div>
              )}
              <button
                onClick={() => setCodeModalOpen(false)}
                className="p-2 hover:bg-[var(--border)] rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
              {/* Question Sidebar for Aggregated View */}
              {selectedSub.group && selectedSub.group.length > 0 && (
                <div className="w-full md:w-64 border-r border-[var(--border)] bg-[rgba(99,102,241,0.02)] overflow-y-auto max-h-[20vh] md:max-h-full flex-shrink-0">
                  <div className="p-4 border-b border-[var(--border)] bg-[var(--surface)]">
                    <p className="text-xs font-bold text-[var(--text-secondary)] uppercase">Attempted Questions ({selectedSub.group.length})</p>
                  </div>
                  <div className="flex flex-col">
                    {selectedSub.group.map((s: any, i: number) => (
                      <button
                        key={s.id}
                        onClick={() => {
                            setActiveSubIdx(i);
                            setEditingScore(String(s.score ?? ''));
                            setMlExecData(null);
                            setCopiedCode(false);
                            fetchMlExec(s.student_id, s.question_id, s.exam_id);
                        }}
                        className={`p-4 text-left border-b border-[var(--border)] transition-colors hover:bg-[rgba(99,102,241,0.05)] ${activeSubIdx === i ? 'bg-white dark:bg-gray-800 border-l-4 border-l-[var(--primary)] shadow-sm' : ''}`}
                      >
                        <p className={`text-sm font-bold truncate ${activeSubIdx === i ? 'text-[var(--primary)]' : 'text-[var(--text-primary)]'}`}>
                          {s.question_title || `QID: ${s.question_id}`}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-1">{s.question_subject || s.subject || 'Coding Problem'}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                           <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${getStatusColor(s.status)}`}>{s.status}</span>
                           <span className="text-[10px] font-bold text-[var(--text-secondary)]">{s.score}%</span>
                           <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded">
                             {s.is_aptitude || String(s.language || '').toLowerCase() === 'aptitude' ? 'APT' : 'TC'}: {s.passed_test_cases || 0}/{s.total_test_cases || 0}
                           </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="flex-1 overflow-y-auto">
                {(() => {
                  const current = selectedSub.group ? selectedSub.group[activeSubIdx] : selectedSub;
                  if (!current) return null;
                  
                  return (
                    <div className="p-6">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <span className="text-xs font-bold text-[var(--text-secondary)] uppercase">Status</span>
                          <div className={`mt-1 px-2 py-1 text-xs font-medium rounded-full inline-block ${getStatusColor(current.status)}`}>
                            {current.status}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[var(--text-secondary)] uppercase block mb-1">Score (Edit)</span>
                          <div className="flex items-center gap-2 mt-1">
                              <input 
                                 type="number" 
                                 value={editingScore} 
                                 onChange={(e) => setEditingScore(e.target.value)} 
                                 className="w-20 px-2 py-1 text-sm bg-[var(--background)] border border-[var(--border)] rounded text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                                 min="0" max="100"
                              />
                              <button 
                                 onClick={async () => {
                                    const numScore = parseInt(editingScore, 10);
                                    if (isNaN(numScore) || numScore < 0 || numScore > 100) return;
                                    setIsUpdatingScore(true);
                                    try {
                                      const res = await codingAPI.updateSubmissionScore(current.id, numScore);
                                      if (res.success) {
                                        toast({ title: 'Score Updated' });
                                        if (selectedSub.group) {
                                            const newGroup = [...selectedSub.group];
                                            newGroup[activeSubIdx] = { ...newGroup[activeSubIdx], score: numScore, status: 'Manual Grade' };
                                            setSelectedSub({ ...selectedSub, group: newGroup });
                                        } else {
                                            setSelectedSub({ ...selectedSub, score: numScore, status: 'Manual Grade' });
                                        }
                                        fetchSubmissions();
                                      }
                                    } finally { setIsUpdatingScore(false); }
                                 }} 
                                 disabled={isUpdatingScore || String(current.score) === editingScore}
                                 className="px-2 py-1 text-xs bg-[var(--primary)] text-white rounded font-bold disabled:opacity-50"
                              >
                                 {isUpdatingScore ? '...' : 'Save'}
                              </button>
                          </div>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[var(--text-secondary)] uppercase">Language</span>
                          <p className="text-[var(--text-primary)] font-medium mt-1 uppercase">{current.language}</p>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                            {current.is_aptitude || String(current.language || '').toLowerCase() === 'aptitude' ? 'Evaluation' : 'Test Cases'}
                          </span>
                          <p className="text-[var(--text-primary)] font-medium mt-1">
                            {current.passed_test_cases}/{current.total_test_cases}
                          </p>
                          {!(current.is_aptitude || String(current.language || '').toLowerCase() === 'aptitude') && (current.visible_cases_count > 0 || current.hidden_cases_count > 0) && (
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                              {current.visible_cases_count || 0} visible + {current.hidden_cases_count || 0} hidden
                            </p>
                          )}
                        </div>
                      </div>

                      {current.is_aptitude || String(current.language || '').toLowerCase() === 'aptitude' ? (
                        <div className="space-y-4">
                          {current.question_text && (
                            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
                              <span className="text-xs font-bold text-[var(--text-secondary)] uppercase block mb-1.5">Aptitude Question</span>
                              <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">{current.question_text}</p>
                            </div>
                          )}
                          {Array.isArray(current.options) && current.options.length > 0 && (
                            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
                              <span className="text-xs font-bold text-[var(--text-secondary)] uppercase block mb-2">Options</span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {current.options.map((opt: string, optIdx: number) => (
                                  <div key={optIdx} className="text-sm text-[var(--text-primary)] px-3 py-2 rounded-lg border border-[var(--border)]">
                                    <strong>{String.fromCharCode(65 + optIdx)}.</strong> {opt}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)]">
                              <span className="text-xs font-bold text-[var(--text-secondary)] uppercase block mb-1">Student Answer</span>
                              <p className="text-sm font-semibold text-[var(--text-primary)]">{current.code || '(No answer)'}</p>
                            </div>
                            {current.correct_answer && (
                              <div className="p-4 rounded-xl border border-green-500/30 bg-green-500/5">
                                <span className="text-xs font-bold text-green-600 dark:text-green-400 uppercase block mb-1">Correct Answer</span>
                                <p className="text-sm font-semibold text-green-600 dark:text-green-400">{current.correct_answer}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                      <>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                          Submitted Code {current.question_title ? `— ${current.question_title}` : ''}
                        </span>
                        <button
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(current.code || '');
                              setCopiedCode(true);
                              setTimeout(() => setCopiedCode(false), 1800);
                            } catch {}
                          }}
                          disabled={!current.code}
                          className="px-2.5 py-1 text-xs font-bold rounded-md border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--border)] disabled:opacity-40 flex items-center gap-1"
                        >
                          {copiedCode ? <CheckIcon style={{ fontSize: 14 }} /> : <CopyIcon style={{ fontSize: 14 }} />}
                          <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                        </button>
                      </div>

                      <div className="h-[45vh] border border-[var(--border)] rounded-xl overflow-hidden bg-[#1e1e1e]">
                        {detailLoading ? (
                          <div className="h-full flex flex-col items-center justify-center text-gray-300 text-sm gap-2">
                            <div className="w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                            <span>Loading student code...</span>
                          </div>
                        ) : (
                          <Editor
                            height="100%"
                            language={toMonacoLanguage(current.language)}
                            value={current.code || '// No source code recorded for this submission.'}
                            theme="vs-dark"
                            options={{
                              readOnly: true,
                              minimap: { enabled: false },
                              fontSize: 13,
                              lineNumbers: 'on',
                              scrollBeyondLastLine: false,
                            }}
                          />
                        )}
                      </div>
                      </>
                      )}

                      {/* ── Execution Output Section ── */}
                      {mlLoading && (
                        <div className="flex items-center gap-2 mt-4 text-[var(--text-secondary)] text-sm">
                          <div className="w-4 h-4 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                          Loading execution output...
                        </div>
                      )}

                      <div className="mt-5 space-y-4">

                        {/* ── Fallback: stdout from code_submissions (always visible if exists) ── */}
                        {!mlLoading && !mlExecData && current.stdout && (
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)] mb-1.5">📤 Output</p>
                            <pre className="bg-[#0d0d0f] border border-[rgba(42,255,255,0.15)] rounded-xl p-4 text-sm font-mono text-[#22d3ee] overflow-x-auto whitespace-pre-wrap max-h-52 overflow-y-auto">
                              {current.stdout}
                            </pre>
                          </div>
                        )}
                        {!mlLoading && !mlExecData && current.stderr && (
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-red-400 mb-1.5">⚠️ Error / Stderr</p>
                            <pre className="bg-[#0d0d0f] border border-[rgba(248,113,113,0.2)] rounded-xl p-4 text-sm font-mono text-red-400 overflow-x-auto whitespace-pre-wrap max-h-40 overflow-y-auto">
                              {current.stderr}
                            </pre>
                          </div>
                        )}

                        {/* ── Full ML Execution data (graphs, metrics, images, stdout) ── */}
                        {mlExecData && !mlLoading && (() => {
                          const { execution, graphs, images, metrics } = mlExecData;
                          return (
                            <>
                              {/* stdout */}
                              {execution?.stdout && (
                                <div>
                                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)] mb-1.5">📤 Output</p>
                                  <pre className="bg-[#0d0d0f] border border-[rgba(42,255,255,0.15)] rounded-xl p-4 text-sm font-mono text-[#22d3ee] overflow-x-auto whitespace-pre-wrap max-h-52 overflow-y-auto">
                                    {execution.stdout}
                                  </pre>
                                </div>
                              )}

                              {/* stderr */}
                              {execution?.stderr && (
                                <div>
                                  <p className="text-xs font-bold uppercase tracking-widest text-red-400 mb-1.5">⚠️ Error / Stderr</p>
                                  <pre className="bg-[#0d0d0f] border border-[rgba(248,113,113,0.2)] rounded-xl p-4 text-sm font-mono text-red-400 overflow-x-auto whitespace-pre-wrap max-h-40 overflow-y-auto">
                                    {execution.stderr}
                                  </pre>
                                </div>
                              )}

                              {/* Metrics */}
                              {metrics && metrics.length > 0 && (
                                <div>
                                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)] mb-2">📊 Metrics</p>
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {metrics.map((m: any, i: number) => (
                                      <div key={i} className="bg-[rgba(99,102,241,0.08)] border border-[rgba(99,102,241,0.2)] rounded-xl p-3 text-center">
                                        <p className="text-xs text-[var(--text-secondary)] uppercase font-bold truncate">{m.metric_name}</p>
                                        <p className="text-lg font-extrabold text-[var(--primary)] mt-1">
                                          {typeof m.metric_value === 'number' ? m.metric_value.toFixed(4) : m.metric_value}
                                          {m.metric_unit ? <span className="text-xs ml-1 font-normal text-[var(--text-secondary)]">{m.metric_unit}</span> : null}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Graphs */}
                              {graphs && graphs.length > 0 && (
                                <div>
                                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)] mb-2">📈 Graphs</p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {graphs.map((g: any, i: number) => (
                                      <div key={i} className="bg-[rgba(0,0,0,0.3)] border border-[var(--border)] rounded-xl overflow-hidden">
                                        {g.graph_title && <p className="text-xs font-bold text-[var(--text-secondary)] px-3 pt-2">{g.graph_title}</p>}
                                        <img
                                          src={g.base64_data}
                                          alt={g.graph_title || `Graph ${i + 1}`}
                                          className="w-full object-contain max-h-72"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Images */}
                              {images && images.length > 0 && (
                                <div>
                                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-secondary)] mb-2">🖼️ Images</p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {images.map((img: any, i: number) => (
                                      <div key={i} className="bg-[rgba(0,0,0,0.3)] border border-[var(--border)] rounded-xl overflow-hidden">
                                        {img.image_label && <p className="text-xs font-bold text-[var(--text-secondary)] px-3 pt-2">{img.image_label}</p>}
                                        <img
                                          src={img.base64_data}
                                          alt={img.image_label || `Image ${i + 1}`}
                                          className="w-full object-contain max-h-72"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}

                      </div>


                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
