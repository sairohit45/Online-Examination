import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Add as AddIcon, Search as SearchIcon, MoreVert as MoreVertIcon,
  Edit as EditIcon, Delete as DeleteIcon, FilterList as FilterIcon
} from '@mui/icons-material';
import { useAdmin } from '@/context/AdminContext';
import { adminAPI, ExamConfig } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useLookupData } from '@/hooks/use-lookup-data';
import AdminLayout from '@/components/layouts/AdminLayout';

export default function ManageExams() {
  const navigate = useNavigate();
  const { logout, isAuthenticated } = useAdmin();
  const { toast } = useToast();
  const { departments, years, semesters } = useLookupData();

  const [exams, setExams] = useState<ExamConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    date: '',
    department: '',
    semester: ''
  });

  useEffect(() => {
    if (!isAuthenticated) navigate('/admin');
    else fetchExams();
  }, [isAuthenticated, navigate]);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const data = await adminAPI.getExamConfigs();
      setExams(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (exam: ExamConfig, newValue: boolean) => {
    try {
      await adminAPI.toggleExamStatus(
        exam.department, exam.section, exam.year, exam.semester, exam.subject, newValue, exam.exam_date
      );
      toast({ title: 'Status Updated', description: `${exam.subject} is now ${newValue ? 'Published' : 'Draft'}` });
      fetchExams();
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  const filteredExams = exams.filter(exam => {
    const matchesSearch = exam.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         exam.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = !filters.date || exam.exam_date?.includes(filters.date);
    const matchesDept = !filters.department || exam.department === filters.department;
    const matchesSem = !filters.semester || exam.semester === filters.semester;
    return matchesSearch && matchesDate && matchesDept && matchesSem;
  });

  return (
    <AdminLayout onLogout={logout}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Quiz Exams
            </h1>
            <p className="text-[var(--text-secondary)] font-medium mt-1">
              Configure and manage assessment schedules
            </p>
          </div>
          <button className="btn-gradient px-6 py-3 rounded-xl font-semibold text-white flex items-center gap-2">
            <AddIcon style={{ fontSize: 20 }} />
            Create Exam
          </button>
        </div>

        {/* Filters */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-[var(--shadow-medium)]">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <SearchIcon className="text-[var(--text-secondary)] text-lg" />
              </div>
              <input
                type="text"
                placeholder="Search exams..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all duration-200"
              />
            </div>

            {/* Date Filter */}
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value }))}
              className="px-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all duration-200"
            />

            {/* Department Filter */}
            <select
              value={filters.department}
              onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
              className="px-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all duration-200"
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept.value} value={dept.value}>{dept.label}</option>
              ))}
            </select>

            {/* Semester Filter */}
            <select
              value={filters.semester}
              onChange={(e) => setFilters(prev => ({ ...prev, semester: e.target.value }))}
              className="px-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all duration-200"
            >
              <option value="">All Semesters</option>
              {semesters.map(sem => (
                <option key={sem.value} value={sem.value}>{sem.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-[var(--shadow-medium)] overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--primary)]"></div>
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-[rgba(99,102,241,0.1)] rounded-2xl flex items-center justify-center mx-auto mb-4">
                <FilterIcon className="text-[var(--primary)] text-2xl" />
              </div>
              <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">No exams found</h3>
              <p className="text-[var(--text-secondary)]">Try adjusting your filters or create a new exam.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[rgba(0,0,0,0.02)] dark:bg-[rgba(255,255,255,0.02)]">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Exam Title</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Year</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Semester</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Questions</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Duration</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Created On</th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredExams.map((exam) => (
                    <tr key={exam.id} className="table-row hover:bg-[rgba(99,102,241,0.02)]">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-[var(--text-primary)]">{exam.subject}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[var(--text-secondary)]">{exam.department}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[var(--text-secondary)]">{exam.year}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[var(--text-secondary)]">{exam.semester}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[var(--text-secondary)]">-</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[var(--text-secondary)]">{exam.time_limit} mins</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-bold rounded-full ${
                          exam.is_active
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                        }`}>
                          {exam.is_active ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[var(--text-secondary)]">
                          {exam.exam_date ? new Date(exam.exam_date).toLocaleDateString() : 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 hover:bg-[var(--border)] rounded-lg transition-colors duration-200">
                          <MoreVertIcon className="text-[var(--text-secondary)] text-lg" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
