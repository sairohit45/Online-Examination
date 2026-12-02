import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useStudentAuth } from '@/context/StudentAuthContext';
import { learningAPI } from '@/lib/learning-api';

export interface McqHistoryEntry {
  id: string;
  subject: string;
  difficulty: string;
  score: number;
  total: number;
  recordedAt: string;
}

export interface LearningProgressState {
  bookmarkedArticles: string[];
  completedArticles: string[];
  completedSubjects: string[];
  completedTopics: string[];
  solvedChallenges: string[];
  mcqHistory: McqHistoryEntry[];
  lastVisited: { path: string; label: string } | null;
}

export interface DbProgressMetrics {
  subjectsStarted: number;
  topicsRead: number;
  topicsPracticed: number;
  topicsAssessed: number;
  topicsMastered: number;
  mcqAttemptsCount: number;
  mcqAccuracyPct: number;
  codingSolvedCount: number;
}

const DEFAULT_PROGRESS: LearningProgressState = {
  bookmarkedArticles: [],
  completedArticles: [],
  completedSubjects: [],
  completedTopics: [],
  solvedChallenges: [],
  mcqHistory: [],
  lastVisited: null,
};

interface LearningProgressContextType {
  progress: LearningProgressState;
  dbMetrics: DbProgressMetrics | null;
  refreshDbProgress: () => Promise<void>;
  toggleBookmarkArticle: (slug: string) => void;
  toggleCompleteArticle: (slug: string) => void;
  toggleCompleteSubject: (subjectId: string) => void;
  toggleCompleteTopic: (topicKey: string) => void;
  markChallengeSolved: (challengeId: string) => void;
  recordMcqAttempt: (entry: Omit<McqHistoryEntry, 'id' | 'recordedAt'>) => void;
  setLastVisited: (path: string, label: string) => void;
  clearProgress: () => void;
}

const LearningProgressContext = createContext<LearningProgressContextType | undefined>(undefined);

function getStorageKey(rollNumber?: string | null): string {
  const clean = String(rollNumber || '').trim().toUpperCase();
  return clean ? `gnits_learning_progress_${clean}` : 'gnits_learning_progress_guest';
}

function readProgress(key: string): LearningProgressState {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      bookmarkedArticles: Array.isArray(parsed?.bookmarkedArticles) ? parsed.bookmarkedArticles : [],
      completedArticles: Array.isArray(parsed?.completedArticles) ? parsed.completedArticles : [],
      completedSubjects: Array.isArray(parsed?.completedSubjects) ? parsed.completedSubjects : [],
      completedTopics: Array.isArray(parsed?.completedTopics) ? parsed.completedTopics : [],
      solvedChallenges: Array.isArray(parsed?.solvedChallenges) ? parsed.solvedChallenges : [],
      mcqHistory: Array.isArray(parsed?.mcqHistory) ? parsed.mcqHistory : [],
      lastVisited: parsed?.lastVisited?.path ? parsed.lastVisited : null,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function toggleListItem(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function LearningProgressProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, student } = useStudentAuth();
  const storageKey = getStorageKey(isAuthenticated ? student?.rollNumber || student?.roll_number : null);

  const [progress, setProgress] = useState<LearningProgressState>(() => readProgress(storageKey));
  const [dbMetrics, setDbMetrics] = useState<DbProgressMetrics | null>(null);

  const refreshDbProgress = useCallback(async () => {
    if (!isAuthenticated || !localStorage.getItem('studentToken')) {
      setDbMetrics(null);
      return;
    }
    try {
      const res = await learningAPI.getDashboard();
      if (!res?.error && res?.metrics) {
        setDbMetrics(res.metrics);
      }
    } catch {
      // Offline / transient network errors degrade silently to local state
    }
  }, [isAuthenticated]);

  useEffect(() => {
    setProgress(readProgress(storageKey));
    refreshDbProgress();
  }, [storageKey, refreshDbProgress]);

  const update = useCallback(
    (updater: (prev: LearningProgressState) => LearningProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors in restricted browsing modes.
        }
        return next;
      });
    },
    [storageKey]
  );

  const toggleBookmarkArticle = useCallback(
    (slug: string) => {
      update((p) => ({ ...p, bookmarkedArticles: toggleListItem(p.bookmarkedArticles, slug) }));
    },
    [update]
  );

  const toggleCompleteArticle = useCallback(
    (slug: string) => {
      update((p) => ({ ...p, completedArticles: toggleListItem(p.completedArticles, slug) }));
    },
    [update]
  );

  const toggleCompleteSubject = useCallback(
    (subjectId: string) => {
      update((p) => ({ ...p, completedSubjects: toggleListItem(p.completedSubjects, subjectId) }));
    },
    [update]
  );

  const toggleCompleteTopic = useCallback(
    (topicKey: string) => {
      update((p) => ({ ...p, completedTopics: toggleListItem(p.completedTopics, topicKey) }));
    },
    [update]
  );

  const markChallengeSolved = useCallback(
    (challengeId: string) => {
      update((p) =>
        p.solvedChallenges.includes(challengeId)
          ? p
          : { ...p, solvedChallenges: [...p.solvedChallenges, challengeId] }
      );
    },
    [update]
  );

  const recordMcqAttempt = useCallback(
    (entry: Omit<McqHistoryEntry, 'id' | 'recordedAt'>) => {
      update((p) => ({
        ...p,
        mcqHistory: [
          {
            ...entry,
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            recordedAt: new Date().toISOString(),
          },
          ...p.mcqHistory,
        ].slice(0, 20),
      }));
    },
    [update]
  );

  const setLastVisited = useCallback(
    (path: string, label: string) => {
      update((p) => {
        if (p.lastVisited?.path === path && p.lastVisited?.label === label) return p;
        return { ...p, lastVisited: { path, label } };
      });
    },
    [update]
  );

  const clearProgress = useCallback(() => {
    update(() => DEFAULT_PROGRESS);
  }, [update]);

  return (
    <LearningProgressContext.Provider
      value={{
        progress,
        dbMetrics,
        refreshDbProgress,
        toggleBookmarkArticle,
        toggleCompleteArticle,
        toggleCompleteSubject,
        toggleCompleteTopic,
        markChallengeSolved,
        recordMcqAttempt,
        setLastVisited,
        clearProgress,
      }}
    >
      {children}
    </LearningProgressContext.Provider>
  );
}

export function useLearningProgress() {
  const ctx = useContext(LearningProgressContext);
  if (!ctx) {
    throw new Error('useLearningProgress must be used within LearningProgressProvider');
  }
  return ctx;
}
