import { ARTICLES_PART_1 } from './articlesPart1';
import { ARTICLES_PART_2 } from './articlesPart2';

export interface ArticleConcept {
  name: string;
  description: string;
}

export interface ArticleFaq {
  question: string;
  answer: string;
}

export interface LearningArticle {
  slug: string;
  title: string;
  category: string;
  subjectId: string;
  readingTime: string;
  meaningAndIntro: string;
  detailedExplanation: string;
  importantConcepts: ArticleConcept[];
  practicalExample: string;
  codeExample: {
    language: string;
    code: string;
    sampleOutput: string;
    outputExplanation: string;
  };
  realWorldApplications: string[];
  commonMistakes: string[];
  faqs: ArticleFaq[];
  keyTakeaways: string[];
  relatedSlugs: string[];
}

export const LEARNING_ARTICLES: LearningArticle[] = [
  ...ARTICLES_PART_1,
  ...ARTICLES_PART_2,
];

export function getArticleBySlug(slug?: string): LearningArticle | undefined {
  if (!slug) return undefined;
  return LEARNING_ARTICLES.find((a) => a.slug === slug);
}

export function getRelatedArticles(article: LearningArticle): LearningArticle[] {
  return article.relatedSlugs
    .map((slug) => getArticleBySlug(slug))
    .filter((a): a is LearningArticle => Boolean(a));
}
