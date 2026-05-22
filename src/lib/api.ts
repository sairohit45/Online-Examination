// ==================== TYPES ====================
export interface Question {
  id: number;
  department: string;
  section: string;
  year: string;
  semester: string;
  subject: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D';
  image_url?: string; // Optional image/diagram for the question
  exam_date?: string; // YYYY-MM-DD format
}

export interface ExamConfig {
  id: number;
  department: string;
  section: string;
  year: string;
  semester: string;
  subject: string;
  time_limit: number; // in minutes
  is_active: boolean;
  shuffle_questions: boolean;
  exam_date?: string; // YYYY-MM-DD format
}

export interface Response {
  id: number;
  roll_number: string;
  name: string;
  department: string;
  section: string;
  year: string;
  semester: string;
  subject: string;
  score: number;
  total_marks: number;
  tab_switched: boolean;
  submitted_at: string;
  is_duplicate?: boolean;
}

// ==================== API CONFIG ====================
const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const isLocalNetwork =
  window.location.hostname.startsWith('172.') ||
  window.location.hostname.startsWith('192.168.');

export const BASE_SERVER_URL = isLocalhost
  ? 'http://localhost:5000'
  : isLocalNetwork
  ? `http://${window.location.hostname}:5000`
  : ((import.meta as any).env?.VITE_RENDER_API || (import.meta as any).env?.VITE_SPRING_API || "http://172.30.4.5:5000");

const API_BASE_URL = `${BASE_SERVER_URL}/api`;

// ==================== GENERIC FETCH ====================
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('adminToken');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // ⛔ DO NOT THROW → return backend message safely
  if (!response.ok) {
    const payload = await response.json().catch(() => ({
      message: 'Request failed',
    }));

    if (response.status === 401) {
      // Token expired/invalid → force logout everywhere
      localStorage.removeItem('adminToken');
      window.dispatchEvent(new CustomEvent('admin:logout', { detail: payload }));
    }

    return payload;
  }

  return response.json();
}

