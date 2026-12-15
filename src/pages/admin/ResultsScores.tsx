import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download as DownloadIcon, Delete as DeleteIcon, Search as SearchIcon,
  FilterList as FilterListIcon, Code as CodeIcon, Assessment as AssessmentIcon,
  CheckCircle as CheckCircleIcon, Cancel as CancelIcon,
  Visibility as VisibilityIcon, ContentCopy as CopyIcon, Check as CheckIcon,
} from '@mui/icons-material';
import Editor from '@monaco-editor/react';
import * as XLSX from 'xlsx';

import { useToast } from '@/hooks/use-toast';
import { useAdmin } from '@/context/AdminContext';
import { adminAPI, codingAPI, Response } from '@/lib/api';
import { summarizeCodingExamSubmissions, toMonacoLanguage } from '@/lib/coding-exam-summary';
import { useLookupData, useLookupSubjectsForFilter, isSuperDeptName, normalizeDeptKey } from '@/hooks/use-lookup-data';
import AdminLayout from '@/components/layouts/AdminLayout';

function formatDateTime(date: string) {
  return new Date(date).toLocaleString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function scoreColor(score: number, total: number) {
  if (!total) return 'gray';
  const pct = (score / total) * 100;
  if (pct >= 75) return 'green';
  if (pct >= 50) return 'orange';
  return 'red';
}

const badgeClass = (color: string) => {
  switch (color) {
    case 'green': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800';
    case 'orange': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border border-orange-200 dark:border-orange-800';
    case 'red': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800';
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700';
  }
};

export default function ResultsScores() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { logout, isAuthenticated, department } = useAdmin();
  const lookup = useLookupData();

  const [responses, setResponses] = useState<Response[]>(() => {
    try {
      const cached = sessionStorage.getItem('results_responses_cache');
      if (cached) return JSON.parse(cached);
    } catch (_) {}
    return [];
  });
  const [isLoading, setIsLoading] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [hasApplied, setHasApplied] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Student Code Modal state (for Coding Responses tab)
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeModalStudent, setCodeModalStudent] = useState<{ name: string; rollNumber: string; subject: string } | null>(null);
  const [codeSubmissions, setCodeSubmissions] = useState<any[]>([]);
  const [activeCodeIdx, setActiveCodeIdx] = useState(0);
  const [codeLoading, setCodeLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const isDeptLocked = Boolean(department && !isSuperDeptName(department));

  // Filters
  const [filterDate, setFilterDate] = useState(() => {
    return localStorage.getItem('results_filterDate') || '';
  });
  const [filterDept, setFilterDept] = useState(() => {
    if (department && !isSuperDeptName(department)) return department;
    return localStorage.getItem('results_filterDept') || '';
  });
  const [filterSection, setFilterSection] = useState(() => {
    return localStorage.getItem('results_filterSection') || '';
  });
  const [filterYear, setFilterYear] = useState(() => {
    return localStorage.getItem('results_filterYear') || '';
  });
  const [filterSemester, setFilterSemester] = useState(() => {
    return localStorage.getItem('results_filterSemester') || '';
  });
  const [filterSubject, setFilterSubject] = useState(() => {
    return localStorage.getItem('results_filterSubject') || '';
  });
  const [search, setSearch] = useState('');

  useEffect(() => {
    localStorage.setItem('results_filterDate', filterDate);
  }, [filterDate]);

  useEffect(() => {
    if (isDeptLocked && department && normalizeDeptKey(filterDept) !== normalizeDeptKey(department)) {
      setFilterDept(department);
    }
  }, [isDeptLocked, department, filterDept]);

  useEffect(() => {
    localStorage.setItem('results_filterDept', isDeptLocked && department ? department : filterDept);
  }, [filterDept, isDeptLocked, department]);

  useEffect(() => {
    localStorage.setItem('results_filterSection', filterSection);
  }, [filterSection]);

  useEffect(() => {
    localStorage.setItem('results_filterYear', filterYear);
  }, [filterYear]);

  useEffect(() => {
    localStorage.setItem('results_filterSemester', filterSemester);
  }, [filterSemester]);

  useEffect(() => {
    localStorage.setItem('results_filterSubject', filterSubject);
  }, [filterSubject]);

  // Distinct values that actually exist in MySQL (responses table).
  // Falls back to lookup data if the API call hasn't returned yet or is empty.
  type Opt = { label: string; value: string };
  const [distinct, setDistinct] = useState<{
    departments: Opt[]; sections: Opt[]; years: Opt[]; semesters: Opt[]; subjects: Opt[];
  }>({ departments: [], sections: [], years: [], semesters: [], subjects: [] });

  const effectiveFilterDept = isDeptLocked && department ? department : filterDept;

  useEffect(() => {
    adminAPI.getFilterOptions({
      source: 'responses',
      department: effectiveFilterDept || undefined,
      year: filterYear || undefined,
      semester: filterSemester || undefined,
    }).then((res: any) => {
      if (res && Array.isArray(res.departments)) setDistinct(res);
    }).catch(() => { /* keep fallback */ });
  }, [effectiveFilterDept, filterYear, filterSemester]);

  const pickOptions = (live: Opt[], fallback: Opt[]) => (live.length ? live : fallback);
  const departments = isDeptLocked ? lookup.departments : pickOptions(distinct.departments, lookup.departments);
  const sections = pickOptions(distinct.sections, lookup.sections);
  const years = pickOptions(distinct.years, lookup.years);
  const semesters = pickOptions(distinct.semesters, lookup.semesters);
  const lookupSubjects = useLookupSubjectsForFilter(effectiveFilterDept, filterYear, filterSemester);
  const subjects = pickOptions(distinct.subjects, lookupSubjects);


  const handleApply = async () => {
    if (responses.length === 0) {
      setIsLoading(true);
    }
    try {
      const [quizResult, codingResult] = await Promise.all([
        adminAPI.getResponses({
          date: filterDate || undefined,
          department: effectiveFilterDept || undefined,
          section: filterSection || undefined,
          year: filterYear || undefined,
          semester: filterSemester || undefined,
          subject: filterSubject || undefined,
        }),
        codingAPI.getAdminSubmissions({
          examId: 'Exams',
          date: filterDate || undefined,
          department: effectiveFilterDept || undefined,
          section: filterSection || undefined,
          year: filterYear || undefined,
          semester: filterSemester || undefined,
          subject: filterSubject || undefined,
          limit: 10000
        }).catch(() => ({ submissions: [] }))
      ]);

      const parsedQuiz = Array.isArray(quizResult) ? quizResult.map(r => ({ ...r, type: 'mcq' })) : [];
      const codingList = codingResult && Array.isArray(codingResult.submissions)
        ? codingResult.submissions
        : [];
      const subIdMap = new Map<string, number[]>();
      codingList.forEach((raw: any) => {
        const rk = String(raw.roll_number || raw.student_id || '').trim().toUpperCase();
        const ek = String(raw.exam_id || 'practice').trim();
        const mapKey = `${rk}_${ek}`;
        const prev = subIdMap.get(mapKey) || [];
        prev.push(raw.id);
        subIdMap.set(mapKey, prev);
      });
      const parsedCoding = summarizeCodingExamSubmissions(codingList).map(summary => {
        const rk = String(summary.rollNumber || summary.representative?.student_id || '').trim().toUpperCase();
        const ek = String(summary.examId || 'practice').trim();
        return {
          id: summary.representative.id,
          exam_id: summary.examId,
          submission_ids: subIdMap.get(`${rk}_${ek}`) || [summary.representative.id],
          roll_number: summary.rollNumber,
          name: summary.name,
          department: summary.department,
          section: summary.section,
          subject: summary.subject,
          score: summary.passedCount,
          total_marks: summary.totalQuestions,
          coding_score: summary.codingPassedCount,
          coding_total: summary.totalCodingQuestions,
          aptitude_score: summary.aptitudeCorrectCount,
          aptitude_total: summary.totalAptitudeQuestions,
          tab_switched: summary.tabSwitched,
          submitted_at: summary.submittedAt,
          type: 'coding',
          attempts: summary.attemptCount,
        };
      });

      const updatedData = [...parsedQuiz, ...parsedCoding];
      setResponses(updatedData);
      setHasApplied(true);
      try {
        sessionStorage.setItem('results_responses_cache', JSON.stringify(updatedData));
      } catch (_) {}
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch responses.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin');
    } else {
      handleApply();
    }
  }, [isAuthenticated, navigate]);

  const handleResetFilters = () => {
    const nextDept = isDeptLocked && department ? department : '';
    setFilterDate(''); setFilterDept(nextDept); setFilterSection(''); setFilterYear('');
    setFilterSemester(''); setFilterSubject(''); setSearch('');
    localStorage.removeItem('results_filterDate');
    if (isDeptLocked && department) localStorage.setItem('results_filterDept', department);
    else localStorage.removeItem('results_filterDept');
    localStorage.removeItem('results_filterSection');
    localStorage.removeItem('results_filterYear');
    localStorage.removeItem('results_filterSemester');
    localStorage.removeItem('results_filterSubject');
    // Automatically re-apply filters cleanly
    setTimeout(handleApply, 0);
  };

  const handleViewCodingSubmission = async (row: any) => {
    const ids: number[] = Array.isArray(row.submission_ids) && row.submission_ids.length > 0
      ? row.submission_ids
      : [row.id];
    setCodeModalStudent({
      name: row.name || 'Student',
      rollNumber: row.roll_number || '',
      subject: row.subject || 'Coding Assessment',
    });
    setCodeSubmissions([]);
    setActiveCodeIdx(0);
    setCopiedCode(false);
    setCodeModalOpen(true);
    setCodeLoading(true);
    try {
      const details = await Promise.all(
        ids.map((subId) =>
          codingAPI.getSubmissionDetail(subId)
            .then((res) => res?.submission)
            .catch(() => null)
        )
      );
      const valid = details.filter(Boolean);
      if (valid.length === 0) {
        toast({ title: 'No Code Found', description: 'Could not load source code for this submission.', variant: 'destructive' });
      }
      setCodeSubmissions(valid);
    } catch {
      toast({ title: 'Error', description: 'Failed to load student code.', variant: 'destructive' });
    } finally {
      setCodeLoading(false);
    }
  };

  const handleDeleteResponse = async (row: any) => {
    if (!window.confirm('Delete this response? This cannot be undone.')) return;
    try {
      let res;
      if (row.type === 'coding') {
        res = await codingAPI.deleteSubmission(row.id);
      } else {
        res = await adminAPI.deleteResponse(row.id);
      }

      if (res.success || res.message?.includes('success') || !res.error) {
        toast({ title: 'Deleted', description: 'Response removed.' });
        handleApply();
      } else {
        toast({ title: 'Error', description: res.message || res.error || 'Failed to delete.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete response.', variant: 'destructive' });
    }
  };

  // Split + search + sort + attempt count
  const enriched = useMemo(() => {
    const activeDeptKey = effectiveFilterDept ? normalizeDeptKey(effectiveFilterDept) : '';
    const deptScopedResponses = activeDeptKey
      ? responses.filter(
          (r) => !r.department || String(r.department).trim().toUpperCase() === 'ALL' || normalizeDeptKey(r.department) === activeDeptKey
        )
      : responses;
    // Count attempts per (roll_number, subject)
    const counts = new Map<string, number>();
    deptScopedResponses.forEach(r => {
      const key = `${r.roll_number}__${r.subject}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return deptScopedResponses.map(r => ({
      ...r,
      attempts: counts.get(`${r.roll_number}__${r.subject}`) || 1,
    }));
  }, [responses, effectiveFilterDept]);

  const quizScores = useMemo(() => enriched.filter(r => (r as any).type !== 'coding'), [enriched]);
  const codingScores = useMemo(() => enriched.filter(r => (r as any).type === 'coding'), [enriched]);

  const activeDataset = useMemo(() => {
    const base = tabIndex === 0 ? quizScores : codingScores;
    const q = search.trim().toLowerCase();
    const filtered = q
      ? base.filter(r =>
          r.roll_number?.toLowerCase().includes(q) ||
          r.name?.toLowerCase().includes(q) ||
          r.subject?.toLowerCase().includes(q))
      : base;
    // Sort ascending by roll_number
    return [...filtered].sort((a, b) =>
      (a.roll_number || '').localeCompare(b.roll_number || '')
    );
  }, [tabIndex, quizScores, codingScores, search]);

  const totalPages = Math.ceil(activeDataset.length / itemsPerPage);
  const paginatedDataset = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return activeDataset.slice(startIndex, startIndex + itemsPerPage);
  }, [activeDataset, currentPage, itemsPerPage]);

  // Reset page when data or filter query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, tabIndex, filterDate, filterDept, filterSection, filterYear, filterSemester, filterSubject]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const getRowKey = (r: Response) => `${(r as any).type || 'mcq'}_${r.id}`;

  const currentKeys = useMemo(() => paginatedDataset.map(getRowKey), [paginatedDataset]);
  const isAllSelected = useMemo(
    () => currentKeys.length > 0 && currentKeys.every(k => selectedIds.includes(k)),
    [currentKeys, selectedIds]
  );

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(prev => Array.from(new Set([...prev, ...currentKeys])));
    } else {
      setSelectedIds(prev => prev.filter(k => !currentKeys.includes(k)));
    }
  };

  const handleToggleSelect = (key: string) => {
    setSelectedIds(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  useEffect(() => {
    setSelectedIds([]);
  }, [tabIndex, search, filterDate, filterDept, filterSection, filterYear, filterSemester, filterSubject, currentPage]);

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected response(s)? This cannot be undone.`)) return;

    setIsLoading(true);
    try {
      const selectedRows = activeDataset.filter(r => selectedIds.includes(getRowKey(r)));
      let deletedCount = 0;
      for (const row of selectedRows) {
        let res;
        if ((row as any).type === 'coding') {
          res = await codingAPI.deleteSubmission(row.id);
        } else {
          res = await adminAPI.deleteResponse(row.id);
        }
        if (res?.success || res?.message?.includes('success') || !res?.error) {
          deletedCount++;
        }
      }
      toast({ title: 'Deleted', description: `${deletedCount} response(s) removed.` });
      setSelectedIds([]);
      handleApply();
    } catch {
      toast({ title: 'Error', description: 'Failed to delete selected responses.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (activeDataset.length === 0) {
      toast({ title: 'No Data', description: 'Nothing to export.', variant: 'destructive' });
      return;
    }
    const data = activeDataset.map((r: any, i) => ({
      'S.No': i + 1,
      'Roll Number': r.roll_number,
      'Student Name': r.name,
      'Department': r.department,
      'Section': r.section || '-',
      'Subject': r.subject,
      'Score': `${r.score} / ${r.total_marks}`,
      ...(tabIndex === 1
        ? {
            'Coding Score': (r.coding_total ?? 0) > 0 ? `${r.coding_score ?? 0} / ${r.coding_total}` : '-',
            'Aptitude Score': (r.aptitude_total ?? 0) > 0 ? `${r.aptitude_score ?? 0} / ${r.aptitude_total}` : '-',
          }
        : {}),
      'Tab Switched': r.tab_switched ? 'Yes' : 'No',
      'Date & Time': formatDateTime(r.submitted_at),
      'Attempts': r.attempts,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, tabIndex === 0 ? 'Quiz' : 'Coding');
    XLSX.writeFile(wb, `Responses_${Date.now()}.xlsx`);
  };

  const [isRescoring, setIsRescoring] = useState(false);

  const handleRescoreAll = async () => {
    setIsRescoring(true);
    try {
      const [quizRes, aptRes] = await Promise.allSettled([
        adminAPI.rescoreResponses(),
        codingAPI.rescoreAptitude(),
      ]);
      const quizOk = quizRes.status === 'fulfilled' && quizRes.value && !quizRes.value.error;
      const aptOk = aptRes.status === 'fulfilled' && aptRes.value?.success;
      if (quizOk || aptOk) {
        const parts: string[] = [];
        if (quizOk && quizRes.value?.message) parts.push(quizRes.value.message);
        if (aptOk) parts.push(`Aptitude rescored: ${aptRes.value.updatedCount || 0} updated (${aptRes.value.totalScanned || 0} scanned).`);
        toast({ title: 'Success', description: parts.join(' ') || 'Responses rescored successfully.' });
        handleApply();
      } else {
        const errMsg =
          (quizRes.status === 'fulfilled' ? quizRes.value?.message : '') ||
          (aptRes.status === 'rejected' ? aptRes.reason?.message : '') ||
          'Failed to rescore responses.';
        toast({ title: 'Error', description: errMsg, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to rescore responses.', variant: 'destructive' });
    } finally {
      setIsRescoring(false);
    }
  };

  return (
    <AdminLayout onLogout={logout}>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Responses
            </h1>
            <p className="text-sm text-[var(--text-secondary)] font-medium mt-1">
              Apply filters to view student exam responses.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {selectedIds.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                disabled={isLoading}
                className="px-4 py-2.5 rounded-xl font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-40 flex items-center gap-2 transition-all shadow-sm"
                title="Delete selected responses"
              >
                <DeleteIcon style={{ fontSize: 18 }} />
                Delete Selected ({selectedIds.length})
              </button>
            )}
            <button
              onClick={handleRescoreAll}
              disabled={isRescoring}
              className="px-4 py-2.5 rounded-xl font-semibold text-[var(--primary)] border border-[var(--primary)] hover:bg-[rgba(99,102,241,0.08)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
              title="Recalculate all response scores using updated question keys"
            >
              <AssessmentIcon style={{ fontSize: 18 }} />
              {isRescoring ? 'Rescoring…' : 'Rescore All'}
            </button>
            <button
              onClick={handleExportExcel}
              disabled={!hasApplied || activeDataset.length === 0}
              className="px-5 py-2.5 rounded-xl font-semibold text-white bg-[var(--primary)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
            >
              <DownloadIcon style={{ fontSize: 18 }} />
              Export Excel
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[var(--shadow-medium)] overflow-hidden">
          <div className="px-6 py-3 border-b border-[var(--border)] flex items-center gap-2 bg-[rgba(99,102,241,0.04)]">
            <FilterListIcon className="text-[var(--primary)]" style={{ fontSize: 18 }} />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">Filters</span>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Date</label>
              <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Department</label>
              <select 
                value={effectiveFilterDept} 
                onChange={e => { setFilterDept(e.target.value); setFilterSubject(''); }}
                disabled={isDeptLocked}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {!isDeptLocked && <option value="">All</option>}
                {departments.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Year</label>
              <select value={filterYear} onChange={e => { setFilterYear(e.target.value); setFilterSubject(''); }}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                <option value="">All</option>
                {years.map(y => <option key={y.value} value={y.value}>{y.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Section</label>
              <select value={filterSection} onChange={e => setFilterSection(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                <option value="">All</option>
                {sections.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Semester</label>
              <select value={filterSemester} onChange={e => { setFilterSemester(e.target.value); setFilterSubject(''); }}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                <option value="">All</option>
                {semesters.map(s => <option key={s.value} value={s.value}>{`Semester ${s.label.replace(/Sem\s*/i, '')}`}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Subject</label>
              <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                <option value="">All</option>
                {subjects.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Search</label>
              <div className="relative">
                <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" style={{ fontSize: 16 }} />
                <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Roll, name…"
                  className="w-full pl-8 pr-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
              </div>
            </div>
          </div>
          <div className="px-6 pb-5 flex items-center justify-end gap-2">
            <button onClick={handleResetFilters}
              className="px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--background)] rounded-lg transition-colors">
              Reset
            </button>
            <button onClick={handleApply} disabled={isLoading}
              className="px-5 py-2 rounded-lg text-sm font-bold text-white bg-[var(--primary)] hover:opacity-90 disabled:opacity-50 transition-all">
              {isLoading ? 'Loading…' : 'Apply Filters'}
            </button>
          </div>
        </div>

        {/* Empty state */}
        {!hasApplied && (
          <div className="bg-[var(--surface)] rounded-2xl border border-dashed border-[var(--border)] p-16 text-center">
            <FilterListIcon className="text-[var(--text-secondary)] mb-3" style={{ fontSize: 40 }} />
            <h3 className="text-base font-bold text-[var(--text-primary)] mb-1">No data yet</h3>
            <p className="text-sm text-[var(--text-secondary)]">Choose filters above and click Apply to see responses.</p>
          </div>
        )}

        {/* Results table */}
        {hasApplied && (
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[var(--shadow-medium)] overflow-hidden">
            {/* Tabs */}
            <div className="border-b border-[var(--border)] flex">
              <button onClick={() => setTabIndex(0)}
                className={`flex-1 px-6 py-3.5 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${tabIndex === 0 ? 'text-[var(--primary)] border-b-2 border-[var(--primary)] bg-[rgba(99,102,241,0.04)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
                <AssessmentIcon style={{ fontSize: 18 }} /> Quiz Responses ({quizScores.length})
              </button>
              <button onClick={() => setTabIndex(1)}
                className={`flex-1 px-6 py-3.5 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${tabIndex === 1 ? 'text-[var(--primary)] border-b-2 border-[var(--primary)] bg-[rgba(99,102,241,0.04)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
                <CodeIcon style={{ fontSize: 18 }} /> Coding Responses ({codingScores.length})
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-16">
                <div className="w-8 h-8 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-[var(--text-secondary)]">Loading responses...</p>
              </div>
            ) : activeDataset.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-[var(--text-secondary)]">No responses match the filters.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[rgba(99,102,241,0.03)] border-b border-[var(--border)]">
                    <tr>
                      {['Roll Number','Student Name','Department','Section','Subject','Score'].map(h => (
                        <th key={h} className="px-5 py-3.5 text-left text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                      {tabIndex === 1 && (
                        <>
                          <th className="px-5 py-3.5 text-left text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Coding Score</th>
                          <th className="px-5 py-3.5 text-left text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">Aptitude Score</th>
                        </>
                      )}
                      {['Tab Switch','Date & Time','Attempts'].map(h => (
                        <th key={h} className="px-5 py-3.5 text-left text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                      <th className="px-5 py-3.5 text-center text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <span>Actions</span>
                          <input
                            type="checkbox"
                            checked={isAllSelected}
                            onChange={handleSelectAll}
                            className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                            title="Select all on this page"
                          />
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {paginatedDataset.map((r) => {
                      const color = scoreColor(r.score, r.total_marks);
                      const key = getRowKey(r);
                      const isSelected = selectedIds.includes(key);
                      return (
                        <tr key={r.id} className={`transition-colors ${isSelected ? 'bg-[rgba(99,102,241,0.08)] dark:bg-[rgba(99,102,241,0.15)]' : 'hover:bg-[rgba(99,102,241,0.04)]'}`}>
                          <td className="px-5 py-3.5 text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap">{r.roll_number}</td>
                          <td className="px-5 py-3.5 text-sm text-[var(--text-primary)]">{r.name}</td>
                          <td className="px-5 py-3.5 text-sm text-[var(--text-secondary)]">{r.department}</td>
                          <td className="px-5 py-3.5 text-sm text-[var(--text-secondary)]">{r.section || '-'}</td>
                          <td className="px-5 py-3.5 text-sm text-[var(--text-secondary)]">{r.subject}</td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass(color)}`}>
                              {Math.floor(r.score)} / {r.total_marks}
                            </span>
                          </td>
                          {tabIndex === 1 && (
                            <>
                              <td className="px-5 py-3.5 whitespace-nowrap">
                                {((r as any).coding_total ?? 0) > 0 ? (
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass(scoreColor((r as any).coding_score ?? 0, (r as any).coding_total))}`}>
                                    {(r as any).coding_score ?? 0} / {(r as any).coding_total}
                                  </span>
                                ) : (
                                  <span className="text-xs text-[var(--text-secondary)]">-</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 whitespace-nowrap">
                                {((r as any).aptitude_total ?? 0) > 0 ? (
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass(scoreColor((r as any).aptitude_score ?? 0, (r as any).aptitude_total))}`}>
                                    {(r as any).aptitude_score ?? 0} / {(r as any).aptitude_total}
                                  </span>
                                ) : (
                                  <span className="text-xs text-[var(--text-secondary)]">-</span>
                                )}
                              </td>
                            </>
                          )}
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            {r.tab_switched ? (
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass('red')}`}>
                                <CancelIcon style={{ fontSize: 14 }} /> Yes
                              </span>
                            ) : (
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${badgeClass('green')}`}>
                                <CheckCircleIcon style={{ fontSize: 14 }} /> No
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-sm text-[var(--text-secondary)] whitespace-nowrap">{formatDateTime(r.submitted_at)}</td>
                          <td className="px-5 py-3.5 text-sm font-semibold text-[var(--text-primary)] text-center">{r.attempts}</td>
                          <td className="px-5 py-3.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelect(key)}
                                className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-[var(--primary)] focus:ring-[var(--primary)] cursor-pointer"
                              />
                              {(r as any).type === 'coding' && (
                                <button
                                  onClick={() => handleViewCodingSubmission(r)}
                                  className="px-2.5 py-1 hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-lg transition-colors flex items-center gap-1 text-blue-600 dark:text-blue-400 text-xs font-bold"
                                  title="View Student Code"
                                >
                                  <VisibilityIcon style={{ fontSize: 16 }} />
                                  <span>View Code</span>
                                </button>
                              )}
                              <button onClick={() => handleDeleteResponse(r)}
                                className="p-2 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg transition-colors" title="Delete">
                                <DeleteIcon className="text-red-600 dark:text-red-400" style={{ fontSize: 18 }} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Pagination controls */}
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
                    Showing {activeDataset.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, activeDataset.length)} of {activeDataset.length} entries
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
            </>
          )}
          </div>
        )}
      </div>

      {/* Student Code Viewer Modal */}
      {codeModalOpen && codeModalStudent && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[var(--shadow-large)] max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-[var(--border)] flex items-center justify-between flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">Student Submitted Code</h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  {codeModalStudent.name} ({codeModalStudent.rollNumber}) • {codeModalStudent.subject}
                </p>
              </div>
              <button
                onClick={() => setCodeModalOpen(false)}
                className="p-2 hover:bg-[var(--border)] rounded-lg transition-colors text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
              {codeSubmissions.length > 0 && (
                <div className="w-full md:w-64 border-r border-[var(--border)] bg-[rgba(99,102,241,0.02)] overflow-y-auto max-h-[22vh] md:max-h-full flex-shrink-0">
                  <div className="p-3.5 border-b border-[var(--border)] bg-[var(--surface)]">
                    <p className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                      Attempted Questions ({codeSubmissions.length})
                    </p>
                  </div>
                  <div className="flex flex-col">
                    {codeSubmissions.map((s, i) => (
                      <button
                        key={s.id}
                        onClick={() => { setActiveCodeIdx(i); setCopiedCode(false); }}
                        className={`p-3.5 text-left border-b border-[var(--border)] transition-colors hover:bg-[rgba(99,102,241,0.05)] ${activeCodeIdx === i ? 'bg-white dark:bg-gray-800 border-l-4 border-l-[var(--primary)] shadow-sm' : ''}`}
                      >
                        <p className={`text-sm font-bold truncate ${activeCodeIdx === i ? 'text-[var(--primary)]' : 'text-[var(--text-primary)]'}`}>
                          {s.question_title || `Question #${s.question_id}`}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{s.question_subject || 'Coding'}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 uppercase">
                            {s.language || '-'}
                          </span>
                          <span className="text-[10px] font-bold text-[var(--text-secondary)]">{s.score ?? 0}%</span>
                          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                            TC: {s.passed_test_cases || 0}/{s.total_test_cases || 0}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5">
                {codeLoading ? (
                  <div className="h-64 flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
                    <div className="w-7 h-7 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm font-medium">Loading student code...</span>
                  </div>
                ) : codeSubmissions.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-sm text-[var(--text-secondary)]">
                    No source code found for this submission.
                  </div>
                ) : (() => {
                  const cur = codeSubmissions[activeCodeIdx] || codeSubmissions[0];
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-[var(--text-primary)]">
                            {cur.question_title || `Question #${cur.question_id}`}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Status: <span className="font-semibold">{cur.status}</span> • Score: <span className="font-semibold">{cur.score}%</span> • Test Cases: <span className="font-semibold">{cur.passed_test_cases || 0}/{cur.total_test_cases || 0}</span>
                            {(cur.visible_cases_count > 0 || cur.hidden_cases_count > 0) && (
                              <span> ({cur.visible_cases_count || 0} visible + {cur.hidden_cases_count || 0} hidden)</span>
                            )}
                          </p>
                        </div>
                        <button
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(cur.code || '');
                              setCopiedCode(true);
                              setTimeout(() => setCopiedCode(false), 1800);
                            } catch {}
                          }}
                          disabled={!cur.code}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--border)] disabled:opacity-40 flex items-center gap-1.5"
                        >
                          {copiedCode ? <CheckIcon style={{ fontSize: 14 }} /> : <CopyIcon style={{ fontSize: 14 }} />}
                          <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                        </button>
                      </div>

                      <div className="h-[46vh] border border-[var(--border)] rounded-xl overflow-hidden bg-[#1e1e1e]">
                        <Editor
                          height="100%"
                          language={toMonacoLanguage(cur.language)}
                          value={cur.code || '// No source code recorded for this submission.'}
                          theme="vs-dark"
                          options={{
                            readOnly: true,
                            minimap: { enabled: false },
                            fontSize: 13,
                            lineNumbers: 'on',
                            scrollBeyondLastLine: false,
                          }}
                        />
                      </div>

                      {cur.stdout && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Output</p>
                          <pre className="bg-[#0d0d0f] border border-[rgba(42,255,255,0.15)] rounded-xl p-3 text-xs font-mono text-[#22d3ee] overflow-x-auto whitespace-pre-wrap max-h-40 overflow-y-auto">
                            {cur.stdout}
                          </pre>
                        </div>
                      )}
                      {cur.stderr && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-red-400 mb-1">Error / Stderr</p>
                          <pre className="bg-[#0d0d0f] border border-[rgba(248,113,113,0.2)] rounded-xl p-3 text-xs font-mono text-red-400 overflow-x-auto whitespace-pre-wrap max-h-40 overflow-y-auto">
                            {cur.stderr}
                          </pre>
                        </div>
                      )}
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
