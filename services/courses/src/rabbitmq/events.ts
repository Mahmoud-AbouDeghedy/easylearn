/**
 * Event contracts - the shared "language" services speak over RabbitMQ.
 * ============================================================================
 * These are DOMAIN EVENTS: a statement that something happened, in the past
 * tense ("course.published", "learner.enrolled"). A service that does something
 * important publishes an event and moves on; it does not know or care who
 * listens. Other services subscribe to the events they care about.
 *
 * This decoupling is the whole point of using a message broker:
 *   - The Enrollment service does not call the Notifications service directly.
 *   - It just announces "learner.enrolled" and forgets about it.
 *   - If Notifications is down, RabbitMQ holds the message until it is back.
 *
 * (This same file is copied into each service so they agree on the contract.
 *  In a larger codebase you would publish it as a shared npm package.)
 */

// The single "topic exchange" all events flow through. A topic exchange routes
// messages to queues based on the routing key pattern (e.g. "course.*").
export const EXCHANGE = 'easylearn.events';

// The routing keys (event names).
export const EventName = {
  CoursePublished: 'course.published',
  LearnerEnrolled: 'learner.enrolled',
  QuizCompleted: 'quiz.completed',
} as const;

// The payload shapes. Keep them small and self-contained: an event should carry
// everything a consumer needs so it does not have to call back to the publisher.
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
  score: number; // 0..100
  passed: boolean;
}