// ==================== STUDENT APIs ====================
export const studentAPI = {
  checkDuplicateAttempt: async (
    rollNumber: string,
    department: string,
    section: string,
    year: string,
    semester: string,
    subject: string
  ) => {
    const params = new URLSearchParams({
      rollNumber,
      department,
      section,
      year,
      semester,
      subject,
    });

    const response = await fetch(
      `${API_BASE_URL}/check-attempt?${params.toString()}`,
      { cache: 'no-store' }
    );

    return response.json();
  },

  getQuestions: (department: string, section: string, year: string, semester: string, subject: string, examDate?: string) => {
    const normalizeDepartment = (d: string) =>
      (d || '').replace(/\s+/g, '').replace('(', '').replace(')', '');

    const normalizeSection = (s: string) => (s || '').replace('Section ', '');

    const params = new URLSearchParams({
      department: normalizeDepartment(department),
      section: normalizeSection(section),
      year: year || '',
      semester: semester || '',
      subject: subject || '',
    });
    
    if (examDate) {
      params.append('examDate', examDate);
    }

    return fetchAPI(`/questions?${params.toString()}`);
  },

  getCodingQuestions: async (
    type: string = 'practice',
    ctx?: { department?: string; section?: string; year?: string; semester?: string; subject?: string; examDate?: string }
  ) => {
    try {
      const params = new URLSearchParams({ type });
      if (ctx?.department) params.append('department', ctx.department);
      if (ctx?.section)    params.append('section',    ctx.section);
      if (ctx?.year)       params.append('year',       ctx.year);
      if (ctx?.semester)   params.append('semester',   ctx.semester);
      if (ctx?.subject)    params.append('subject',    ctx.subject);
      if (ctx?.examDate)   params.append('examDate',   ctx.examDate);
      const data = await fetchAPI(`/coding-questions?${params.toString()}`);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error(e);
      return [];
    }
  },

  runCode: async (payload: { code: string, language: string, stdin?: string }, signal?: AbortSignal) => {
    const BASE_URL = (import.meta as any).env?.VITE_SPRING_API || "http://172.30.4.5:5000";
    const url = `${BASE_URL}/api/execute`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          source_code: payload.code,
          language: payload.language,   // send raw string — backend maps to Piston runtime
          stdin: payload.stdin || ''
        }),
        signal
      });

      const rawText = await response.text();

      if (!response.ok) {
        console.error('Backend returned non-OK status', response.status, rawText);
        try {
          const jsonErr = JSON.parse(rawText);
          return { error: true, status: response.status, ...jsonErr };
        } catch {
          return { error: true, message: `Execution failed with status ${response.status}` };
        }
      }

      try {
        return JSON.parse(rawText);
      } catch (parseError) {
        console.error('Invalid JSON response from /api/execute', rawText);
        throw new Error('Invalid JSON response from backend');
      }
    } catch (e: any) {
      console.error('Piston Integration Error:', e);
      return {
        error: true,
        message: e?.message || 'Execution Failed - Cannot reach Backend',
      };
    }
  },

  getExamConfig: (department: string, section: string, year: string, semester: string, subject: string, examDate?: string) => {
    const normalizeDepartment = (d: string) =>
      (d || '').replace(/\s+/g, '').replace('(', '').replace(')', '');

    const normalizeSection = (s: string) => (s || '').replace('Section ', '');

    const params = new URLSearchParams({
      department: normalizeDepartment(department),
      section: normalizeSection(section),
      year: year || '',
      semester: semester || '',
      subject: subject || '',
    });
    
    if (examDate) {
      params.append('examDate', examDate);
    }

    return fetchAPI(`/exam-config?${params.toString()}`);
  },

  submitExam: (data: {
    rollNumber: string;
    name: string;
    department: string;
    section: string;
    year: string;
    semester: string;
    subject: string;
    examDate?: string;
    answers: Record<number, string>;
    tabSwitched: boolean;
  }) =>
    fetchAPI('/submit-exam', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ==================== CODING PLATFORM APIs ====================
// All routes live at /api/coding/*
const CODING_BASE = (() => {
  const isLocalhost    = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const isLocalNetwork = window.location.hostname.startsWith('172.') || window.location.hostname.startsWith('192.168.');
  if (isLocalhost)    return 'http://localhost:5000/api/coding';
  if (isLocalNetwork) return `http://${window.location.hostname}:5000/api/coding`;
  return `${(import.meta as any).env?.VITE_RENDER_API ?? ''}/api/coding`;
})();

async function codingFetch(path: string, opts: RequestInit = {}) {
  const token = localStorage.getItem('studentToken') || localStorage.getItem('adminToken') || '';
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers,
  };
  const r = await fetch(`${CODING_BASE}${path}`, { ...opts, headers });
  return r.json();
}

