import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Send } from 'lucide-react';
import { assistantAPI } from '@/lib/assistant-api';
import { useLookupData, LookupOption } from '@/hooks/use-lookup-data';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { useThemeContext } from '@/context/ThemeContext';
import { getSurfaceTokens } from '@/theme/designTokens';

interface StudentFeedbackFormProps {
  title?: string;
  subtitle?: string;
}

function withSelectedOption(options: LookupOption[], selected: string): LookupOption[] {
  if (!selected || options.some((opt) => opt.value === selected)) {
    return options;
  }
  return [...options, { label: selected, value: selected }];
}

export default function StudentFeedbackForm({
  title = 'Submit Student Feedback',
  subtitle = 'Share your feedback directly with the GNITS IT Admin team.',
}: StudentFeedbackFormProps) {
  const { mode } = useThemeContext();
  const tokens = getSurfaceTokens(mode);
  const { student } = useStudentAuth();
  const { departments, years, sections } = useLookupData(true);

  const [rollNumber, setRollNumber] = useState('');
  const [studentName, setStudentName] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [section, setSection] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slowRequest, setSlowRequest] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const prefilledRef = useRef(false);

  useEffect(() => {
    if (!student || student.isMaster || prefilledRef.current) return;
    prefilledRef.current = true;
    setRollNumber((prev) => prev || student.rollNumber || student.roll_number || '');
    setStudentName((prev) => prev || student.fullName || student.full_name || '');
    setDepartment((prev) => prev || student.department || '');
    setYear((prev) => prev || student.year || '');
    setSection((prev) => prev || student.section || '');
  }, [student]);

  const departmentOptions = useMemo(
    () => withSelectedOption(departments, department),
    [departments, department],
  );
  const yearOptions = useMemo(() => withSelectedOption(years, year), [years, year]);
  const sectionOptions = useMemo(() => withSelectedOption(sections, section), [sections, section]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedRoll = rollNumber.trim();
    const trimmedName = studentName.trim();
    const trimmedDept = department.trim();
    const trimmedYear = year.trim();
    const trimmedSection = section.trim();
    const trimmedMessage = message.trim();

    if (trimmedRoll.length < 3) {
      setStatus({ type: 'error', text: 'Please enter a valid roll number (at least 3 characters).' });
      return;
    }
    if (trimmedName.length < 2) {
      setStatus({ type: 'error', text: 'Please enter your student name (at least 2 characters).' });
      return;
    }
    if (!trimmedDept) {
      setStatus({ type: 'error', text: 'Please select your department.' });
      return;
    }
    if (!trimmedYear) {
      setStatus({ type: 'error', text: 'Please select your year.' });
      return;
    }
    if (!trimmedSection) {
      setStatus({ type: 'error', text: 'Please select your section.' });
      return;
    }
    if (trimmedMessage.length < 5) {
      setStatus({ type: 'error', text: 'Please enter your feedback message (at least 5 characters).' });
      return;
    }

    setSubmitting(true);
    setSlowRequest(false);
    setStatus(null);
    const slowTimer = setTimeout(() => setSlowRequest(true), 4000);

    try {
      const res = await assistantAPI.submitStudentFeedback({
        rollNumber: trimmedRoll,
        studentName: trimmedName,
        department: trimmedDept,
        year: trimmedYear,
        section: trimmedSection,
        message: trimmedMessage,
      });

      if (res.error) {
        setStatus({ type: 'error', text: res.message || 'Unable to submit feedback right now.' });
        return;
      }

      setStatus({
        type: 'success',
        text: res.message || 'Thank you! Your feedback has been submitted to IT Admin.',
      });
      setMessage('');
      if (!student || student.isMaster) {
        setRollNumber('');
        setStudentName('');
        setDepartment('');
        setYear('');
        setSection('');
      }
    } catch {
      setStatus({ type: 'error', text: 'Failed to submit feedback. Please try again.' });
    } finally {
      clearTimeout(slowTimer);
      setSlowRequest(false);
      setSubmitting(false);
    }
  };

  return (
    <Paper sx={{ ...tokens.cardSx, p: { xs: 2.5, md: 3.5 } }}>
      <Typography variant="h6" fontWeight={800} sx={{ mb: 0.75, color: tokens.textPrimary }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: tokens.textSecondary, mb: 2.5 }}>
        {subtitle}
      </Typography>

      {status && (
        <Alert severity={status.type} sx={{ mb: 2.25 }} onClose={() => setStatus(null)}>
          {status.text}
        </Alert>
      )}

      {slowRequest && submitting && (
        <Alert severity="info" sx={{ mb: 2.25 }}>
          Connecting to backend server — please wait a few seconds...
        </Alert>
      )}

      <Stack component="form" onSubmit={handleSubmit} noValidate spacing={2}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              required
              size="small"
              label="Roll Number"
              placeholder="e.g. 23251A6601"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              required
              size="small"
              label="Student Name"
              placeholder="Enter student name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              select
              fullWidth
              required
              size="small"
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              {departmentOptions.map((dept) => (
                <MenuItem key={dept.value} value={dept.value}>
                  {dept.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              select
              fullWidth
              required
              size="small"
              label="Year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {yearOptions.map((yr) => (
                <MenuItem key={yr.value} value={yr.value}>
                  {yr.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              select
              fullWidth
              required
              size="small"
              label="Section"
              value={section}
              onChange={(e) => setSection(e.target.value)}
            >
              {sectionOptions.map((sec) => (
                <MenuItem key={sec.value} value={sec.value}>
                  {sec.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>

        <TextField
          fullWidth
          required
          multiline
          rows={4}
          label="Your Message"
          placeholder="Write your feedback, suggestions, or issues here..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <Send size={16} />}
          sx={{ fontWeight: 700, alignSelf: { xs: 'stretch', sm: 'flex-start' }, px: 3.5 }}
        >
          {submitting ? 'Submitting...' : 'Submit Feedback'}
        </Button>
      </Stack>
    </Paper>
  );
}
