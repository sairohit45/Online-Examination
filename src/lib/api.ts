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
  image_url?: string;
  exam_date?: string;
}

export interface ExamConfig {
  id: number;
  department: string;
  section: string;
  year: string;
  semester: string;
  subject: string;
  time_limit: number;
  is_active: boolean;
  shuffle_questions: boolean;
  exam_date?: string;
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

const ENV_API = import.meta.env.VITE_RENDER_API?.trim();

export const BASE_SERVER_URL =
  ENV_API && ENV_API.length > 0
    ? ENV_API
    : (
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1'
      )
        ? 'http://localhost:5000'
        : 'https://online-examination-2az9.onrender.com';

console.log('ENV API:', import.meta.env.VITE_RENDER_API);
console.log('BASE SERVER URL:', BASE_SERVER_URL);

const API_BASE_URL = `${BASE_SERVER_URL}/api`;

// ==================== GENERIC FETCH ====================

async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('adminToken');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({
        message: 'Request failed',
      }));

      if (response.status === 401) {
        localStorage.removeItem('adminToken');

        window.dispatchEvent(
          new CustomEvent('admin:logout', {
            detail: payload,
          })
        );
      }

      return {
        success: false,
        status: response.status,
        ...payload,
      };
    }

    return response.json();
  } catch (error: any) {
    console.error('API Fetch Error:', error);

    return {
      success: false,
      message: error?.message || 'Network Error',
    };
  }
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
      {
        cache: 'no-store',
      }
    );

    return response.json();
  },

  getQuestions: (
    department: string,
    section: string,
    year: string,
    semester: string,
    subject: string,
    examDate?: string
  ) => {
    const normalizeDepartment = (d: string) =>
      (d || '')
        .replace(/\s+/g, '')
        .replace('(', '')
        .replace(')', '');

    const normalizeSection = (s: string) =>
      (s || '').replace('Section ', '');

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
    ctx?: {
      department?: string;
      section?: string;
      year?: string;
      semester?: string;
      subject?: string;
      examDate?: string;
    }
  ) => {
    try {
      const params = new URLSearchParams({ type });

      if (ctx?.department) params.append('department', ctx.department);
      if (ctx?.section) params.append('section', ctx.section);
      if (ctx?.year) params.append('year', ctx.year);
      if (ctx?.semester) params.append('semester', ctx.semester);
      if (ctx?.subject) params.append('subject', ctx.subject);
      if (ctx?.examDate) params.append('examDate', ctx.examDate);

      const data = await fetchAPI(
        `/coding-questions?${params.toString()}`
      );

      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error(e);
      return [];
    }
  },

  runCode: async (
    payload: {
      code: string;
      language: string;
      stdin?: string;
    },
    signal?: AbortSignal
  ) => {
    const url = `${BASE_SERVER_URL}/api/execute`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          source_code: payload.code,
          language: payload.language,
          stdin: payload.stdin || '',
        }),
        signal,
      });

      const rawText = await response.text();

      if (!response.ok) {
        console.error(
          'Backend returned non-OK status',
          response.status,
          rawText
        );

        try {
          const jsonErr = JSON.parse(rawText);

          return {
            error: true,
            status: response.status,
            ...jsonErr,
          };
        } catch {
          return {
            error: true,
            message: `Execution failed with status ${response.status}`,
          };
        }
      }

      try {
        return JSON.parse(rawText);
      } catch (parseError) {
        console.error(
          'Invalid JSON response from /api/execute',
          rawText
        );

        throw new Error('Invalid JSON response from backend');
      }
    } catch (e: any) {
      console.error('Piston Integration Error:', e);

      return {
        error: true,
        message:
          e?.message ||
          'Execution Failed - Cannot reach Backend',
      };
    }
  },

  getExamConfig: (
    department: string,
    section: string,
    year: string,
    semester: string,
    subject: string,
    examDate?: string
  ) => {
    const normalizeDepartment = (d: string) =>
      (d || '')
        .replace(/\s+/g, '')
        .replace('(', '')
        .replace(')', '');

    const normalizeSection = (s: string) =>
      (s || '').replace('Section ', '');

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

const CODING_BASE = `${BASE_SERVER_URL}/api/coding`;

async function codingFetch(
  path: string,
  opts: RequestInit = {}
) {
  const token =
    localStorage.getItem('studentToken') ||
    localStorage.getItem('adminToken') ||
    '';

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
    ...opts.headers,
  };

  try {
    const r = await fetch(`${CODING_BASE}${path}`, {
      ...opts,
      headers,
    });

    return r.json();
  } catch (error: any) {
    console.error('Coding API Error:', error);

    return {
      success: false,
      message: error?.message || 'Network Error',
    };
  }
}

export const codingAPI = {
  runCode: (
    payload: {
      code: string;
      language: string;
      questionId?: number | string;
      isSubmit?: boolean;
      studentId?: number | string;
      examId?: number | string;
      customInput?: string;
    },
    signal?: AbortSignal
  ) =>
    codingFetch('/run-code', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
    }),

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
  }) =>
    codingFetch('/submissions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getSubmissions: (
    studentId: number | string,
    questionId?: number | string,
    examId?: number | string
  ) => {
    const q = new URLSearchParams({
      studentId: String(studentId),
    });

    if (questionId) {
      q.set('questionId', String(questionId));
    }

    if (examId) {
      q.set('examId', String(examId));
    }

    return codingFetch(`/submissions?${q}`);
  },

  getLeaderboard: (
    examId?: number | string,
    limit = 50
  ) => {
    const q = new URLSearchParams({
      limit: String(limit),
    });

    if (examId && examId !== 'ALL') {
      q.set('examId', String(examId));
    }

    return codingFetch(`/leaderboard?${q}`);
  },
};