export const codingAPI = {
  /** Run code against test cases (or custom input) */
  runCode: (payload: {
    code: string;
    language: string;
    questionId?: number | string;
    isSubmit?: boolean;
    studentId?: number | string;
    examId?: number | string;
    customInput?: string;
  }, signal?: AbortSignal) =>
    codingFetch('/run-code', { method: 'POST', body: JSON.stringify(payload), signal }),

  /** Save submission result after evaluation */
  saveSubmission: (data: {
    studentId: string;
    questionId: string;
    examId?: string | null;
    code: string;
    language: string;
    status: string;
    passedTestCases: number;
    totalTestCases: number;
    score: number;
    executionTime: number;
    memory: number;
    tabSwitched?: boolean;
  }) => codingFetch('/submissions', { method: 'POST', body: JSON.stringify(data) }),

  /** Get submission history */
  getSubmissions: (studentId: number | string, questionId?: number | string, examId?: number | string) => {
    const q = new URLSearchParams({ studentId: String(studentId) });
    if (questionId) q.set('questionId', String(questionId));
    if (examId) q.set('examId', String(examId));
    return codingFetch(`/submissions?${q}`);
  },

  /** Leaderboard */
  getLeaderboard: (examId?: number | string, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    if (examId && examId !== 'ALL') q.set('examId', String(examId));
    return codingFetch(`/leaderboard?${q}`);
  },

  /** Admin: All submissions history */
  getAdminSubmissions: (params: { 
    examId?: string; 
    studentId?: string; 
    questionId?: string; 
    status?: string; 
    date?: string;
    department?: string;
    year?: string;
    semester?: string;
    subject?: string;
    limit?: number; 
  }) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== 'ALL') {
            q.set(k, String(v));
        }
    });
    return codingFetch(`/admin/submissions?${q}`);
  },

  /** Admin: Get single submission detail (including code) */
  getSubmissionDetail: (id: number | string) => codingFetch(`/admin/submission/${id}`),

  /** Admin: Update submission score manually */
  updateSubmissionScore: (id: number | string, score: number) => 
    codingFetch(`/admin/submission/${id}/score`, { method: 'PUT', body: JSON.stringify({ score }) }),

  /** Admin: Delete submission */
  deleteSubmission: (id: number | string) =>
    codingFetch(`/admin/submission/${id}`, { method: 'DELETE' }),

  /** Admin stats */
  getStats: () => codingFetch('/stats'),

  /** Problem list */
  getProblems: (params: { department?: string; year?: string; semester?: string; usageType?: string }) => {
    const q = new URLSearchParams(params as Record<string, string>);
    return codingFetch(`/problems?${q}`);
  },

  /** Global Practice Questions */
  savePracticeQuestion: (data: any) =>
    codingFetch('/practice/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getPracticeQuestions: (difficulty?: string, topic?: string) => {
    const params = new URLSearchParams();
    if (difficulty) params.append('difficulty', difficulty);
    if (topic) params.append('topic', topic);
    return codingFetch(`/practice/questions?${params.toString()}`);
  },

  getPracticeTopics: (difficulty: string) => 
    codingFetch(`/practice/topics?difficulty=${difficulty}`),

  updatePracticeQuestion: (id: number | string, data: any) =>
    codingFetch(`/practice/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deletePracticeQuestion: (id: number | string) =>
    codingFetch(`/practice/questions/${id}`, {
      method: 'DELETE',
    }),

  /** Anti-Cheat: Log violation */
  logCheat: (data: { studentId: string; examId: string; eventType: string; description?: string }) =>
    codingFetch('/cheat-log', { method: 'POST', body: JSON.stringify(data) }),

  /** Analytics: Student */
  getStudentAnalytics: (studentId: string | number) =>
    codingFetch(`/analytics/student?studentId=${studentId}`),

  /** Analytics: Admin Exam */
  getExamAnalytics: (examId: string | number) =>
    codingFetch(`/analytics/exam/${examId}`),
};



// ==================== ML EXECUTION APIs ====================
// All routes live at /api/ml-exec/*
const ML_EXEC_BASE = (() => {
  const isLocalhost    = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const isLocalNetwork = window.location.hostname.startsWith('172.') || window.location.hostname.startsWith('192.168.');
  if (isLocalhost)    return 'http://localhost:5000/api/ml-exec';
  if (isLocalNetwork) return `http://${window.location.hostname}:5000/api/ml-exec`;
  const renderApi = (import.meta as any).env?.VITE_RENDER_API;
  return `${renderApi || 'http://172.30.4.5:5000'}/api/ml-exec`;
})();

async function mlExecFetch(path: string, opts: RequestInit = {}) {
  const token = localStorage.getItem('studentToken') || localStorage.getItem('adminToken') || '';
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers,
  };
  const r = await fetch(`${ML_EXEC_BASE}${path}`, { ...opts, headers });
  return r.json();
}

