import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Typography,
  Stack,
  Alert,
  CircularProgress,
  Divider,
  Chip,
  FormControl,
  FormControlLabel,
  RadioGroup,
  Radio,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  AccessTime as AccessTimeIcon,
  Fullscreen as FullscreenIcon,
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
  Send as SendIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { useToast } from '@/hooks/use-toast';
import { useExam } from '@/context/ExamContext';
import { studentAPI } from '@/lib/api';
import { ExamHeader } from '@/components/ExamHeader';
import * as THREE from 'three';
// @ts-ignore
import NET from 'vanta/dist/vanta.net.min';

const DEFAULT_EXAM_DURATION = 15 * 60; // 15 minutes fallback

export default function ExamPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { studentDetails, questions, timeLimit, setExamResult, resetExam } = useExam();
  const examContainerRef = useRef<HTMLDivElement>(null);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(() => {
    return (timeLimit || 15) * 60;
  });
  const [tabSwitched, setTabSwitched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenRequested, setFullscreenRequested] = useState(false);

  // Vanta.js Background
  const vantaRef = useRef<HTMLDivElement>(null);
  const [vantaEffect, setVantaEffect] = useState<any>(null);

  useEffect(() => {
    if (!vantaEffect && vantaRef.current) {
      setVantaEffect(
        NET({
          el: vantaRef.current,
          THREE: THREE,
          color: 0x3b82f6,
          backgroundColor: 0x020617,
          points: 12.00,
          maxDistance: 20.00,
          spacing: 16.00,
        })
      );
    }
    return () => {
      if (vantaEffect) vantaEffect.destroy();
    };
  }, [vantaEffect]);

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isTimeLow = timeLeft <= 60;

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const unansweredCount = totalCount - answeredCount;

  const handlePreSubmit = () => {
      if (answeredCount === 0) {
          return toast({ title: 'Validation Warning', description: 'You must answer at least one question before submitting.', variant: 'destructive' });
      }
      setShowSubmitModal(true);
  };

  const enterFullscreen = useCallback(async () => {
    try {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if ((elem as any).webkitRequestFullscreen) {
        await (elem as any).webkitRequestFullscreen();
      } else if ((elem as any).msRequestFullscreen) {
        await (elem as any).msRequestFullscreen();
      }
      setIsFullscreen(true);
      setFullscreenRequested(true);
    } catch (error) {
      console.error('Failed to enter fullscreen:', error);
      toast({
        title: 'Fullscreen Required',
        description: 'Please enable fullscreen to continue the exam.',
        variant: 'destructive',
      });
    }
  }, [toast]);

  const checkFullscreen = useCallback(() => {
    return !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).msFullscreenElement
    );
  }, []);

  useEffect(() => {
    if (!studentDetails || questions.length === 0) {
      navigate('/');
    }
  }, [studentDetails, questions, navigate]);

  useEffect(() => {
    if (studentDetails && questions.length > 0 && !fullscreenRequested) {
      const timer = window.setTimeout(() => {
        enterFullscreen();
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [studentDetails, questions, fullscreenRequested, enterFullscreen]);

  const submitExam = useCallback(
    async (reason: string = 'manual') => {
      if (hasSubmitted || isSubmitting || !studentDetails) return;

      setIsSubmitting(true);
      setHasSubmitted(true);

      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          console.log('Could not exit fullscreen');
        }
      }

      try {
        const normalizedDepartment = studentDetails.department
          .replace(/\s+/g, '')
          .replace('&', '&');

        const normalizedSection =
          studentDetails.section === 'Section A'
            ? 'A'
            : studentDetails.section === 'Section B'
            ? 'B'
            : studentDetails.section;

        const result = await studentAPI.submitExam({
          rollNumber: studentDetails.rollNumber || (studentDetails as any).roll_number || '',
          name: studentDetails.name || (studentDetails as any).fullName || (studentDetails as any).full_name || '',
          department: normalizedDepartment,
          section: normalizedSection,
          year: studentDetails.year,
          semester: studentDetails.semester,
          subject: studentDetails.subject,
          examDate: studentDetails.examDate,
          answers,
          tabSwitched: tabSwitched || reason === 'tab_switch' || reason === 'fullscreen_exit',
        });

        if (!result || result.message === 'Request failed' || result.score === undefined) {
          throw new Error(result?.message || 'Failed to submit exam');
        }

        setExamResult({
          name: studentDetails.name,
          rollNumber: studentDetails.rollNumber,
          department: normalizedDepartment,
          section: normalizedSection,
          score: result.score,
          totalMarks: result.totalMarks,
        });

        navigate('/result');
      } catch (error) {
        setHasSubmitted(false);
        toast({
          title: 'Submission Failed',
          description: error instanceof Error ? error.message : 'Failed to submit exam',
          variant: 'destructive',
        });
        resetExam();
        navigate('/');
      } finally {
        setIsSubmitting(false);
      }
    },
    [studentDetails, answers, tabSwitched, hasSubmitted, isSubmitting, setExamResult, navigate, toast, resetExam]
  );

  useEffect(() => {
    if (timeLeft <= 0) {
      toast({
        title: 'Time Up!',
        description: 'Your exam has been auto-submitted.',
        variant: 'destructive',
      });
      submitExam('timeout');
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timeLeft, submitExam, toast]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !hasSubmitted) {
        setTabSwitched(true);
        submitExam('tab_switch');
      }
    };
    window.addEventListener('blur', handleVisibilityChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('blur', handleVisibilityChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hasSubmitted, submitExam]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = checkFullscreen();
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('msfullscreenchange', handleFullscreenChange);
    };
  }, [checkFullscreen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const allowedKeys = [
        'Tab',
        'Enter',
        'Space',
        ' ',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        '1',
        '2',
        '3',
        '4',
        'a',
        'b',
        'c',
        'd',
        'A',
        'B',
        'C',
        'D',
        'Backspace',
        'Delete',
      ];

      if (e.key.startsWith('F') && e.key.length <= 3) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.shiftKey && !allowedKeys.includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.key === 'PrintScreen') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.key === 'Meta' || e.key === 'OS') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (e.key === 'Insert') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (['Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (!allowedKeys.includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('copy', handleCopy, true);
    document.addEventListener('cut', handleCopy, true);
    document.addEventListener('paste', handleCopy, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('copy', handleCopy, true);
      document.removeEventListener('cut', handleCopy, true);
      document.removeEventListener('paste', handleCopy, true);
    };
  }, [hasSubmitted, submitExam]);

  const handleAnswerSelect = (value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  if (!studentDetails || !currentQuestion) return null;

  if (!isFullscreen && fullscreenRequested) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          px: 2,
        }}
      >
        <Card sx={{ maxWidth: 520, width: '100%', p: 4, textAlign: 'center' }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                bgcolor: 'warning.light',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <WarningIcon sx={{ color: 'warning.dark', fontSize: 32 }} />
            </Box>
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
            Fullscreen Required
          </Typography>
          <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
            You must be in fullscreen mode to take this exam. Exiting fullscreen will automatically submit your exam.
          </Typography>
          <Button
            variant="contained"
            startIcon={<FullscreenIcon />}
            onClick={enterFullscreen}
            fullWidth
          >
            Enter Fullscreen
          </Button>
        </Card>
      </Box>
    );
  }

  return (
    <Box
      ref={examContainerRef}
      sx={{ minHeight: '100vh', bgcolor: 'transparent', userSelect: 'none', position: 'relative' }}
    >
      <div 
        ref={vantaRef} 
        style={{ 
          position: 'fixed', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          zIndex: -1 
        }} 
      />
      <ExamHeader showTimer timeLeft={timeLeft} />

      <Container maxWidth="md" sx={{ py: 6 }}>
        <Stack spacing={3}>
          <Alert
            icon={<AccessTimeIcon />}
            severity={isTimeLow ? 'error' : 'info'}
            sx={{
              borderRadius: '16px',
              bgcolor: (theme) => isTimeLow ? `${theme.palette.error.main}15` : `${theme.palette.primary.main}10`,
              backdropFilter: 'blur(10px)',
              border: '1px solid',
              borderColor: (theme) => isTimeLow ? `${theme.palette.error.main}30` : `${theme.palette.primary.main}30`,
              color: 'text.primary',
              '& .MuiAlert-icon': { color: isTimeLow ? 'error.main' : 'primary.main' }
            }}
            action={
              <Chip
                label={formatTime(timeLeft)}
                sx={{
                  fontWeight: 800,
                  bgcolor: isTimeLow ? 'error.main' : 'primary.main',
                  color: '#fff',
                  px: 1,
                  '& .MuiChip-icon': { color: '#fff' }
                }}
                size="small"
                icon={<AccessTimeIcon />}
              />
            }
          >
            {isTimeLow
              ? 'Less than 1 minute remaining! Your exam will be auto-submitted when time ends.'
              : 'Exam is running in fullscreen mode. Exiting fullscreen will auto-submit your exam.'}
          </Alert>

          <Box
            sx={{
              background: (theme) => theme.palette.mode === 'dark' ? 'rgba(30, 41, 59, 0.5)' : 'rgba(255, 255, 255, 0.8)',
              backdropFilter: 'blur(20px)',
              borderRadius: '32px',
              border: (theme) => `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
              boxShadow: (theme) => theme.palette.mode === 'dark' ? '0 20px 50px rgba(0,0,0,0.3)' : '0 20px 50px rgba(0,0,0,0.1)',
              p: { xs: 3, md: 5 },
              overflow: 'hidden'
            }}
          >
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 5 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                   QUESTION {currentQuestionIndex + 1} <span style={{ opacity: 0.5 }}>/ {questions.length}</span>
                </Typography>
                <Chip 
                  label={studentDetails.subject} 
                  sx={{ 
                    fontWeight: 700, 
                    bgcolor: (theme) => `${theme.palette.primary.main}15`,
                    color: 'primary.main',
                    border: '1px solid',
                    borderColor: (theme) => `${theme.palette.primary.main}30`,
                    px: 1,
                    textTransform: 'uppercase',
                    fontSize: '0.7rem'
                  }} 
                  size="small" 
                />
              </Stack>
  
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', mb: 3 }}>
                  <Typography variant="h4" sx={{ fontWeight: 800, mb: 6, maxWidth: 800, lineHeight: 1.3, color: 'text.primary', letterSpacing: '-0.01em' }}>
                    {currentQuestion.question}
                  </Typography>

                  {currentQuestion.image_url && (
                    <Box sx={{ mb: 4, display: 'flex', justifyContent: 'center' }}>
                      <Box
                        component="img"
                        src={currentQuestion.image_url}
                        alt="Question diagram"
                        sx={{
                          maxHeight: 280,
                          width: 'auto',
                          borderRadius: 2,
                          boxShadow: 2,
                          border: '1px solid',
                          borderColor: 'divider',
                        }}
                      />
                    </Box>
                  )}

                  <Box sx={{ width: '100%', maxWidth: 600, textAlign: 'left' }}>
                      <FormControl component="fieldset" fullWidth>
                        <RadioGroup
                          value={answers[currentQuestion.id] || ''}
                          onChange={(e) => handleAnswerSelect(e.target.value)}
                        >
                  {[
                    { v: 'A', t: currentQuestion.option_a },
                    { v: 'B', t: currentQuestion.option_b },
                    { v: 'C', t: currentQuestion.option_c },
                    { v: 'D', t: currentQuestion.option_d },
                  ].map((o) => (
                    <FormControlLabel
                      key={o.v}
                      value={o.v}
                      control={<Radio sx={{ color: answers[currentQuestion.id] === o.v ? '#fff !important' : 'inherit', '&.Mui-checked': { color: '#fff !important' } }} />}
                      label={
                        <Typography sx={{ 
                          fontWeight: answers[currentQuestion.id] === o.v ? 800 : 500, 
                          ml: 1,
                          color: answers[currentQuestion.id] === o.v ? '#fff !important' : 'text.primary',
                          transition: 'color 0.2s'
                        }}>
                          {o.t}
                        </Typography>
                      }
                      sx={{
                        mb: 2.5,
                        p: 2,
                        borderRadius: '16px',
                        border: '2px solid',
                        borderColor: answers[currentQuestion.id] === o.v ? '#06b6d4' : 'divider',
                        background: answers[currentQuestion.id] === o.v 
                          ? 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%) !important'
                          : 'background.paper',
                        boxShadow: answers[currentQuestion.id] === o.v ? '0 10px 20px -5px rgba(6, 182, 212, 0.4)' : 'none',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        width: '100%',
                        margin: 0,
                        '&:hover': {
                          bgcolor: answers[currentQuestion.id] === o.v ? 'none' : 'action.hover',
                          transform: 'translateY(-3px) scale(1.01)',
                          boxShadow: answers[currentQuestion.id] === o.v ? '0 12px 25px -5px rgba(6, 182, 212, 0.5)' : 2,
                          borderColor: answers[currentQuestion.id] === o.v ? '#22d3ee' : 'primary.light',
                        },
                        '& .MuiFormControlLabel-label': { width: '100%' }
                      }}
                    />
                  ))}
                        </RadioGroup>
                      </FormControl>
                  </Box>
              </Box>

              <Divider sx={{ my: 4 }} />

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
                <Button
                  variant="outlined"
                  startIcon={<ArrowBackIcon />}
                  disabled={currentQuestionIndex === 0}
                  onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
                >
                  Previous
                </Button>

                {isLastQuestion ? (
                  <Button
                    variant="contained"
                    size="large"
                    endIcon={<SendIcon />}
                    onClick={handlePreSubmit}
                    disabled={isSubmitting}
                    sx={{
                      borderRadius: '50px',
                      px: 5,
                      py: 1.8,
                      fontWeight: 900,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      background: 'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
                      boxShadow: '0 10px 25px rgba(16, 185, 129, 0.4)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
                        boxShadow: '0 15px 35px rgba(16, 185, 129, 0.5)',
                        transform: 'translateY(-2px)'
                      },
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  >
                    Submit Exam
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                    sx={{
                      borderRadius: '50px',
                      px: 5,
                      fontWeight: 800,
                      boxShadow: '0 10px 20px rgba(59, 130, 246, 0.3)',
                    }}
                  >
                    Next
                  </Button>
                )}
              </Stack>
          </Box>
        </Stack>
      </Container>

      {/* SUBMISSION VERIFICATION MODAL */}
      <Dialog open={showSubmitModal} onClose={() => setShowSubmitModal(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ borderBottom: 1, borderColor: 'divider', pb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', display: 'flex', alignItems: 'center' }}>
                  <WarningIcon sx={{ mr: 1, color: 'warning.main' }} /> Confirm Submission
              </Typography>
          </DialogTitle>
          <DialogContent sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" sx={{ mb: 3 }}>
                  Are you sure you want to submit the exam?
              </Typography>
              <Box sx={{ display: 'inline-flex', gap: 3, bgcolor: 'background.default', p: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                  <Box>
                      <Typography variant="h4" color="success.main" sx={{ fontWeight: 800 }}>{answeredCount}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>ANSWERED</Typography>
                  </Box>
                  <Divider orientation="vertical" flexItem />
                  <Box>
                      <Typography variant="h4" color={unansweredCount > 0 ? 'error.main' : 'text.disabled'} sx={{ fontWeight: 800 }}>{unansweredCount}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>UNANSWERED</Typography>
                  </Box>
              </Box>
              {unansweredCount > 0 && (
                  <Alert severity="warning" sx={{ mt: 3, textAlign: 'left' }}>
                      You still have questions pending. You can close this to go back and complete them.
                  </Alert>
              )}
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 0 }}>
              <Button variant="outlined" size="large" onClick={() => setShowSubmitModal(false)} disabled={isSubmitting} fullWidth>
                  Cancel & Return
              </Button>
              <Button variant="contained" color="success" size="large" onClick={() => { setShowSubmitModal(false); submitExam('manual'); }} disabled={isSubmitting} fullWidth startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <CheckCircleIcon />}>
                  {isSubmitting ? 'Processing...' : 'Confirm Submit'}
              </Button>
          </DialogActions>
      </Dialog>
    </Box>
  );
}
