/**
 * NotificationsConsumer - the heart of the event-driven side of the app.
 * ============================================================================
 * On startup it SUBSCRIBES to the three domain events on RabbitMQ. Whenever one
 * arrives, it creates the appropriate in-app notification(s). The publishing
 * services (Courses, Enrollment) have no idea this code exists - that's the
 * decoupling a message broker buys you.
 *
 * Try it while the app runs: enroll in a course, then watch a notification
 * appear for the author. Open http://localhost:15672 to see the message flow.
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import {
  EventName,
  CoursePublishedEvent,
  LearnerEnrolledEvent,
  QuizCompletedEvent,
} from '../rabbitmq/events';

@Injectable()
export class NotificationsConsumer implements OnModuleInit {
  private readonly logger = new Logger('NotificationsConsumer');

  constructor(
    private readonly notifications: NotificationsService,
    private readonly rabbit: RabbitMQService,
  ) {}

  async onModuleInit() {
    // One durable queue receives all three event types. Because the queue is
    // named and durable, if this service is offline the messages wait for it.
    await this.rabbit.subscribe(
      'notifications.queue',
      [EventName.CoursePublished, EventName.LearnerEnrolled, EventName.QuizCompleted],
      (routingKey, payload) => this.handleEvent(routingKey, payload),
    );
  }

  private async handleEvent(routingKey: string, payload: any) {
    this.logger.log(`Received event "${routingKey}"`);

    switch (routingKey) {
      case EventName.CoursePublished:
        return this.onCoursePublished(payload);
      case EventName.LearnerEnrolled:
        return this.onLearnerEnrolled(payload);
      case EventName.QuizCompleted:
        return this.onQuizCompleted(payload);
      default:
        this.logger.warn(`No handler for "${routingKey}" - ignoring`);
    }
  }

  private async onCoursePublished(e: CoursePublishedEvent) {
    // Tell the author their course is live.
    await this.notifications.create({
      userId: e.authorId,
      type: EventName.CoursePublished,
      title: 'Course published',
      message: `Your course "${e.title}" is now live and visible to learners.`,
      meta: { courseId: e.courseId },
    });
  }

  private async onLearnerEnrolled(e: LearnerEnrolledEvent) {
    // Notify the author someone enrolled...
    await this.notifications.create({
      userId: e.authorId,
      type: EventName.LearnerEnrolled,
      title: 'New enrollment',
      message: `${e.learnerName} enrolled in your course "${e.courseTitle}".`,
      meta: { courseId: e.courseId },
    });
    // ...and confirm to the learner.
    await this.notifications.create({
      userId: e.learnerId,
      type: EventName.LearnerEnrolled,
      title: 'Enrolled',
      message: `You enrolled in "${e.courseTitle}". Happy learning!`,
      meta: { courseId: e.courseId },
    });
  }

  private async onQuizCompleted(e: QuizCompletedEvent) {
    // Let the learner know their result...
    await this.notifications.create({
      userId: e.learnerId,
      type: EventName.QuizCompleted,
      title: e.passed ? 'Quiz passed 🎉' : 'Quiz result',
      message: e.passed
        ? `You passed the "${e.courseTitle}" quiz with ${e.score}%.`
        : `You scored ${e.score}% on the "${e.courseTitle}" quiz. Keep going!`,
      meta: { courseId: e.courseId, score: e.score, passed: e.passed },
    });
    // ...and tell the author about the attempt.
    await this.notifications.create({
      userId: e.authorId,
      type: EventName.QuizCompleted,
      title: 'Quiz attempt',
      message: `${e.learnerName} scored ${e.score}% on your "${e.courseTitle}" quiz.`,
      meta: { courseId: e.courseId, score: e.score, passed: e.passed },
    });
  }
}
