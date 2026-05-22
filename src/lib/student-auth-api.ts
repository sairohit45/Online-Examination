// ==================== STUDENT AUTH API ====================

const API_BASE_URL = (() => {
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const isLocalNetwork = window.location.hostname.startsWith('172.') || window.location.hostname.startsWith('192.168.');
  const isDevServer = window.location.port === '5173' || window.location.port === '5174';

  if (isLocalhost) {
    return isDevServer ? 'http://localhost:5000/api' : `${window.location.origin}/api`;
  }
  if (isLocalNetwork) {
    return isDevServer ? `http://${window.location.hostname}:5000/api` : `${window.location.origin}/api`;
  }
  const renderApi = (import.meta as any).env?.VITE_RENDER_API;
  return renderApi ? `${renderApi}/api` : "http://172.30.4.5:5000/api";
})();

async function fetchStudentAuth(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('studentToken');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}/student-auth${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ message: 'Request failed' }));
    if (response.status === 401) {
      localStorage.removeItem('studentToken');
      localStorage.removeItem('studentData');
      window.dispatchEvent(new CustomEvent('student:logout'));
    }
    return { ...payload, error: true };
  }

  return response.json();
}

export interface StudentProfile {
  id: number;
  rollNumber: string;
  email: string;
  fullName: string;
  roll_number?: string;
  full_name?: string;
  department: string;
  section: string;
  year: string;
  semester: string;
}

export interface AvailableExam {
  id: number;
  department: string;
  section: string;
  year: string;
  semester: string;
  subject: string;
  time_limit: number;
  is_active: boolean;
  exam_date: string;
  question_count: number;
}

export interface PreviousScore {
  id: number;
  subject: string;
  score: number;
  total_marks: number;
  tab_switched: boolean;
  submitted_at: string;
  department: string;
  section: string;
  year: string;
  semester: string;
}

export interface ScoreDetail {
  response: PreviousScore;
  questions: {
    id: number;
    question: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_option: string;
    image_url?: string;
  }[];
  studentAnswers: Record<string, string>;
}

export const studentAuthAPI = {
  register: (data: {
    rollNumber: string;
    email: string;
    password: string;
    fullName: string;
    department: string;
    section: string;
    year: string;
    semester: string;
  }) => fetchStudentAuth('/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (rollNumber: string, password: string) =>
    fetchStudentAuth('/login', { method: 'POST', body: JSON.stringify({ rollNumber, password }) }),

  forgotPassword: (email: string) =>
    fetchStudentAuth('/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  resetPassword: (data: { email: string; otp: string; newPassword: string }) =>
    fetchStudentAuth('/reset-password', { method: 'POST', body: JSON.stringify(data) }),

  updateEmail: (email: string) =>
    fetchStudentAuth('/update-email', { method: 'POST', body: JSON.stringify({ email }) }),

  getProfile: (): Promise<StudentProfile> => fetchStudentAuth('/profile'),

  getAvailableExams: (): Promise<AvailableExam[]> => fetchStudentAuth('/available-exams'),

  getAvailableCodingExams: (): Promise<AvailableExam[]> => fetchStudentAuth('/available-coding-exams'),

  getPreviousScores: (): Promise<PreviousScore[]> => fetchStudentAuth('/previous-scores'),

  getScoreDetails: (responseId: number): Promise<ScoreDetail> => fetchStudentAuth(`/score-details/${responseId}`),
  getCodingScoreDetails: (submissionId: number): Promise<any> => fetchStudentAuth(`/coding-score-details/${submissionId}`),
};
