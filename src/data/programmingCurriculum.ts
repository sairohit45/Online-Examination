import { C_TOPICS, CPP_TOPICS, type TopicLesson } from './programmingCurriculumC';
import { JAVA_TOPICS } from './programmingCurriculumJava';
import { PYTHON_TOPICS } from './programmingCurriculumPython';

export type { TopicLesson };

export interface ProgrammingTrack {
  id: 'c' | 'cpp' | 'java' | 'python';
  subjectSlug: string;
  label: string;
  shortLabel: string;
  tagline: string;
  topicCount: number;
  topics: TopicLesson[];
}

export const PROGRAMMING_TRACKS: ProgrammingTrack[] = [
  {
    id: 'c',
    subjectSlug: 'c-programming',
    label: 'C Programming',
    shortLabel: 'C (12 Topics)',
    tagline: 'Memory-first procedural mastery from variables and pointers to structs, heap allocation, and file I/O.',
    topicCount: C_TOPICS.length,
    topics: C_TOPICS,
  },
  {
    id: 'cpp',
    subjectSlug: 'cpp-programming',
    label: 'C++ Programming',
    shortLabel: 'C++ (13 Topics)',
    tagline: 'Modern object-oriented design, templates, exceptions, and full STL container & algorithm fluency.',
    topicCount: CPP_TOPICS.length,
    topics: CPP_TOPICS,
  },
  {
    id: 'java',
    subjectSlug: 'java-programming',
    label: 'Java Programming',
    shortLabel: 'Java (17 Topics)',
    tagline: 'JVM internals, OOP, interfaces, collections, concurrency, file streams, JDBC, and coding interviews.',
    topicCount: JAVA_TOPICS.length,
    topics: JAVA_TOPICS,
  },
  {
    id: 'python',
    subjectSlug: 'python-programming',
    label: 'Python Programming',
    shortLabel: 'Python (18 Topics)',
    tagline: 'Expressive collections, functions, OOP, modules, NumPy, Pandas, and Machine Learning foundations.',
    topicCount: PYTHON_TOPICS.length,
    topics: PYTHON_TOPICS,
  },
];
