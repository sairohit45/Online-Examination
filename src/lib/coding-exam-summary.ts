export function toMonacoLanguage(lang?: string): string {
  const v = String(lang || '').trim().toLowerCase();
  if (v === 'js' || v === 'javascript' || v === 'node') return 'javascript';
  if (v === 'py' || v === 'python' || v === 'python3') return 'python';
  if (v === 'c++' || v === 'cpp') return 'cpp';
  if (v === 'c') return 'c';
  if (v === 'java') return 'java';
  return v || 'plaintext';
}

export interface RawCodingSubmission {
  id: number;
  student_id?: string | number;
  roll_number?: string;
  student_name?: string;
  department?: string;
  section?: string;
  question_id: number;
  question_subject?: string;
  subject?: string;
  exam_id?: string | null;
  status?: string;
  score?: number | string;
  assigned_questions_count?: number;
  tab_switched?: boolean | number;
  created_at?: string;
  [key: string]: any;
}

export interface CodingExamSummary {
  representative: RawCodingSubmission;
  rollNumber: string;
  name: string;
  department: string;
  section: string;
  subject: string;
  examId: string;
  passedCount: number;
  totalQuestions: number;
  attemptCount: number;
  tabSwitched: number;
  submittedAt: string;
}

/**
 * Consolidates raw `code_submissions` rows per `(roll_number, exam_id)` and computes
 * question-based scores (`passedCount / totalQuestions`, e.g., `2/2` or `1/2`).
 */
export function summarizeCodingExamSubmissions(
  submissions: RawCodingSubmission[],
): CodingExamSummary[] {
  const groupedMap = new Map<
    string,
    {
      representative: RawCodingSubmission;
      rollNumber: string;
      name: string;
      department: string;
      section: string;
      subject: string;
      examId: string;
      assignedCount: number;
      scoresByQuestion: Map<number, { score: number; passed: boolean }>;
      tabSwitched: number;
      submittedAt: string;
      attemptCount: number;
    }
  >();

  for (const sub of submissions) {
    const roll = sub.roll_number || String(sub.student_id || '');
    const examKey = sub.exam_id || 'practice';
    const key = `${roll}_${examKey}`;
    const curScore = Number(sub.score) || 0;
    const curPassed = curScore >= 100 || String(sub.status || '').trim() === 'Accepted';
    const assigned = Number(sub.assigned_questions_count) || 0;

    const existing = groupedMap.get(key);
    if (!existing) {
      groupedMap.set(key, {
        representative: sub,
        rollNumber: roll,
        name: sub.student_name || 'Student',
        department: sub.department || 'ALL',
        section: sub.section || 'ALL',
        subject: sub.question_subject || sub.subject || 'Coding Assessment',
        examId: sub.exam_id || '',
        assignedCount: assigned,
        scoresByQuestion: new Map([[sub.question_id, { score: curScore, passed: curPassed }]]),
        tabSwitched: sub.tab_switched ? 1 : 0,
        submittedAt: sub.created_at || '',
        attemptCount: 1,
      });
    } else {
      existing.attemptCount += 1;
      existing.assignedCount = Math.max(existing.assignedCount, assigned);
      if (sub.tab_switched) existing.tabSwitched = 1;
      if (sub.created_at && (!existing.submittedAt || sub.created_at > existing.submittedAt)) {
        existing.submittedAt = sub.created_at;
      }

      const prev = existing.scoresByQuestion.get(sub.question_id);
      if (!prev || curScore > prev.score || (curPassed && !prev.passed)) {
        existing.scoresByQuestion.set(sub.question_id, { score: curScore, passed: curPassed });
      }
    }
  }

  return Array.from(groupedMap.values()).map((g) => {
    let passedCount = 0;
    g.scoresByQuestion.forEach((entry) => {
      if (entry.passed) passedCount += 1;
    });
    const totalQuestions = Math.max(g.assignedCount, g.scoresByQuestion.size, 1);

    return {
      representative: g.representative,
      rollNumber: g.rollNumber,
      name: g.name,
      department: g.department,
      section: g.section,
      subject: g.subject,
      examId: g.examId,
      passedCount,
      totalQuestions,
      attemptCount: g.attemptCount,
      tabSwitched: g.tabSwitched,
      submittedAt: g.submittedAt,
    };
  });
}
