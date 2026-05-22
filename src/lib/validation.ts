import { z } from 'zod';

// Roll number pattern: 23251A6601 or 23251A66A1 (A must be capital)
const rollNumberPattern = /^[0-9]{5}[A-Z][0-9]{2}[A-Z0-9][0-9]$/;

export const studentDetailsSchema = z.object({
  rollNumber: z
    .string()
    .min(1, 'Roll number is required')
    .regex(rollNumberPattern, 'Invalid roll number format (e.g., 23251A6601 or 23251A66A1)'),
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters')
    .trim(),
  department: z.string().min(1, 'Department is required'),
  section: z.string().min(1, 'Section is required'),
  year: z.string().min(1, 'Year is required'),
  semester: z.string().min(1, 'Semester is required'),
  subject: z.string().min(1, 'Subject is required'),
  examDate: z.string().min(1, 'Exam date is required'),
});

export const adminLoginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const questionSchema = z.object({
  department: z.string().min(1, 'Department is required'),
  section: z.string().min(1, 'Section is required'),
  year: z.string().min(1, 'Year is required'),
  semester: z.string().min(1, 'Semester is required'),
  subject: z.string().min(1, 'Subject is required'),
  question: z.string().min(1, 'Question is required').max(1000, 'Question too long'),
  optionA: z.string().min(1, 'Option A is required').max(500, 'Option too long'),
  optionB: z.string().min(1, 'Option B is required').max(500, 'Option too long'),
  optionC: z.string().min(1, 'Option C is required').max(500, 'Option too long'),
  optionD: z.string().min(1, 'Option D is required').max(500, 'Option too long'),
  correctOption: z.enum(['A', 'B', 'C', 'D'], { required_error: 'Select correct option' }),
  imageUrl: z.string().optional(), // Optional image/diagram URL
  examDate: z.string().optional(), // Optional exam date YYYY-MM-DD
});

export const examConfigSchema = z.object({
  department: z.string().min(1, 'Department is required'),
  section: z.string().min(1, 'Section is required'),
  year: z.string().min(1, 'Year is required'),
  semester: z.string().min(1, 'Semester is required'),
  subject: z.string().min(1, 'Subject is required'),
  timeLimit: z.coerce.number().min(1, 'Time limit must be at least 1 minute').max(30, 'Time limit cannot exceed 30 minutes'),
  isActive: z.boolean(),
});

export type StudentDetails = z.infer<typeof studentDetailsSchema>;
export type AdminLogin = z.infer<typeof adminLoginSchema>;
export type QuestionForm = z.infer<typeof questionSchema>;
export type ExamConfigForm = z.infer<typeof examConfigSchema>;

export const DEPARTMENTS = [
  {
    label: 'CSE (AI & ML)',
    value: 'CSE(AI&ML)',
  },
  {
    label: 'CSE (Data Science)',
    value: 'CSE(DataScience)',
  }
];

export const SECTIONS = [
  {
    label: 'Section A',
    value: 'A',
  },
  {
    label: 'Section B',
    value: 'B',
  }
];

export const YEARS = [
  { label: '1st Year', value: '1' },
  { label: '2nd Year', value: '2' },
  { label: '3rd Year', value: '3' },
  { label: '4th Year', value: '4' },
];

export const SEMESTERS = [
  { label: 'Sem I', value: '1' },
  { label: 'Sem II', value: '2' },
];
