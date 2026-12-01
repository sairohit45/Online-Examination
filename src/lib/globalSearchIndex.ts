import { LEARNING_ARTICLES } from '@/data/learningContent';
import { SUBJECT_PAGES } from '@/data/subjectCatalog';
import { PROGRAMMING_TRACKS } from '@/data/programmingCurriculum';
import { RESOURCE_GUIDES } from '@/data/subjectsData';
import { DAILY_CHALLENGES, PUBLIC_MCQ_BANK, type DifficultyLevel } from '@/data/interactivePracticeData';

export type SearchCategory =
  | 'All'
  | 'Articles'
  | 'Subjects'
  | 'Programming Topics'
  | 'MCQ Practice'
  | 'Coding Challenges'
  | 'Interview Q&A'
  | 'Study Resources';

export interface SearchIndexItem {
  id: string;
  title: string;
  description: string;
  category: Exclude<SearchCategory, 'All'>;
  subjectId?: string;
  difficulty?: DifficultyLevel;
  to: string;
  keywords: string;
}

const RECENT_KEY = 'gnits_recent_searches_v1';

export const SEARCH_CATEGORIES: readonly SearchCategory[] = [
  'All',
  'Articles',
  'Subjects',
  'Programming Topics',
  'MCQ Practice',
  'Coding Challenges',
  'Interview Q&A',
  'Study Resources',
];

export const SEARCH_SUGGESTIONS: readonly string[] = [
  'Pointers',
  'STL Vector',
  'SQL Normalization',
  'Deadlocks',
  'Sliding Window',
  'Python Dictionaries',
  'Polymorphism',
  'Machine Learning',
];

function buildCatalog(): SearchIndexItem[] {
  const items: SearchIndexItem[] = [];

  for (const art of LEARNING_ARTICLES) {
    items.push({
      id: `art-${art.slug}`,
      title: art.title,
      description: art.meaningAndIntro,
      category: 'Articles',
      subjectId: art.subjectId,
      to: `/learn/${art.slug}`,
      keywords: `${art.category} ${art.importantConcepts.map((c) => c.name).join(' ')} ${art.codeExample.language}`,
    });
  }

  for (const subj of SUBJECT_PAGES) {
    items.push({
      id: `subj-${subj.id}`,
      title: subj.title,
      description: subj.introduction,
      category: 'Subjects',
      subjectId: subj.id,
      to: `/subjects/${subj.slug}`,
      keywords: `${subj.track} ${subj.syllabus.flatMap((u) => u.topics).join(' ')}`,
    });

    subj.interviewQuestions.forEach((iq, idx) => {
      items.push({
        id: `int-${subj.id}-${idx}`,
        title: iq.question,
        description: iq.answer,
        category: 'Interview Q&A',
        subjectId: subj.id,
        to: `/interview-preparation`,
        keywords: `${subj.title} ${subj.track} interview`,
      });
    });
  }

  for (const track of PROGRAMMING_TRACKS) {
    for (const topic of track.topics) {
      items.push({
        id: `prog-${track.id}-${topic.id}`,
        title: `${track.label}: ${topic.title}`,
        description: topic.summary,
        category: 'Programming Topics',
        subjectId: track.subjectSlug,
        to: `/programming?lang=${track.id}`,
        keywords: `${track.label} ${topic.keyPoints.join(' ')} ${topic.explanation}`,
      });
    }
  }

  for (const mcq of PUBLIC_MCQ_BANK) {
    items.push({
      id: mcq.id,
      title: `${mcq.subjectLabel}: ${mcq.topic}`,
      description: mcq.question,
      category: 'MCQ Practice',
      subjectId: mcq.subjectId,
      difficulty: mcq.difficulty,
      to: `/mcq-practice?subject=${mcq.subjectId}`,
      keywords: `${mcq.subjectLabel} ${mcq.topic} ${mcq.difficulty}`,
    });
  }

  for (const ch of DAILY_CHALLENGES) {
    items.push({
      id: ch.id,
      title: ch.title,
      description: ch.description,
      category: 'Coding Challenges',
      difficulty: ch.difficulty,
      to: `/playground?challenge=${ch.id}`,
      keywords: `${ch.topic} ${ch.difficulty} coding playground`,
    });
  }

  for (const guide of RESOURCE_GUIDES) {
    items.push({
      id: `res-${guide.id}`,
      title: guide.title,
      description: guide.description,
      category: 'Study Resources',
      to: '/resources',
      keywords: `${guide.category} ${guide.checklist.join(' ')}`,
    });
  }

  return items;
}

export const GLOBAL_SEARCH_ITEMS: SearchIndexItem[] = buildCatalog();

export function searchCatalog(opts: {
  query: string;
  category?: SearchCategory;
  difficulty?: DifficultyLevel | 'All';
  subjectId?: string;
}): SearchIndexItem[] {
  const q = opts.query.trim().toLowerCase();
  const cat = opts.category || 'All';
  const diff = opts.difficulty || 'All';
  const subj = opts.subjectId || 'ALL';

  return GLOBAL_SEARCH_ITEMS.filter((item) => {
    if (cat !== 'All' && item.category !== cat) return false;
    if (diff !== 'All' && item.difficulty && item.difficulty !== diff) return false;
    if (diff !== 'All' && !item.difficulty) return false;
    if (subj !== 'ALL' && item.subjectId !== subj) return false;
    if (!q) return true;
    const haystack = `${item.title} ${item.description} ${item.keywords} ${item.category}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (clean.length < 2) return getRecentSearches();
  const next = [clean, ...getRecentSearches().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // Ignore storage access errors.
  }
}
