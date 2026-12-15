export function toMonacoLanguage(lang?: string): string {
  const v = String(lang || '').trim().toLowerCase();
  if (v === 'js' || v === 'javascript' || v === 'node') return 'javascript';
  if (v === 'py' || v === 'python' || v === 'python3') return 'python';
  if (v === 'c++' || v === 'cpp') return 'cpp';
  if (v === 'c' || v === 'data_structures_c' || v === 'data structures using c') return 'c';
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
  language?: string;
  status?: string;
  score?: number | string;
  passed_test_cases?: number;
  total_test_cases?: number;
  is_aptitude?: boolean;
  question_type?: string;
  question_title?: string;
  assigned_questions_count?: number;
  assigned_coding_count?: number;
  assigned_aptitude_count?: number;
  assigned_coding_question_ids?: number[];
  assigned_aptitude_question_ids?: number[];
  tab_switched?: boolean | number;
  created_at?: string;
  [key: string]: any;
}

export interface QuestionTestCaseSummary {
  questionId: number;
  passed: number;
  total: number;
  title?: string;
}

export interface CodingExamSummary {
  representative: RawCodingSubmission;
  submissionIds: number[];
  rollNumber: string;
  name: string;
  department: string;
  section: string;
  subject: string;
  examId: string;
  passedCount: number;
  totalQuestions: number;
  executionCompletedCount: number;
  codingPassedCount: number;
  totalCodingQuestions: number;
  firstCodingTestCases: QuestionTestCaseSummary | null;
  secondCodingTestCases: QuestionTestCaseSummary | null;
  aptitudeCorrectCount: number;
  aptitudeAttemptedCount: number;
  totalAptitudeQuestions: number;
  programmingLanguage: string;
  attemptCount: number;
  tabSwitched: number;
  submittedAt: string;
}

function isAptitudeRawSubmission(sub: RawCodingSubmission): boolean {
  if (sub.is_aptitude) return true;
  if (String(sub.language || '').trim().toLowerCase() === 'aptitude') return true;
  return false;
}

/**
 * Consolidates raw `code_submissions` rows per `(roll_number, exam_id)` and computes
 * question-based scores (`passedCount / totalQuestions`, e.g., `2/2` or `1/2`),
 * along with coding Q1/Q2 test-case counts and aptitude scores.
 */