export const mlExecAPI = {
  /**
   * Run ML/CVPR/RL code.
   * Returns: { stdout, stderr, graphs, images, metrics, executionTimeMs, executionId }
   */
  runCode: (payload: {
    code: string;
    language: string;
    domain?: string;
    stdin?: string;
    studentId?: number | string;
    questionId?: number | string;
    examId?: number | string;
    isSubmit?: boolean;
    datasetType?: 'csv' | 'image' | 'rl';
  }, signal?: AbortSignal) =>
    mlExecFetch('/run', { method: 'POST', body: JSON.stringify(payload), signal }),

  /** Execution history for a student */
  getHistory: (studentId: number | string, params?: { limit?: number; examId?: string; questionId?: string }) => {
    const q = new URLSearchParams();
    if (params?.limit)      q.set('limit',      String(params.limit));
    if (params?.examId)     q.set('examId',     params.examId);
    if (params?.questionId) q.set('questionId', params.questionId);
    return mlExecFetch(`/history/${studentId}?${q}`);
  },

  /** Single execution detail (with graphs, images, metrics, logs) */
  getExecutionDetail: (studentId: number | string, execId: number | string) =>
    mlExecFetch(`/history/${studentId}/${execId}`),

  /** Graph outputs for an execution */
  getGraphs: (execId: number | string) =>
    mlExecFetch(`/graphs/${execId}`),

  /** Student metrics */
  getMetrics: (studentId: number | string, params?: { examId?: string; domain?: string }) => {
    const q = new URLSearchParams();
    if (params?.examId) q.set('examId', params.examId);
    if (params?.domain) q.set('domain', params.domain);
    return mlExecFetch(`/metrics/${studentId}?${q}`);
  },

  /** Check plagiarism for an exam+question */
  checkPlagiarism: (examId: string, questionId?: string, threshold?: number) =>
    mlExecFetch('/plagiarism/check', { method: 'POST', body: JSON.stringify({ examId, questionId, threshold }) }),

  /** Admin analytics */
  getAdminAnalytics: (params?: { examId?: string; domain?: string; date?: string }) => {
    const q = new URLSearchParams();
    if (params?.examId) q.set('examId', params.examId);
    if (params?.domain) q.set('domain', params.domain);
    if (params?.date)   q.set('date',   params.date);
    return mlExecFetch(`/admin/analytics?${q}`);
  },

  /** Datasets for a question */
  getDatasets: (questionId: number | string) =>
    mlExecFetch(`/datasets/${questionId}`),

  /** Check if a question is already submitted/locked */
  getSubmissionStatus: (studentId: number | string, questionId: number | string, examId?: string) => {
    const q = new URLSearchParams();
    if (examId) q.set('examId', examId);
    return mlExecFetch(`/submission/status/${studentId}/${questionId}?${q}`);
  },

  /** Queue stats */
  getQueueStats: () => mlExecFetch('/queue/stats'),

  /** Admin: Fetch latest ML execution result (stdout, graphs, images, metrics) for any student+question */
  getAdminExecution: (studentId: number | string, questionId: number | string, examId?: string | null) => {
    const q = new URLSearchParams({ studentId: String(studentId), questionId: String(questionId) });
    if (examId) q.set('examId', String(examId));
    return mlExecFetch(`/admin/execution?${q}`);
  },
};

// ─── Health API ───────────────────────────────────────────────────────────────
const HEALTH_BASE = ML_EXEC_BASE.replace('/api/ml-exec', '/api/health');

export const healthAPI = {
  ping:     () => fetch(`${HEALTH_BASE}/`).then(r => r.json()),
  runtime:  () => fetch(`${HEALTH_BASE}/runtime`).then(r => r.json()),
  docker:   () => fetch(`${HEALTH_BASE}/docker`).then(r => r.json()),
  database: () => fetch(`${HEALTH_BASE}/database`).then(r => r.json()),
  queue:    () => fetch(`${HEALTH_BASE}/queue`).then(r => r.json()),
  all:      () => fetch(`${HEALTH_BASE}/all`).then(r => r.json()),
};



