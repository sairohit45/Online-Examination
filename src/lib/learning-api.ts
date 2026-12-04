/**
 * src/lib/learning-api.ts
 * Typed REST client for GNITS Learning & Practice Hub (/api/learning/*).
 * Student/public payloads contain ZERO branch/year/semester/regulation/subject_code fields.
 */
import { BASE_SERVER_URL } from '@/lib/api';

const API_BASE = `${BASE_SERVER_URL}/api/learning`;
export const LEARNING_API_BASE = API_BASE;

export interface LearningOfferingMeta {
  offeringId?: number;
  departmentCode: string;
  departmentName?: string;
  yearNumber?: number;
  yearLabel?: string;
  semesterNumber?: number;
  semesterCode: string;
  semesterLabel?: string;
  courseCode: string;
  courseGroup?: string;
  isElective?: boolean;
  electiveBucket?: string | null;
  credits?: number;
}

export interface LearningMaterialItem {
  id: number;
  materialType: 'pdf' | 'ppt' | 'notes' | 'image' | 'video' | 'previous_paper' | 'assignment' | 'reference';
  title: string;
  description?: string | null;
  fileName?: string | null;
  externalUrl?: string | null;
  downloadUrl: string;
  examYear?: string | null;
  downloadCount?: number;
  uploadedBy?: string | null;
  createdAt?: string;
  subjectSlug?: string;
  subjectTitle?: string;
  unitNumber?: number | null;
  topicSlug?: string | null;
  topicTitle?: string | null;
  departmentCode?: string | null;
  semesterCode?: string | null;
}

export interface LearningSubjectSummary {
  id: number;
  slug: string;
  title: string;
  short_title: string;
  browse_category: string;
  subject_kind: 'theory' | 'theory_practical' | 'lab' | 'mandatory' | 'project' | 'seminar';
  introduction: string | null;
  is_popular: number | boolean;
  unit_count: number;
  topic_count: number;
  enriched_count: number;
  materials_count?: number;
  question_count?: number;
  coding_count?: number;
  studentReadCount?: number;
  studentMasteredCount?: number;
  progressPct?: number;
  courseCode?: string;
  courseGroup?: string;
  isElective?: boolean;
  electiveBucket?: string | null;
  credits?: number;
  departmentCode?: string;
  departmentName?: string;
  yearNumber?: number;
  yearLabel?: string;
  semesterNumber?: number;
  semesterCode?: string;
  semesterLabel?: string;
}

export interface LearningSubtopicItem {
  id: number;
  slug: string;
  title: string;
  content_origin: string;
}

export interface LearningTopicProgress {
  isRead: boolean;
  isPracticed: boolean;
  isAssessed: boolean;
  isMastered: boolean;
  bestPct?: number | null;
}

export interface LearningTopicItem {
  id: number;
  unit_id: number;
  slug: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimated_read_mins: number;
  is_official_syllabus: number | boolean;
  syllabus_status: string;
  has_full_content: number | boolean;
  has_code_examples: number | boolean;
  has_practice: number | boolean;
  has_mcq: number | boolean;
  has_coding_problems: number | boolean;
  has_lab_exercises: number | boolean;
  subtopics: LearningSubtopicItem[];
  progress?: LearningTopicProgress | null;
  isBookmarked?: boolean;
}

export interface LearningUnitItem {
  id: number;
  unit_number: number;
  slug: string;
  title: string;
  summary: string | null;
  approx_hours: string | null;
  is_lab_unit: number | boolean;
  topics: LearningTopicItem[];
}

export interface LearningPracticeOption {
  optionIndex: number;
  optionText: string;
}

export interface LearningPracticeQuestion {
  id: number;
  question_type: 'mcq' | 'short_answer' | 'long_answer' | 'numerical' | 'interview';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  marks: number;
  question_text: string;
  model_answer?: string | null;
  step_by_step_solution?: string | null;
  options: LearningPracticeOption[];
  subject_slug?: string;
  subject_title?: string;
  topic_slug?: string;
  topic_title?: string;
  topic_id?: number;
}

