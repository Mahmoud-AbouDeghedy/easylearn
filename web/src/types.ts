// Shared TypeScript types describing what the API returns. Keeping them in one
// place means the editor autocompletes API data everywhere and catches typos.

export type UserRole = 'learner' | 'author' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Lesson {
  id?: string;
  _id?: string;
  title: string;
  content: string;
  order: number;
}

export interface Question {
  id?: string;
  _id?: string;
  text: string;
  options: string[];
  correctIndex?: number; // only present for the owner/admin (never for learners)
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  level: string;
  authorId: string;
  authorName: string;
  status: 'draft' | 'published';
  lessons: Lesson[];
  questions: Question[];
  passingScore: number;
  createdAt?: string;
  publishedAt?: string;
}

export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  category: string;
  level: string;
  authorId: string;
  authorName: string;
  status: 'draft' | 'published';
  lessonCount: number;
  questionCount: number;
  isOwner: boolean;
  createdAt?: string;
  publishedAt?: string;
}

export interface Enrollment {
  id: string;
  courseId: string;
  courseTitle: string;
  learnerId: string;
  learnerName: string;
  authorId: string;
  completedLessonIds: string[];
  totalLessons: number;
  progressPercent: number;
  quizPassed: boolean;
  bestScore: number;
  status: 'active' | 'completed';
  createdAt?: string;
}

export interface QuizResult {
  score: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  attemptId: string;
}

export interface QuizAttempt {
  id: string;
  courseId: string;
  learnerId: string;
  answers: number[];
  score: number;
  passed: boolean;
  totalQuestions: number;
  correctCount: number;
  createdAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  meta?: Record<string, unknown>;
  createdAt?: string;
}
