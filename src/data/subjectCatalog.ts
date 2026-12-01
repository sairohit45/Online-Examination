import { SUBJECTS_CATALOG_PART_1, type SubjectPageData } from './subjectsCatalogPart1';
import { SUBJECTS_CATALOG_PART_2 } from './subjectsCatalogPart2';

export type { SubjectPageData, SubjectPracticeQuestion } from './subjectsCatalogPart1';

export const SUBJECT_PAGES: SubjectPageData[] = [
  ...SUBJECTS_CATALOG_PART_1,
  ...SUBJECTS_CATALOG_PART_2,
];

export function getSubjectPageById(subjectId?: string): SubjectPageData | undefined {
  if (!subjectId) return undefined;
  return SUBJECT_PAGES.find((s) => s.id === subjectId || s.slug === subjectId);
}

export function getNextSubjectPage(subject: SubjectPageData): SubjectPageData | undefined {
  return getSubjectPageById(subject.nextSubjectId);
}
