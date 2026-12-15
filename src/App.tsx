import React, { Suspense, lazy } from 'react';
import { ThemeProvider, CssBaseline, Box, CircularProgress } from '@mui/material';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Routes, Route } from 'react-router-dom';
import { ExamProvider } from '@/context/ExamContext';
import { AdminProvider } from '@/context/AdminContext';
import { ITAdminProvider } from '@/context/ITAdminContext';
import { StudentAuthProvider } from '@/context/StudentAuthContext';
import { LearningProgressProvider } from '@/context/LearningProgressContext';
import { CookieConsentProvider } from '@/context/CookieConsentContext';
import { ThemeContextProvider, useThemeContext } from '@/context/ThemeContext';
import { BrandingProvider } from '@/context/BrandingContext';
import { getTheme } from './theme/theme';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ITAdminProtectedRoute } from '@/components/ITAdminProtectedRoute';
import { StudentProtectedRoute } from '@/components/StudentProtectedRoute';
import { PrivateRouteSeoGuard } from '@/components/SeoHead';
import AiAssistantWidget from '@/components/assistant/AiAssistantWidget';

/* Primary Landing & Login Entry Pages */
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import AdminLogin from './pages/admin/Login';
import ITAdminLogin from './pages/it-admin/Login';
import StudentRegister from './pages/student/Register';
import StudentLogin from './pages/student/Login';