export interface LearningCodingProblem {
  id: number;
  slug: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  execution_engine: 'judge0' | 'ml_sandbox';
  ml_domain?: string | null;
  problem_description: string;
  input_format?: string | null;
  output_format?: string | null;
  constraints_text?: string | null;
  sample_input?: string | null;
  sample_output?: string | null;
  example_explanation?: string | null;
  starter_code_json?: Record<string, string>;
  starterCode?: Record<string, string>;
  supported_languages?: string[];
  supportedLanguages?: string[];
  subject_slug?: string;
  subject_title?: string;
  topic_slug?: string;
  topic_title?: string;
  hidden_test_count?: number;
}

export interface LearningLabExperiment {
  id: number;
  experiment_number: string;
  title: string;
  isOfficialSyllabus: boolean;
  objective: string;
  theory?: string | null;
  requiredTools: string[];
  procedureSteps: string[];
  implementation_code?: string | null;
  code_language?: string | null;
  expected_output?: string | null;
  vivaQuestions: { question: string; answer: string }[];
}

function resolveManageToken(): string | null {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  if (path.startsWith('/faculty')) {
    return localStorage.getItem('facultyToken') || localStorage.getItem('adminToken') || localStorage.getItem('itAdminToken');
  }
  if (path.startsWith('/admin')) {
    return localStorage.getItem('adminToken') || localStorage.getItem('itAdminToken') || localStorage.getItem('facultyToken');
  }
  return localStorage.getItem('itAdminToken') || localStorage.getItem('adminToken') || localStorage.getItem('facultyToken');
}

async function requestJson(url: string, options: RequestInit = {}, tokenType: 'student' | 'manage' | 'itadmin' = 'student') {
  const token =
    tokenType === 'itadmin'
      ? localStorage.getItem('itAdminToken')
      : tokenType === 'manage'
      ? resolveManageToken()
      : localStorage.getItem('studentToken');

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const payload = await res.json().catch(() => ({ error: true, message: 'Request failed' }));
  if (!res.ok) {
    return { ...payload, error: true, statusCode: res.status };
  }
  return payload;
}

