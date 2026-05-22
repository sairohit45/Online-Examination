import React, { createContext, useContext, useState, ReactNode } from 'react';
import { StudentDetails } from '@/lib/validation';
import { Question } from '@/lib/api';

interface ExamResult {
  name: string;
  rollNumber: string;
  department: string;
  section: string;
  score: number;
  totalMarks: number;
}

interface ExamContextType {
  studentDetails: StudentDetails | null;
  setStudentDetails: (details: StudentDetails | null) => void;
  questions: Question[];
  setQuestions: (questions: Question[]) => void;
  timeLimit: number; // in minutes
  setTimeLimit: (minutes: number) => void;
  examResult: ExamResult | null;
  setExamResult: (result: ExamResult | null) => void;
  resetExam: () => void;
}

const ExamContext = createContext<ExamContextType | undefined>(undefined);

export function ExamProvider({ children }: { children: ReactNode }) {
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [timeLimit, setTimeLimit] = useState<number>(5); // default 5 minutes
  const [examResult, setExamResult] = useState<ExamResult | null>(null);

  const resetExam = () => {
    setStudentDetails(null);
    setQuestions([]);
    setTimeLimit(5);
    setExamResult(null);
  };

  return (
    <ExamContext.Provider
      value={{
        studentDetails,
        setStudentDetails,
        questions,
        setQuestions,
        timeLimit,
        setTimeLimit,
        examResult,
        setExamResult,
        resetExam,
      }}
    >
      {children}
    </ExamContext.Provider>
  );
}

export function useExam() {
  const context = useContext(ExamContext);
  if (context === undefined) {
    throw new Error('useExam must be used within an ExamProvider');
  }
  return context;
}