/* Lazy-loaded Public Educational & Legal Pages */
const LearnHub = lazy(() => import('./pages/public/LearnHub'));
const ArticleDetail = lazy(() => import('./pages/public/ArticleDetail'));
const ProgrammingGuide = lazy(() => import('./pages/public/ProgrammingGuide'));
const ComputerScienceHub = lazy(() => import('./pages/public/ComputerScienceHub'));
const SubjectDetail = lazy(() => import('./pages/public/SubjectDetail'));
const CodingPracticeGuide = lazy(() => import('./pages/public/CodingPracticeGuide'));
const StudyResources = lazy(() => import('./pages/public/StudyResources'));
const InterviewPreparation = lazy(() => import('./pages/public/InterviewPreparation'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions'));
const Disclaimer = lazy(() => import('./pages/Disclaimer'));

/* Lazy-loaded Authenticated, Examination, Analytics & Event Pages */
const StudentDetails = lazy(() => import('./pages/StudentDetails'));
const Exam = lazy(() => import('./pages/Exam'));
const Result = lazy(() => import('./pages/Result'));

const StudentDashboard = lazy(() => import('./pages/student/Dashboard'));
const MasterDashboard = lazy(() => import('./pages/student/MasterDashboard'));
const AvailableExams = lazy(() => import('./pages/student/AvailableExams'));
const PreviousScores = lazy(() => import('./pages/student/PreviousScores'));
const CodingPracticeSetup = lazy(() => import('./pages/student/CodingPracticeSetup'));
const CodingPractice = lazy(() => import('./pages/student/CodingPractice'));
const CodingExams = lazy(() => import('./pages/student/CodingExams'));
const QuestionBanks = lazy(() => import('./pages/student/QuestionBanks'));
const Leaderboard = lazy(() => import('./pages/student/Leaderboard'));
const Performance = lazy(() => import('./pages/student/Performance'));

const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const ManageStudents = lazy(() => import('./pages/admin/ManageStudents'));
const ManageExams = lazy(() => import('./pages/admin/ManageExams'));
const QuizExams = lazy(() => import('./pages/admin/QuizExams'));
const CodingQuestions = lazy(() => import('./pages/admin/CodingQuestions'));
const AdminCodingExams = lazy(() => import('./pages/admin/CodingExams'));
const QuestionBanksAdmin = lazy(() => import('./pages/admin/QuestionBanks'));
const ResultsScores = lazy(() => import('./pages/admin/ResultsScores'));
const SubmissionsDashboard = lazy(() => import('./pages/admin/SubmissionsDashboard'));
const LeaderboardView = lazy(() => import('./pages/admin/LeaderboardView'));
const ExamAnalytics = lazy(() => import('./pages/admin/ExamAnalytics'));
const CodingPracticeQuestionsGlobal = lazy(() => import('./pages/admin/CodingPracticeQuestions'));
const AddQuestionForm = lazy(() => import('./pages/admin/AddQuestionForm'));
const CodingPracticeList = lazy(() => import('./pages/admin/CodingPracticeList'));
const Workshops = lazy(() => import('./pages/admin/Workshops'));
const WorkshopRegistrations = lazy(() => import('./pages/admin/WorkshopRegistrations'));
const FDPs = lazy(() => import('./pages/admin/FDPs'));
const FDPRegistrations = lazy(() => import('./pages/admin/FDPRegistrations'));

const ITAdminDashboard = lazy(() => import('./pages/it-admin/Dashboard'));
const WorkshopRegister = lazy(() => import('./pages/public/WorkshopRegister'));
const FDPRegister = lazy(() => import('./pages/public/FDPRegister'));

/* Lazy-loaded Phase D Interactive Practice & Utility Pages */
const McqPractice = lazy(() => import('./pages/public/McqPractice'));
const CodingPlayground = lazy(() => import('./pages/public/CodingPlayground'));
const SearchPage = lazy(() => import('./pages/public/SearchPage'));
const LearningProgressPage = lazy(() => import('./pages/public/LearningProgressPage'));

/* Lazy-loaded GNITS Learning & Practice Hub Pages */
const LearningHubPage = lazy(() => import('./pages/learning/LearningHubPage'));
const AllSubjectsPage = lazy(() => import('./pages/learning/AllSubjectsPage'));
const SubjectLearningPage = lazy(() => import('./pages/learning/SubjectLearningPage'));
const TopicLearningPage = lazy(() => import('./pages/learning/TopicLearningPage'));
const TopicPracticePage = lazy(() => import('./pages/learning/TopicPracticePage'));
const LearningCodingPage = lazy(() => import('./pages/learning/LearningCodingPage'));
const LabsLearningPage = lazy(() => import('./pages/learning/LabsLearningPage'));
const StudentLearningDashboard = lazy(() => import('./pages/learning/StudentLearningDashboard'));
const LearningSearchPage = lazy(() => import('./pages/learning/LearningSearchPage'));
const FacultyPortalPage = lazy(() => import('./pages/faculty/FacultyPortalPage'));
const LearningCmsPage = lazy(() => import('./pages/admin/LearningCmsPage'));
const CurriculumCoveragePage = lazy(() => import('./pages/admin/CurriculumCoveragePage'));
const ContentReportsPage = lazy(() => import('./pages/admin/ContentReportsPage'));

const PageLoader = () => (
  <Box
    sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: '#0B1220',
      color: '#2affff',
    }}
  >
    <CircularProgress size={36} color="inherit" aria-label="Loading page content" />
  </Box>
);