export const learningAPI = {
  getHub: () => requestJson(`${API_BASE}/hub`),

  getSubjects: (params: { category?: string; q?: string; kind?: string; popular?: boolean; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.q) qs.set('q', params.q);
    if (params.kind) qs.set('kind', params.kind);
    if (params.popular) qs.set('popular', 'true');
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return requestJson(`${API_BASE}/subjects?${qs.toString()}`);
  },

  getSubjectDetail: (slug: string) => requestJson(`${API_BASE}/subjects/${encodeURIComponent(slug)}`),

  getTopicDetail: (topicSlug: string) => requestJson(`${API_BASE}/topics/${encodeURIComponent(topicSlug)}`),

  getPracticeQuestions: (params: { subject?: string; topic?: string; type?: string; difficulty?: string; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.subject) qs.set('subject', params.subject);
    if (params.topic) qs.set('topic', params.topic);
    if (params.type) qs.set('type', params.type);
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return requestJson(`${API_BASE}/practice?${qs.toString()}`);
  },

  getLabsDirectory: () => requestJson(`${API_BASE}/labs`),
  getLabDetail: (subjectSlug: string) => requestJson(`${API_BASE}/labs/${encodeURIComponent(subjectSlug)}`),

  getCodingProblems: (params: { subject?: string; topic?: string; difficulty?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.subject) qs.set('subject', params.subject);
    if (params.topic) qs.set('topic', params.topic);
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    return requestJson(`${API_BASE}/coding?${qs.toString()}`);
  },

  runCustomCode: (payload: { code: string; language: string; stdin?: string; engine?: string; mlDomain?: string }) =>
    requestJson(`${API_BASE}/coding/run-custom`, { method: 'POST', body: JSON.stringify(payload) }),

  evaluateCodingProblem: (problemId: number, payload: { language: string; code: string; isSubmit?: boolean }) =>
    requestJson(`${API_BASE}/coding/${problemId}/evaluate`, { method: 'POST', body: JSON.stringify(payload) }),

  search: (params: { q?: string; subject?: string; unit?: string; difficulty?: string; type?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.subject) qs.set('subject', params.subject);
    if (params.unit) qs.set('unit', params.unit);
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    if (params.type) qs.set('type', params.type);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return requestJson(`${API_BASE}/search?${qs.toString()}`);
  },

  // Student Progress & Bookmarks
  getDashboard: () => requestJson(`${API_BASE}/progress/dashboard`),
  markTopicRead: (payload: { topicId: number; scrollPct?: number; manualMark?: boolean }) =>
    requestJson(`${API_BASE}/progress/read`, { method: 'POST', body: JSON.stringify(payload) }),
  submitPracticeAttempt: (payload: {
    topicId?: number;
    questionId?: number;
    attemptMode?: string;
    selectedOptionIndex?: number;
    submittedAnswer?: string;
    timeTakenSec?: number;
    assessmentResponses?: { questionId: number; selectedOptionIndex: number }[];
  }) => requestJson(`${API_BASE}/practice/attempt`, { method: 'POST', body: JSON.stringify(payload) }),
  toggleBookmark: (topicId: number) =>
    requestJson(`${API_BASE}/bookmarks/toggle`, { method: 'POST', body: JSON.stringify({ topicId }) }),
  submitIssueReport: (payload: { topicId: number; reportType: string; description: string }) =>
    requestJson(`${API_BASE}/reports`, { method: 'POST', body: JSON.stringify(payload) }),

  // Faculty / Admin / IT Admin Governance
  facultyLogin: (username: string, password: string) =>
    requestJson(`${API_BASE}/manage/faculty/login`, { method: 'POST', body: JSON.stringify({ username, password }) }, 'manage'),
  getCmsOverview: () => requestJson(`${API_BASE}/manage/cms/overview`, {}, 'manage'),
  getCmsSubjectTopics: (subjectId: number) => requestJson(`${API_BASE}/manage/cms/subjects/${subjectId}/topics`, {}, 'manage'),
  getCmsTopicEditor: (topicId: number) => requestJson(`${API_BASE}/manage/cms/topics/${topicId}`, {}, 'manage'),
  saveCmsTopicContent: (topicId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/content`, { method: 'PUT', body: JSON.stringify(payload) }, 'manage'),
  submitCmsTopicReview: (topicId: number, comments?: string) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/submit-review`, { method: 'POST', body: JSON.stringify({ comments }) }, 'manage'),
  publishCmsTopic: (topicId: number, action: 'publish' | 'reject', comments?: string) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/publish`, { method: 'POST', body: JSON.stringify({ action, comments }) }, 'manage'),
  addCmsTopicQuestion: (topicId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/questions`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),

  getAdminReports: () => requestJson(`${API_BASE}/manage/admin/reports`, {}, 'manage'),
  updateAdminReport: (id: number, payload: { status: string; resolutionNote?: string }) =>
    requestJson(`${API_BASE}/manage/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, 'manage'),
  getCurriculumCoverage: () => requestJson(`${API_BASE}/manage/admin/coverage`, {}, 'manage'),

  // IT Admin Only
  getFacultyUsers: () => requestJson(`${API_BASE}/manage/it-admin/faculty`, {}, 'itadmin'),
  createFacultyUser: (payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/it-admin/faculty`, { method: 'POST', body: JSON.stringify(payload) }, 'itadmin'),
  assignFacultySubjects: (id: number, subjectIds: number[]) =>
    requestJson(`${API_BASE}/manage/it-admin/faculty/${id}/assign`, { method: 'POST', body: JSON.stringify({ subjectIds }) }, 'itadmin'),
  toggleFacultyActive: (id: number, isActive: boolean) =>
    requestJson(`${API_BASE}/manage/it-admin/faculty/${id}`, { method: 'PATCH', body: JSON.stringify({ isActive }) }, 'itadmin'),
  runCatalogImport: (dryRun: boolean) =>
    requestJson(`${API_BASE}/manage/it-admin/import/catalog`, { method: 'POST', body: JSON.stringify({ dryRun }) }, 'itadmin'),
  runContentPackImport: () =>
    requestJson(`${API_BASE}/manage/it-admin/import/content`, { method: 'POST', body: JSON.stringify({}) }, 'itadmin'),
  getImportLogs: () => requestJson(`${API_BASE}/manage/it-admin/import/logs`, {}, 'itadmin'),

  // Curriculum (CSE / CSD / CSM, Years 1-4, Semesters 1-8)
  getCurriculumMeta: () => requestJson(`${API_BASE}/curriculum/meta`),
  getCurriculumSubjects: (params: {
    department?: string;
    year?: number | string;
    semester?: number | string;
    yearSem?: string;
    q?: string;
    elective?: 'all' | 'core' | 'elective';
    kind?: string;
    page?: number;
    limit?: number;
  } = {}) => {
    const qs = new URLSearchParams();
    if (params.department) qs.set('department', String(params.department));
    if (params.year) qs.set('year', String(params.year));
    if (params.semester) qs.set('semester', String(params.semester));
    if (params.yearSem) qs.set('yearSem', String(params.yearSem));
    if (params.q) qs.set('q', params.q);
    if (params.elective) qs.set('elective', params.elective);
    if (params.kind) qs.set('kind', params.kind);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return requestJson(`${API_BASE}/curriculum/subjects?${qs.toString()}`);
  },
  recordSubjectView: (slug: string) =>
    requestJson(`${API_BASE}/subjects/${encodeURIComponent(slug)}/view`, { method: 'POST', body: JSON.stringify({}) }),
  recordStudySession: (payload: { subjectId: number; topicId?: number; seconds: number }) =>
    requestJson(`${API_BASE}/progress/session`, { method: 'POST', body: JSON.stringify(payload) }),

  // Study Materials, Assignments, Quizzes & Coding History
  getMaterials: (params: { subject?: string; topic?: string; type?: string; department?: string; semester?: number | string; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.subject) qs.set('subject', params.subject);
    if (params.topic) qs.set('topic', params.topic);
    if (params.type) qs.set('type', params.type);
    if (params.department) qs.set('department', params.department);
    if (params.semester) qs.set('semester', String(params.semester));
    if (params.limit) qs.set('limit', String(params.limit));
    return requestJson(`${API_BASE}/materials?${qs.toString()}`);
  },
  getAssignments: (params: { subject?: string; topic?: string; difficulty?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.subject) qs.set('subject', params.subject);
    if (params.topic) qs.set('topic', params.topic);
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    return requestJson(`${API_BASE}/assignments?${qs.toString()}`);
  },
  submitAssignment: (assignmentId: number, payload: { submissionText?: string; submissionUrl?: string }) =>
    requestJson(`${API_BASE}/assignments/${assignmentId}/submit`, { method: 'POST', body: JSON.stringify(payload) }),
  getSubjectQuiz: (subjectSlug: string, params: { limit?: number; difficulty?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    return requestJson(`${API_BASE}/quizzes/subject/${encodeURIComponent(subjectSlug)}?${qs.toString()}`);
  },
  submitSubjectQuiz: (payload: { subjectSlug: string; responses: { questionId: number; selectedOptionIndex: number }[]; timeTakenSec?: number }) =>
    requestJson(`${API_BASE}/quizzes/submit`, { method: 'POST', body: JSON.stringify(payload) }),
  getCodingHistory: (problemId: number | 'all') => requestJson(`${API_BASE}/coding/${problemId}/history`),

  // Ollama AI Learning Assistant
  getAiStatus: () => requestJson(`${API_BASE}/ai/status`),
  askAiAssistant: (payload: {
    action: string;
    department?: string;
    subjectSlug?: string;
    subjectTitle?: string;
    unitTitle?: string;
    topicSlug?: string;
    topicTitle?: string;
    codeSnippet?: string;
    compareWith?: string;
    customPrompt?: string;
  }) => requestJson(`${API_BASE}/ai/assist`, { method: 'POST', body: JSON.stringify(payload) }),

  // Extended Faculty / Admin CMS
  getCmsOfferings: (params: { department?: string; year?: number | string; semester?: number | string } = {}) => {
    const qs = new URLSearchParams();
    if (params.department) qs.set('department', params.department);
    if (params.year) qs.set('year', String(params.year));
    if (params.semester) qs.set('semester', String(params.semester));
    return requestJson(`${API_BASE}/manage/cms/offerings?${qs.toString()}`, {}, 'manage');
  },
  createCmsSubject: (payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/subjects`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),
  updateCmsSubject: (subjectId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/subjects/${subjectId}`, { method: 'PUT', body: JSON.stringify(payload) }, 'manage'),
  deleteCmsSubject: (subjectId: number) =>
    requestJson(`${API_BASE}/manage/cms/subjects/${subjectId}`, { method: 'DELETE' }, 'manage'),
  saveCmsOffering: (payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/offerings`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),
  deleteCmsOffering: (offeringId: number) =>
    requestJson(`${API_BASE}/manage/cms/offerings/${offeringId}`, { method: 'DELETE' }, 'manage'),
  getCmsSubjectUnits: (subjectId: number) =>
    requestJson(`${API_BASE}/manage/cms/subjects/${subjectId}/units`, {}, 'manage'),
  addCmsUnit: (subjectId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/subjects/${subjectId}/units`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),
  updateCmsUnit: (unitId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/units/${unitId}`, { method: 'PUT', body: JSON.stringify(payload) }, 'manage'),
  deleteCmsUnit: (unitId: number) =>
    requestJson(`${API_BASE}/manage/cms/units/${unitId}`, { method: 'DELETE' }, 'manage'),
  addCmsTopic: (unitId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/units/${unitId}/topics`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),
  updateCmsTopicMeta: (topicId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/meta`, { method: 'PUT', body: JSON.stringify(payload) }, 'manage'),
  deleteCmsTopic: (topicId: number) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}`, { method: 'DELETE' }, 'manage'),
  reorderCmsTopics: (unitId: number, orderedTopicIds: number[]) =>
    requestJson(`${API_BASE}/manage/cms/units/${unitId}/reorder-topics`, { method: 'PUT', body: JSON.stringify({ orderedTopicIds }) }, 'manage'),
  addCmsSubtopic: (topicId: number, title: string) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/subtopics`, { method: 'POST', body: JSON.stringify({ title }) }, 'manage'),
  deleteCmsSubtopic: (subtopicId: number) =>
    requestJson(`${API_BASE}/manage/cms/subtopics/${subtopicId}`, { method: 'DELETE' }, 'manage'),
  addCmsExample: (topicId: number, payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/topics/${topicId}/examples`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),
  deleteCmsExample: (exampleId: number) =>
    requestJson(`${API_BASE}/manage/cms/examples/${exampleId}`, { method: 'DELETE' }, 'manage'),
  getCmsMaterials: (subjectId?: number) =>
    requestJson(`${API_BASE}/manage/cms/materials${subjectId ? `?subjectId=${subjectId}` : ''}`, {}, 'manage'),
  uploadCmsMaterial: async (formData: FormData) => {
    const token = resolveManageToken();
    const res = await fetch(`${API_BASE}/manage/cms/materials`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const payload = await res.json().catch(() => ({ error: true, message: 'Upload failed' }));
    if (!res.ok) return { ...payload, error: true, statusCode: res.status };
    return payload;
  },
  publishCmsMaterial: (materialId: number, isPublished: boolean) =>
    requestJson(`${API_BASE}/manage/cms/materials/${materialId}/publish`, { method: 'PATCH', body: JSON.stringify({ isPublished }) }, 'manage'),
  deleteCmsMaterial: (materialId: number) =>
    requestJson(`${API_BASE}/manage/cms/materials/${materialId}`, { method: 'DELETE' }, 'manage'),
  addCmsAssignment: (payload: Record<string, unknown>) =>
    requestJson(`${API_BASE}/manage/cms/assignments`, { method: 'POST', body: JSON.stringify(payload) }, 'manage'),
  getAdminStudentProgress: () =>
    requestJson(`${API_BASE}/manage/admin/student-progress`, {}, 'manage'),
  downloadAnalyticsCsv: async () => {
    const token = resolveManageToken();
    const res = await fetch(`${API_BASE}/manage/admin/analytics/export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Export failed');
    return res.blob();
  },
};
