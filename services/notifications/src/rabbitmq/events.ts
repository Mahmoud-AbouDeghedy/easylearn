/**
 * Event contracts - shared "language" services speak over RabbitMQ.
 * (Copied into each service so they agree on the contract.)
 */
export const EXCHANGE = 'easylearn.events';

export const EventName = {
  CoursePublished: 'course.published',
  LearnerEnrolled: 'learner.enrolled',
  QuizCompleted: 'quiz.completed',
} as const;

export interface CoursePublishedEvent {
  courseId: string;
  title: string;
  authorId: string;
  authorName: string;
}

export interface LearnerEnrolledEvent {
  courseId: string;
  courseTitle: string;
  learnerId: string;
  learnerName: string;
  authorId: string;
}

export interface QuizCompletedEvent {
  courseId: string;
  courseTitle: string;
  learnerId: string;
  learnerName: string;
  authorId: string;
  score: number;
  passed: boolean;
}