// ==================== ADMIN APIs ====================
export const adminAPI = {
  login: (username: string, password: string) =>
    fetchAPI('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getQuestions: (department?: string, section?: string, year?: string, semester?: string, subject?: string, examDate?: string) => {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (section) params.append('section', section);
    if (year) params.append('year', year);
    if (semester) params.append('semester', semester);
    if (subject) params.append('subject', subject);
    if (examDate) params.append('examDate', examDate);

    return fetchAPI(`/admin/questions?${params.toString()}`);
  },

  addQuestion: (data: {
    department: string;
    section: string;
    year: string;
    semester: string;
    subject: string;
    question: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: string;
    imageUrl?: string;
    examDate?: string;
  }) =>
    fetchAPI('/admin/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteQuestion: (id: number) =>
    fetchAPI(`/admin/questions/${id}`, { method: 'DELETE' }),

  updateQuestion: (id: number, data: {
    department: string;
    section: string;
    year: string;
    semester: string;
    subject: string;
    question: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: string;
    imageUrl?: string;
    examDate?: string;
  }) =>
    fetchAPI(`/admin/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Exam Config APIs
  getExamConfigs: (department?: string, section?: string, year?: string, semester?: string, subject?: string, examDate?: string) => {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (section) params.append('section', section);
    if (year) params.append('year', year);
    if (semester) params.append('semester', semester);
    if (subject) params.append('subject', subject);
    if (examDate) params.append('examDate', examDate);

    return fetchAPI(`/admin/exam-configs?${params.toString()}`);
  },

  getStudentsByContext: (department: string, year: string, semester: string, section: string) => {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (section) params.append('section', section);
    if (year) params.append('year', year);
    if (semester) params.append('semester', semester);

    // Call the studentAuth/all endpoint which returns students
    return fetchAPI(`/student-auth/all?${params.toString()}`);
  },

  upsertExamConfig: (data: {
    department: string;
    section: string;
    year: string;
    semester: string;
    subject: string;
    timeLimit: number;
    isActive: boolean;
    examDate?: string;
  }) =>
    fetchAPI('/admin/exam-config', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  saveAdvancedExamConfig: (data: {
    department: string;
    section: string;
    year: string;
    semester: string;
    subject: string;
    duration?: number;
    questionCount?: number;
    shuffle?: boolean;
    showPreviousScore?: boolean;
    enableCopyPaste?: boolean;
    autoSubmitTabSwitch?: boolean;
    is_active: boolean;
    examDate?: string;
  }) =>
    fetchAPI('/admin/exam-config/advanced', {
      method: 'POST',
      body: JSON.stringify(data),
    }),


  toggleExamStatus: (department: string, section: string, year: string, semester: string, subject: string, isActive: boolean, examDate?: string) =>
    fetchAPI('/admin/exam-config/toggle', {
      method: 'POST',
      body: JSON.stringify({ department, section, year, semester, subject, isActive, examDate }),
    }),

  toggleShuffleQuestions: (department: string, section: string, year: string, semester: string, subject: string, shuffleQuestions: boolean, examDate?: string) =>
    fetchAPI('/admin/exam-config/toggle-shuffle', {
      method: 'POST',
      body: JSON.stringify({ department, section, year, semester, subject, shuffleQuestions, examDate }),
    }),

  getResponses: (filters?: {
    date?: string;
    department?: string;
    section?: string;
    year?: string;
    semester?: string;
    subject?: string;
  }) => {
    const params = new URLSearchParams();

    if (filters?.date) params.append('date', filters.date);
    if (filters?.department) params.append('department', filters.department);
    if (filters?.section) params.append('section', filters.section);
    if (filters?.year) params.append('year', filters.year);
    if (filters?.semester) params.append('semester', filters.semester);
    if (filters?.subject) params.append('subject', filters.subject);

    const query = params.toString();
    return fetchAPI(`/admin/responses${query ? `?${query}` : ''}`);
  },

  deleteResponse: (id: number) =>
    fetchAPI(`/admin/responses/${id}`, { method: 'DELETE' }),

  getResponseDetails: (id: number) =>
    fetchAPI(`/admin/response-details/${id}`),

  deleteResponsesByDate: (date: string) =>
    fetchAPI(`/admin/responses/by-date/${date}`, { method: 'DELETE' }),

  togglePreviousScores: (department: string, section: string, year: string, semester: string, subject: string, showPreviousScores: boolean, examDate?: string) =>
    fetchAPI('/admin/exam-config/toggle-previous-scores', {
      method: 'POST',
      body: JSON.stringify({ department, section, year, semester, subject, showPreviousScores, examDate }),
    }),

  seedQuestions: () =>
    fetchAPI('/admin/seed-questions', { method: 'POST' }),
};
