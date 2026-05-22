import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Box, Card, CardContent, Grid, Typography, Button, CircularProgress, Stack, Chip, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { useExam } from '@/context/ExamContext';
import { studentAuthAPI, AvailableExam } from '@/lib/student-auth-api';
import { studentAPI } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import StudentLayout from '@/components/layouts/StudentLayout';

export default function AvailableExams() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { student, logout, isAuthenticated } = useStudentAuth();
  const { setStudentDetails, setQuestions, setTimeLimit } = useExam();

  const [availableExams, setAvailableExams] = useState<AvailableExam[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [startingExam, setStartingExam] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/student/login');
      return;
    }
    fetchExams();
  }, [isAuthenticated, navigate]);

  const fetchExams = async () => {
    setLoadingExams(true);
    try {
      const exams = await studentAuthAPI.getAvailableExams();
      setAvailableExams(Array.isArray(exams) ? exams : []);
    } catch {
      setAvailableExams([]);
    } finally {
      setLoadingExams(false);
    }
  };

  const theoryExams = useMemo(() => availableExams.filter(e => !e.subject.toLowerCase().includes('coding')), [availableExams]);

  const handleStartExam = async (exam: AvailableExam) => {
    if (!student) return;
    setStartingExam(exam.id);
    
    try {
      const duplicateRes = await studentAPI.checkDuplicateAttempt(
        student.rollNumber || student.roll_number || '',
        student.department,
        student.section,
        student.year,
        student.semester,
        exam.subject
      );

      if (duplicateRes.isDuplicate) {
        toast({ title: 'Already Attempted', description: 'You have already submitted this exam.', variant: 'destructive' });
        setStartingExam(null);
        return;
      }

      setStudentDetails({
        rollNumber: student.rollNumber || student.roll_number || '',
        name: student.fullName || student.full_name || '',
        department: student.department || '',
        section: student.section || '',
        year: student.year || '1',
        semester: student.semester || '1',
        subject: exam.subject,
        examDate: exam.exam_date || '',
      });
      setTimeLimit(exam.time_limit);

      const qs = await studentAPI.getQuestions(
        student.department,
        student.section,
        student.year,
        student.semester,
        exam.subject,
        exam.exam_date
      );

      if (Array.isArray(qs) && qs.length > 0) {
        let finalQs = [...qs];
        try {
            const confMap = localStorage.getItem(`quiz_config_${exam.subject}`);
            if (confMap) {
               const parsed = JSON.parse(confMap);
               if (parsed.shuffle) {
                   finalQs = finalQs.sort(() => Math.random() - 0.5);
               }
            }
        } catch (e) {}

        setQuestions(finalQs);
        navigate('/exam', { state: { examSubject: exam.subject, examDate: exam.exam_date } });
      } else {
        toast({ title: 'No Questions', description: 'No questions found for this exam.', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to start exam.', variant: 'destructive' });
    } finally {
      setStartingExam(null);
    }
  };

  return (
    <StudentLayout user={student} onLogout={logout}>
      <Box sx={{ mb: 6, mt: 2 }}>
        <Typography variant="h3" sx={{ fontWeight: 900, mb: 1, color: 'text.primary', letterSpacing: '-0.02em' }}>
          Available <Box component="span" className="teal-accent-text">Exams</Box>
        </Typography>
        <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 500 }}>
          Select and start your scheduled examinations below.
        </Typography>
      </Box>

      {loadingExams ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress sx={{ color: '#2affff' }} /></Box>
      ) : theoryExams.length === 0 ? (
        <Card className="premium-glass-card" sx={{ p: 8, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ color: 'text.secondary', opacity: 0.6, fontWeight: 700 }}>No Exams Available at the Moment</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', opacity: 0.5, mt: 1 }}>Check back later for scheduled assessments.</Typography>
        </Card>
      ) : (
        <Grid container spacing={4}>
          {theoryExams.map((exam) => (
            <Grid key={exam.id} item xs={12} sm={6} md={4}>
              <Card 
                className="premium-glass-card" 
                sx={{ 
                  height: '100%', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  transition: 'all 0.3s ease',
                  '&:hover': { transform: 'translateY(-8px)' }
                }}
              >
                <CardContent sx={{ flexGrow: 1, p: 4 }}>
                  <Typography variant="h5" sx={{ fontWeight: 900, mb: 1.5, color: 'text.primary' }}>
                    {exam.subject}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3, fontWeight: 600 }}>
                    Scheduled: <span style={{ color: '#6366f1', fontWeight: 800 }}>{exam.exam_date ? format(new Date(exam.exam_date), 'dd MMM yyyy') : 'TBD'}</span>
                  </Typography>
                  <Stack direction="row" spacing={1.5}>
                    <Chip 
                      label={`${exam.time_limit} MINS`} 
                      sx={{ bgcolor: 'rgba(99, 102, 241, 0.1)', color: 'primary.main', fontWeight: 900, fontSize: '0.65rem', border: '1px solid rgba(99, 102, 241, 0.2)' }} 
                      size="small" 
                    />
                    <Chip 
                      label={`${exam.question_count} Qs`} 
                      sx={{ bgcolor: 'rgba(0, 0, 0, 0.05)', color: 'text.primary', fontWeight: 900, fontSize: '0.65rem', border: '1px solid rgba(0, 0, 0, 0.1)' }} 
                      size="small" 
                    />
                  </Stack>
                </CardContent>
                <Box sx={{ p: 3, pt: 0 }}>
                  <button
                    className="pill-btn-teal"
                    style={{ width: '100%', padding: '14px', fontSize: '0.9rem' }}
                    onClick={() => handleStartExam(exam)}
                    disabled={startingExam === exam.id}
                  >
                    {startingExam === exam.id ? 'INITIALIZING...' : 'START EXAMINATION'}
                  </button>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </StudentLayout>
  );
}
