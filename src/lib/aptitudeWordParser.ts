export interface ParsedAptitudeQuestion {
  id: number;
  q: string;
  questionType: 'mcq' | 'fill_blank';
  options: string[];
  correctIndex: number;
  acceptedAnswers: string[];
  imageUrl: string;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

function resolveAnswerLetterIndex(ansText: string, options: string[]): number {
  const clean = String(ansText || '').trim();
  if (!clean) return -1;

  const exactOrDelimitedMatch =
    clean.match(/^(?:option\s*)?\(?([a-d])\)?[).:]*$/i) ||
    clean.match(/^(?:option\s*)?([a-d])[).:-]\s*.+$/i);
  if (exactOrDelimitedMatch) {
    const idx = CHOICE_LETTERS.indexOf(exactOrDelimitedMatch[1].toUpperCase() as (typeof CHOICE_LETTERS)[number]);
    if (idx >= 0 && options[idx]?.trim()) return idx;
  }

  const lowerAns = clean.toLowerCase();
  const textMatchIdx = options.findIndex((opt) => opt.trim().toLowerCase() === lowerAns);
  return textMatchIdx;
}

/**
 * Parses extracted Word document text into Quiz/Aptitude MCQ or Fill-in-the-Blank items.
 * Expected pattern:
 *   Q1. Question text...
 *   A) Option 1
 *   B) Option 2
 *   C) Option 3
 *   D) Option 4
 *   Answer: A (or free-text answer for fill_blank)
 */
export function parseAptitudeWordText(text: string): ParsedAptitudeQuestion[] {
  const lines = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const extracted: ParsedAptitudeQuestion[] = [];
  let currentQ: ParsedAptitudeQuestion | null = null;
  let lastOption = '';

  const finalizeQuestion = (qObj: ParsedAptitudeQuestion) => {
    const trimmedOptions = qObj.options.map((o) => String(o || '').trim());
    const hasAnyOption = trimmedOptions.some((o) => o.length > 0);

    if (!hasAnyOption || qObj.questionType === 'fill_blank') {
      qObj.questionType = 'fill_blank';
      qObj.options = [];
    } else {
      // Drop trailing empty options when 2 or 3 options were provided
      let lastNonEmpty = trimmedOptions.length - 1;
      while (lastNonEmpty >= 0 && !trimmedOptions[lastNonEmpty]) {
        lastNonEmpty--;
      }
      const compactOptions = trimmedOptions.slice(0, Math.max(2, lastNonEmpty + 1));
      qObj.options = compactOptions;
      if (qObj.correctIndex < 0 || qObj.correctIndex >= compactOptions.length) {
        qObj.correctIndex = 0;
      }
    }
    extracted.push(qObj);
  };

  lines.forEach((line, idx) => {
    if (/^(Q\d+[\.\):]|\d+Q[\.\):]|\d+[\.\)])\s*/i.test(line)) {
      if (currentQ) {
        finalizeQuestion(currentQ);
      }
      currentQ = {
        id: Date.now() + idx + Math.random(),
        q: line.replace(/^(Q\d+[\.\):]|\d+Q[\.\):]|\d+[\.\)])\s*/i, '').trim(),
        questionType: 'mcq',
        options: ['', '', '', ''],
        correctIndex: 0,
        acceptedAnswers: [],
        imageUrl: '',
      };
      lastOption = '';
    } else if (currentQ && /^[A-Da-d][\.\):\s]/i.test(line)) {
      const choice = line[0].toUpperCase();
      const content = line.replace(/^[A-Da-d][\.\):\s]\s*/i, '').trim();
      const optIdx = CHOICE_LETTERS.indexOf(choice as (typeof CHOICE_LETTERS)[number]);
      if (optIdx >= 0) {
        currentQ.options[optIdx] = content;
        lastOption = choice;
      }
    } else if (currentQ && /^(Answer|Ans|Correct)\s*[:=]\s*(.+)/i.test(line)) {
      const match = line.match(/^(Answer|Ans|Correct)\s*[:=]\s*(.+)/i);
      if (match) {
        const ansText = match[2].trim();
        const hasOptions = currentQ.options.some((o) => o && o.trim().length > 0);
        const letterIdx = hasOptions ? resolveAnswerLetterIndex(ansText, currentQ.options) : -1;

        if (letterIdx >= 0 && hasOptions) {
          currentQ.questionType = 'mcq';
          currentQ.correctIndex = letterIdx;
        } else if (/^[A-D]$/i.test(ansText) && hasOptions) {
          currentQ.questionType = 'mcq';
          currentQ.correctIndex = CHOICE_LETTERS.indexOf(ansText.toUpperCase() as (typeof CHOICE_LETTERS)[number]);
        } else {
          currentQ.questionType = 'fill_blank';
          currentQ.options = [];
          currentQ.acceptedAnswers = ansText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
      lastOption = '';
    } else if (currentQ && !lastOption) {
      currentQ.q += (currentQ.q ? ' ' : '') + line;
    } else if (currentQ && lastOption) {
      const optIdx = CHOICE_LETTERS.indexOf(lastOption as (typeof CHOICE_LETTERS)[number]);
      if (optIdx >= 0) {
        currentQ.options[optIdx] += (currentQ.options[optIdx] ? ' ' : '') + line;
      }
    }
  });

  if (currentQ) {
    finalizeQuestion(currentQ);
  }

  return extracted;
}