export function summarizeCodingExamSubmissions(
  submissions: RawCodingSubmission[],
): CodingExamSummary[] {
  const groupedMap = new Map<
    string,
    {
      representative: RawCodingSubmission;
      submissionIds: number[];
      rollNumber: string;
      name: string;
      department: string;
      section: string;
      subject: string;
      examId: string;
      assignedCount: number;
      assignedCodingCount: number;
      assignedAptitudeCount: number;
      assignedCodingIds: number[];
      scoresByQuestion: Map<number, { score: number; passed: boolean; isApt: boolean; passedTC: number; totalTC: number; language: string; title?: string }>;
      codingLanguages: Set<string>;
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
    const isApt = isAptitudeRawSubmission(sub);
    const passedTC = Number(sub.passed_test_cases) || 0;
    const totalTC = Number(sub.total_test_cases) || 0;
    const langClean = String(sub.language || '').trim().toUpperCase();

    const assigned = Number(sub.assigned_questions_count) || 0;
    const assignedCoding = Number(sub.assigned_coding_count) || 0;
    const assignedApt = Number(sub.assigned_aptitude_count) || 0;
    const assignedCodingIds = Array.isArray(sub.assigned_coding_question_ids)
      ? sub.assigned_coding_question_ids.map(Number).filter((n) => Number.isFinite(n) && n > 0)
      : [];

    const existing = groupedMap.get(key);
    if (!existing) {
      const langSet = new Set<string>();
      if (!isApt && langClean && langClean !== 'APTITUDE') langSet.add(langClean);
      groupedMap.set(key, {
        representative: sub,
        submissionIds: [sub.id],
        rollNumber: roll,
        name: sub.student_name || 'Student',
        department: sub.department || 'ALL',
        section: sub.section || 'ALL',
        subject: sub.question_subject || sub.subject || 'Coding Assessment',
        examId: sub.exam_id || '',
        assignedCount: assigned,
        assignedCodingCount: assignedCoding,
        assignedAptitudeCount: assignedApt,
        assignedCodingIds,
        scoresByQuestion: new Map([[
          sub.question_id,
          { score: curScore, passed: curPassed, isApt, passedTC, totalTC, language: langClean, title: sub.question_title },
        ]]),
        codingLanguages: langSet,
        tabSwitched: sub.tab_switched ? 1 : 0,
        submittedAt: sub.created_at || '',
        attemptCount: 1,
      });
    } else {
      existing.submissionIds.push(sub.id);
      existing.attemptCount += 1;
      existing.assignedCount = Math.max(existing.assignedCount, assigned);
      existing.assignedCodingCount = Math.max(existing.assignedCodingCount, assignedCoding);
      existing.assignedAptitudeCount = Math.max(existing.assignedAptitudeCount, assignedApt);
      if (existing.assignedCodingIds.length === 0 && assignedCodingIds.length > 0) {
        existing.assignedCodingIds = assignedCodingIds;
      }
      if (!isApt && langClean && langClean !== 'APTITUDE') {
        existing.codingLanguages.add(langClean);
      }
      if (sub.tab_switched) existing.tabSwitched = 1;
      if (sub.created_at && (!existing.submittedAt || sub.created_at > existing.submittedAt)) {
        existing.submittedAt = sub.created_at;
      }

      const prev = existing.scoresByQuestion.get(sub.question_id);
      if (!prev || curScore > prev.score || (curPassed && !prev.passed)) {
        existing.scoresByQuestion.set(sub.question_id, {
          score: curScore,
          passed: curPassed,
          isApt,
          passedTC,
          totalTC,
          language: langClean,
          title: sub.question_title || prev?.title,
        });
      }
    }
  }

  return Array.from(groupedMap.values()).map((g) => {
    let passedCount = 0;
    let codingPassedCount = 0;
    let aptitudeCorrectCount = 0;
    const codingEntries: Array<[number, { score: number; passed: boolean; passedTC: number; totalTC: number; title?: string }]> = [];
    const aptitudeEntries: Array<[number, { score: number; passed: boolean }]> = [];

    g.scoresByQuestion.forEach((entry, qId) => {
      if (entry.passed) passedCount += 1;
      if (entry.isApt) {
        aptitudeEntries.push([qId, entry]);
        if (entry.passed) aptitudeCorrectCount += 1;
      } else {
        codingEntries.push([qId, entry]);
        if (entry.passed) codingPassedCount += 1;
      }
    });

    const totalQuestions = Math.max(g.assignedCount, g.scoresByQuestion.size, 1);
    const totalCodingQuestions = Math.max(g.assignedCodingCount, codingEntries.length);
    const totalAptitudeQuestions = Math.max(g.assignedAptitudeCount, aptitudeEntries.length);

    codingEntries.sort((a, b) => a[0] - b[0]);
    const codingById = new Map(codingEntries);

    const resolveCodingSlot = (slotIndex: number): QuestionTestCaseSummary | null => {
      if (g.assignedCodingIds.length > slotIndex) {
        const targetQId = g.assignedCodingIds[slotIndex];
        const hit = codingById.get(targetQId);
        return hit ? { questionId: targetQId, passed: hit.passedTC, total: hit.totalTC, title: hit.title } : null;
      }
      const entry = codingEntries[slotIndex];
      return entry ? { questionId: entry[0], passed: entry[1].passedTC, total: entry[1].totalTC, title: entry[1].title } : null;
    };

    const programmingLanguage = g.codingLanguages.size > 0
      ? Array.from(g.codingLanguages).join(', ')
      : aptitudeEntries.length > 0
        ? 'APTITUDE'
        : String(g.representative.language || '-').toUpperCase();

    return {
      representative: g.representative,
      submissionIds: g.submissionIds,
      rollNumber: g.rollNumber,
      name: g.name,
      department: g.department,
      section: g.section,
      subject: g.subject,
      examId: g.examId,
      passedCount,
      totalQuestions,
      executionCompletedCount: codingEntries.length,
      codingPassedCount,
      totalCodingQuestions,
      firstCodingTestCases: resolveCodingSlot(0),
      secondCodingTestCases: resolveCodingSlot(1),
      aptitudeCorrectCount,
      aptitudeAttemptedCount: aptitudeEntries.length,
      totalAptitudeQuestions,
      programmingLanguage,
      attemptCount: g.attemptCount,
      tabSwitched: g.tabSwitched,
      submittedAt: g.submittedAt,
    };
  });
}