const ThemeWrapper = ({ children }: { children: React.ReactNode }) => {
  const { mode } = useThemeContext();
  const theme = getTheme(mode);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeContextProvider>
      <ThemeWrapper>
        <CookieConsentProvider>
          <BrandingProvider>
            <CssBaseline />
            <TooltipProvider>
              <AdminProvider>
                <ITAdminProvider>
                  <StudentAuthProvider>
                    <LearningProgressProvider>
                      <ExamProvider>
                      <Toaster />
                      <Sonner />
                      <PrivateRouteSeoGuard />
                      <AiAssistantWidget />
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          {/* Public Educational Portal */}
                          <Route path="/" element={<Home />} />
                          <Route path="/learn" element={<LearnHub />} />
                          <Route path="/learn/:slug" element={<ArticleDetail />} />
                          <Route path="/programming" element={<ProgrammingGuide />} />
                          <Route path="/computer-science" element={<ComputerScienceHub />} />
                          <Route path="/subjects" element={<ComputerScienceHub />} />
                          <Route path="/subjects/:subjectId" element={<SubjectDetail />} />
                          <Route path="/coding-practice" element={<CodingPracticeGuide />} />
                          <Route path="/resources" element={<StudyResources />} />
                          <Route path="/interview-preparation" element={<InterviewPreparation />} />
                          <Route path="/mcq-practice" element={<McqPractice />} />
                          <Route path="/playground" element={<CodingPlayground />} />
                          <Route path="/daily-challenge" element={<CodingPlayground />} />
                          <Route path="/search" element={<SearchPage />} />
                          <Route path="/progress" element={<LearningProgressPage />} />

                          {/* Unified GNITS Learning & Practice Hub (Dynamic MySQL Syllabus Catalogue) */}
                          <Route path="/learning" element={<LearningHubPage />} />
                          <Route path="/learning/subjects" element={<AllSubjectsPage />} />
                          <Route path="/learning/subject/:subjectSlug" element={<SubjectLearningPage />} />
                          <Route path="/learning/topic/:topicSlug" element={<TopicLearningPage />} />
                          <Route path="/learning/topic/:topicSlug/practice" element={<TopicPracticePage />} />
                          <Route path="/learning/topic/:topicSlug/coding" element={<LearningCodingPage />} />
                          <Route path="/learning/practice" element={<TopicPracticePage />} />
                          <Route path="/learning/coding" element={<LearningCodingPage />} />
                          <Route path="/learning/labs" element={<LabsLearningPage />} />
                          <Route path="/learning/labs/:subjectSlug" element={<LabsLearningPage />} />
                          <Route path="/learning/search" element={<LearningSearchPage />} />
                          <Route path="/learning/dashboard" element={<StudentProtectedRoute><StudentLearningDashboard /></StudentProtectedRoute>} />
                          <Route path="/faculty" element={<FacultyPortalPage />} />

                          {/* Public Legal & Policy Pages */}
                          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                          <Route path="/about" element={<About />} />
                          <Route path="/contact" element={<Contact />} />
                          <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                          <Route path="/disclaimer" element={<Disclaimer />} />

                          {/* Student Auth & Portal Routes */}
                          <Route path="/student/register" element={<StudentRegister />} />
                          <Route path="/student/login" element={<StudentLogin />} />
                          <Route path="/student/dashboard" element={<StudentProtectedRoute><StudentDashboard /></StudentProtectedRoute>} />
                          <Route path="/student/master-dashboard" element={<StudentProtectedRoute><MasterDashboard /></StudentProtectedRoute>} />
                          <Route path="/student/available-exams" element={<StudentProtectedRoute><AvailableExams /></StudentProtectedRoute>} />
                          <Route path="/student/previous-scores" element={<StudentProtectedRoute><PreviousScores /></StudentProtectedRoute>} />
                          <Route path="/student/coding-practice" element={<StudentProtectedRoute><CodingPracticeSetup /></StudentProtectedRoute>} />
                          <Route path="/student/coding-practice/active" element={<StudentProtectedRoute><CodingPractice /></StudentProtectedRoute>} />
                          <Route path="/student/coding-exams" element={<StudentProtectedRoute><CodingExams /></StudentProtectedRoute>} />
                          <Route path="/student/question-bank" element={<StudentProtectedRoute><QuestionBanks /></StudentProtectedRoute>} />
                          <Route path="/student/leaderboard" element={<StudentProtectedRoute><Leaderboard /></StudentProtectedRoute>} />
                          <Route path="/student/performance" element={<StudentProtectedRoute><Performance /></StudentProtectedRoute>} />

                          {/* Direct Exam Routes */}
                          <Route path="/direct-exam" element={<StudentDetails />} />
                          <Route path="/exam" element={<Exam />} />
                          <Route path="/result" element={<Result />} />

                          {/* Admin Routes */}
                          <Route path="/admin" element={<AdminLogin />} />
                          <Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
                          <Route path="/admin/students" element={<ProtectedRoute><ManageStudents /></ProtectedRoute>} />
                          <Route path="/admin/exams" element={<ProtectedRoute><ManageExams /></ProtectedRoute>} />

                          {/* Structured Admin Routes */}
                          <Route path="/admin/quiz-questions" element={<ProtectedRoute><QuizExams /></ProtectedRoute>} />
                          <Route path="/admin/quiz-responses" element={<ProtectedRoute><ResultsScores /></ProtectedRoute>} />
                          <Route path="/admin/coding-practice-questions" element={<ProtectedRoute><CodingPracticeQuestionsGlobal /></ProtectedRoute>} />
                          <Route path="/admin/coding-practice-questions/add" element={<ProtectedRoute><AddQuestionForm /></ProtectedRoute>} />
                          <Route path="/admin/coding-practice-questions/list" element={<ProtectedRoute><CodingPracticeList /></ProtectedRoute>} />
                          <Route path="/admin/coding-practice-responses" element={<ProtectedRoute><SubmissionsDashboard type="Practice" /></ProtectedRoute>} />
                          <Route path="/admin/coding-exam-questions" element={<ProtectedRoute><AdminCodingExams /></ProtectedRoute>} />
                          <Route path="/admin/coding-exam-responses" element={<ProtectedRoute><SubmissionsDashboard type="Exams" /></ProtectedRoute>} />
                          <Route path="/admin/exam-analytics/:examId" element={<ProtectedRoute><ExamAnalytics /></ProtectedRoute>} />
                          <Route path="/admin/learning-content" element={<ProtectedRoute><LearningCmsPage /></ProtectedRoute>} />
                          <Route path="/admin/curriculum-coverage" element={<ProtectedRoute><CurriculumCoveragePage /></ProtectedRoute>} />
                          <Route path="/admin/content-reports" element={<ProtectedRoute><ContentReportsPage /></ProtectedRoute>} />

                          {/* Legacy / Alias Admin Routes */}
                          <Route path="/admin/quiz-exams" element={<ProtectedRoute><QuizExams /></ProtectedRoute>} />
                          <Route path="/admin/coding-questions" element={<ProtectedRoute><CodingQuestions /></ProtectedRoute>} />
                          <Route path="/admin/coding-exams" element={<ProtectedRoute><AdminCodingExams /></ProtectedRoute>} />
                          <Route path="/admin/question-banks" element={<ProtectedRoute><QuestionBanksAdmin /></ProtectedRoute>} />
                          <Route path="/admin/results" element={<ProtectedRoute><ResultsScores /></ProtectedRoute>} />
                          <Route path="/admin/submissions" element={<ProtectedRoute><SubmissionsDashboard /></ProtectedRoute>} />
                          <Route path="/admin/leaderboard" element={<ProtectedRoute><LeaderboardView /></ProtectedRoute>} />

                          {/* Event Management & Public Registration Routes */}
                          <Route path="/admin/workshops" element={<ProtectedRoute><Workshops /></ProtectedRoute>} />
                          <Route path="/admin/workshop-registrations" element={<ProtectedRoute><WorkshopRegistrations /></ProtectedRoute>} />
                          <Route path="/admin/fdps" element={<ProtectedRoute><FDPs /></ProtectedRoute>} />
                          <Route path="/admin/fdp-registrations" element={<ProtectedRoute><FDPRegistrations /></ProtectedRoute>} />
                          <Route path="/events/workshop/:id" element={<WorkshopRegister />} />
                          <Route path="/events/fdp/:id" element={<FDPRegister />} />

                          {/* IT Admin Routes */}
                          <Route path="/it-admin" element={<ITAdminLogin />} />
                          <Route path="/it-admin/dashboard" element={<ITAdminProtectedRoute><ITAdminDashboard /></ITAdminProtectedRoute>} />

                          {/* Catch-all Custom 404 */}
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </ExamProvider>
                    </LearningProgressProvider>
                  </StudentAuthProvider>
                </ITAdminProvider>
              </AdminProvider>
            </TooltipProvider>
          </BrandingProvider>
        </CookieConsentProvider>
      </ThemeWrapper>
    </ThemeContextProvider>
  </QueryClientProvider>
);

export default App;
