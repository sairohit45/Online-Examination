import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download as DownloadIcon, Delete as DeleteIcon, Search as SearchIcon,
  FilterList as FilterListIcon, Code as CodeIcon, Assessment as AssessmentIcon,
  CheckCircle as CheckCircleIcon, Cancel as CancelIcon,
} from '@mui/icons-material';
import * as XLSX from 'xlsx';

import { useToast } from '@/hooks/use-toast';
import { useAdmin } from '@/context/AdminContext';
import { adminAPI, Response } from '@/lib/api';
import { useLookupData, useLookupSubjectsForFilter } from '@/hooks/use-lookup-data';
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
  const { logout, isAuthenticated } = useAdmin();
  const { departments, semesters, years, sections } = useLookupData();

  const [responses, setResponses] = useState<Response[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [hasApplied, setHasApplied] = useState(true);

  // Filters
  const [filterDate, setFilterDate] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [search, setSearch] = useState('');

  const subjects = useLookupSubjectsForFilter(filterDept, filterYear, filterSemester);

  const handleApply = async () => {
    setIsLoading(true);
    try {
      const result = await adminAPI.getResponses({
        date: filterDate || undefined,
        department: filterDept || undefined,
        section: filterSection || undefined,
        year: filterYear || undefined,
        semester: filterSemester || undefined,
        subject: filterSubject || undefined,
      });
      setResponses(Array.isArray(result) ? result : []);
      setHasApplied(true);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch responses.', variant: 'destructive' });
      setResponses([]);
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
    setFilterDate(''); setFilterDept(''); setFilterSection(''); setFilterYear('');
    setFilterSemester(''); setFilterSubject(''); setSearch('');
    // Automatically re-apply empty filters to show all
    setTimeout(handleApply, 0);
  };

  const handleDeleteResponse = async (id: number) => {
    if (!window.confirm('Delete this response? This cannot be undone.')) return;
    try {
      const res = await adminAPI.deleteResponse(id);
      if (res.message?.includes('success') || !res.error) {
        toast({ title: 'Deleted', description: 'Response removed.' });
        handleApply();
      } else {
        toast({ title: 'Error', description: res.message || 'Failed to delete.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete response.', variant: 'destructive' });
    }
  };

  // Split + search + sort + attempt count
  const enriched = useMemo(() => {
    // Count attempts per (roll_number, subject)
    const counts = new Map<string, number>();
    responses.forEach(r => {
      const key = `${r.roll_number}__${r.subject}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return responses.map(r => ({
      ...r,
      attempts: counts.get(`${r.roll_number}__${r.subject}`) || 1,
    }));
  }, [responses]);

  const quizScores = useMemo(() => enriched.filter(r => !r.subject.toLowerCase().includes('coding')), [enriched]);
  const codingScores = useMemo(() => enriched.filter(r => r.subject.toLowerCase().includes('coding')), [enriched]);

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

  const handleExportExcel = () => {
    if (activeDataset.length === 0) {
      toast({ title: 'No Data', description: 'Nothing to export.', variant: 'destructive' });
      return;
    }
    const data = activeDataset.map((r, i) => ({
      'S.No': i + 1,
      'Roll Number': r.roll_number,
      'Student Name': r.name,
      'Department': r.department,
      'Section': r.section || '-',
      'Subject': r.subject,
      'Score': `${r.score} / ${r.total_marks}`,
      'Tab Switched': r.tab_switched ? 'Yes' : 'No',
      'Date & Time': formatDateTime(r.submitted_at),
      'Attempts': r.attempts,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, tabIndex === 0 ? 'Quiz' : 'Coding');
    XLSX.writeFile(wb, `Responses_${Date.now()}.xlsx`);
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
          <button
            onClick={handleExportExcel}
            disabled={!hasApplied || activeDataset.length === 0}
            className="px-5 py-2.5 rounded-xl font-semibold text-white bg-[var(--primary)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
          >
            <DownloadIcon style={{ fontSize: 18 }} />
            Export Excel
          </button>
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
              <select value={filterDept} onChange={e => { setFilterDept(e.target.value); setFilterSubject(''); }}
                className="w-full px-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                <option value="">All</option>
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
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[rgba(99,102,241,0.03)] border-b border-[var(--border)]">
                    <tr>
                      {['Roll Number','Student Name','Department','Section','Subject','Score','Tab Switch','Date & Time','Attempts','Actions'].map(h => (
                        <th key={h} className="px-5 py-3.5 text-left text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {activeDataset.map((r) => {
                      const color = scoreColor(r.score, r.total_marks);
                      return (
                        <tr key={r.id} className="hover:bg-[rgba(99,102,241,0.04)] transition-colors">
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
                          <td className="px-5 py-3.5">
                            <button onClick={() => handleDeleteResponse(r.id)}
                              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg transition-colors" title="Delete">
                              <DeleteIcon className="text-red-600 dark:text-red-400" style={{ fontSize: 18 }} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
