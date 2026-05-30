/**
 * EnrollmentService - learners enrolling, tracking progress, and taking quizzes.
 *
 * Three things worth understanding here:
 *   1. Enrolling and finishing a quiz PUBLISH events (RabbitMQ) so the
 *      Notifications service can react.
 *   2. Grading calls the Courses service (CoursesClient) to get the answer key -
 *      the answers never travel to the browser.
 *   3. We compute progress from the real course, so it stays correct even if the
 *      author adds lessons later.
 */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Enrollment, EnrollmentDocument } from './schemas/enrollment.schema';
import { QuizAttempt, QuizAttemptDocument } from './schemas/quiz-attempt.schema';
import { CoursesClient } from './courses.client';
import { CurrentUserData } from '../common/decorators/current-user.decorator';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { EventName, LearnerEnrolledEvent, QuizCompletedEvent } from '../rabbitmq/events';

@Injectable()
export class EnrollmentService {
  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(QuizAttempt.name)
    private readonly attemptModel: Model<QuizAttemptDocument>,
    private readonly coursesClient: CoursesClient,
    private readonly rabbit: RabbitMQService,
  ) {}

  // --- Enroll ---------------------------------------------------------------
  async enroll(courseId: string, user: CurrentUserData) {
    // Idempotent: if already enrolled, just return the existing enrollment.
    const existing = await this.enrollmentModel
      .findOne({ courseId, learnerId: user.userId })
      .exec();
    if (existing) {
      return existing.toJSON();
    }

    const course = await this.coursesClient.getCourse(courseId);
    if (course.status !== 'published') {
      throw new BadRequestException('You can only enroll in a published course');
    }

    let enrollment: EnrollmentDocument;
    try {
      enrollment = await this.enrollmentModel.create({
        courseId,
        courseTitle: course.title,
        learnerId: user.userId,
        learnerName: user.name ?? 'A learner',
        authorId: course.authorId,
        totalLessons: course.lessons.length,
        completedLessonIds: [],
        progressPercent: 0,
      });
    } catch (err: any) {
      // Two requests racing can both pass the check above; the unique index then
      // rejects the second with code 11000. Recover by returning the winner.
      if (err?.code === 11000) {
        const winner = await this.enrollmentModel
          .findOne({ courseId, learnerId: user.userId })
          .exec();
        if (winner) return winner.toJSON();
      }
      throw err;
    }

    // Tell the world (-> Notifications service notifies the author).
    const event: LearnerEnrolledEvent = {
      courseId,
      courseTitle: course.title,
      learnerId: user.userId,
      learnerName: enrollment.learnerName,
      authorId: course.authorId,
    };
    await this.rabbit.publish(EventName.LearnerEnrolled, event);

    return enrollment.toJSON();
  }

  // --- Read -----------------------------------------------------------------
  async findMine(user: CurrentUserData) {
    const enrollments = await this.enrollmentModel
      .find({ learnerId: user.userId })
      .sort({ updatedAt: -1 })
      .exec();
    return enrollments.map((e) => e.toJSON());
  }

  async findForCourse(courseId: string, user: CurrentUserData) {
    const enrollment = await this.getEnrollmentOrThrow(courseId, user.userId);
    return enrollment.toJSON();
  }

  // --- Progress -------------------------------------------------------------
  async completeLesson(courseId: string, lessonId: string, user: CurrentUserData) {
    const enrollment = await this.getEnrollmentOrThrow(courseId, user.userId);
    const course = await this.coursesClient.getCourse(courseId);

    // Make sure the lesson actually belongs to this course.
    const lessonExists = course.lessons.some((l) => l._id === lessonId);
    if (!lessonExists) {
      throw new NotFoundException('Lesson not found in this course');
    }

    // Add to the set of completed lessons (no duplicates).
    if (!enrollment.completedLessonIds.includes(lessonId)) {
      enrollment.completedLessonIds.push(lessonId);
    }

    enrollment.totalLessons = course.lessons.length;
    enrollment.progressPercent =
      course.lessons.length === 0
        ? 0
        : Math.round((enrollment.completedLessonIds.length / course.lessons.length) * 100);

    if (enrollment.progressPercent >= 100) {
      enrollment.status = 'completed';
    }

    await enrollment.save();
    return enrollment.toJSON();
  }

  // --- Quiz -----------------------------------------------------------------
  async submitQuiz(courseId: string, answers: number[], user: CurrentUserData) {
    const enrollment = await this.getEnrollmentOrThrow(courseId, user.userId);
    const course = await this.coursesClient.getCourse(courseId);

    if (course.questions.length === 0) {
      throw new BadRequestException('This course has no quiz');
    }

    // Grade it. A missing/extra answer simply counts as wrong.
    let correctCount = 0;
    course.questions.forEach((question, index) => {
      if (answers[index] === question.correctIndex) {
        correctCount += 1;
      }
    });
    const total = course.questions.length;
    const score = Math.round((correctCount / total) * 100);
    const passed = score >= (course.passingScore ?? 70);

    // Record the attempt.
    const attempt = await this.attemptModel.create({
      courseId,
      learnerId: user.userId,
      answers,
      score,
      passed,
      totalQuestions: total,
      correctCount,
    });

    // Update the enrollment's best score / passed flag.
    if (score > enrollment.bestScore) {
      enrollment.bestScore = score;
    }
    if (passed) {
      enrollment.quizPassed = true;
    }
    await enrollment.save();

    // Announce it (-> Notifications notifies learner + author).
    const event: QuizCompletedEvent = {
      courseId,
      courseTitle: enrollment.courseTitle,
      learnerId: user.userId,
      learnerName: enrollment.learnerName,
      authorId: enrollment.authorId,
      score,
      passed,
    };
    await this.rabbit.publish(EventName.QuizCompleted, event);

    return {
      score,
      passed,
      correctCount,
      totalQuestions: total,
      attemptId: attempt.id,
    };
  }

  async getAttempts(courseId: string, user: CurrentUserData) {
    const attempts = await this.attemptModel
      .find({ courseId, learnerId: user.userId })
      .sort({ createdAt: -1 })
      .exec();
    return attempts.map((a) => a.toJSON());
  }

  // --- Helper ---------------------------------------------------------------
  private async getEnrollmentOrThrow(courseId: string, learnerId: string) {
    const enrollment = await this.enrollmentModel
      .findOne({ courseId, learnerId })
      .exec();
    if (!enrollment) {
      throw new NotFoundException('You are not enrolled in this course');
    }
    return enrollment;
  }
}
