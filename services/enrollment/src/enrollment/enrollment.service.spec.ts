/**
 * Unit tests for the EnrollmentService quiz GRADING logic.
 * ============================================================================
 * Grading is business-critical (and security-relevant: the answer key must stay
 * on the server). We mock the Courses client to return a known answer key, then
 * check the score is computed correctly for various submissions.
 *
 * Run:  npm --workspace services/enrollment run test
 */
import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { EnrollmentService } from './enrollment.service';
import { CoursesClient } from './courses.client';
import { Enrollment } from './schemas/enrollment.schema';
import { QuizAttempt } from './schemas/quiz-attempt.schema';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';

// A fake course with a known answer key: correct answers are [1, 0, 2].
const FAKE_COURSE = {
  id: 'course-1',
  title: 'Test Course',
  authorId: 'author-1',
  status: 'published',
  passingScore: 70,
  lessons: [],
  questions: [
    { _id: 'q1', text: 'Q1', options: ['a', 'b'], correctIndex: 1 },
    { _id: 'q2', text: 'Q2', options: ['a', 'b'], correctIndex: 0 },
    { _id: 'q3', text: 'Q3', options: ['a', 'b', 'c'], correctIndex: 2 },
  ],
};

describe('EnrollmentService - quiz grading', () => {
  let service: EnrollmentService;
  let savedEnrollment: any;

  beforeEach(async () => {
    // A fake enrollment document that records save() calls.
    savedEnrollment = {
      courseTitle: 'Test Course',
      authorId: 'author-1',
      learnerName: 'Leo',
      bestScore: 0,
      quizPassed: false,
      save: jest.fn().mockResolvedValue(true),
    };

    const enrollmentModel = {
      findOne: jest.fn().mockReturnValue({ exec: () => Promise.resolve(savedEnrollment) }),
    };
    const attemptModel = {
      create: jest.fn().mockResolvedValue({ id: 'attempt-1' }),
    };
    const coursesClient = { getCourse: jest.fn().mockResolvedValue(FAKE_COURSE) };
    const rabbit = { publish: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        EnrollmentService,
        { provide: getModelToken(Enrollment.name), useValue: enrollmentModel },
        { provide: getModelToken(QuizAttempt.name), useValue: attemptModel },
        { provide: CoursesClient, useValue: coursesClient },
        { provide: RabbitMQService, useValue: rabbit },
      ],
    }).compile();

    service = moduleRef.get(EnrollmentService);
  });

  const user = { userId: 'learner-1', role: 'learner', name: 'Leo' };

  it('scores a perfect submission as 100% and passed', async () => {
    const result = await service.submitQuiz('course-1', [1, 0, 2], user as any);
    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.correctCount).toBe(3);
  });

  it('scores a partial submission correctly (2/3 = 67%, below the 70% pass mark)', async () => {
    const result = await service.submitQuiz('course-1', [1, 0, 0], user as any);
    expect(result.score).toBe(67);
    expect(result.passed).toBe(false);
    expect(result.correctCount).toBe(2);
  });

  it('treats missing answers as wrong', async () => {
    // Only one answer provided; the other two are undefined -> wrong.
    const result = await service.submitQuiz('course-1', [1], user as any);
    expect(result.correctCount).toBe(1);
    expect(result.score).toBe(33);
  });

  it('records the best score on the enrollment', async () => {
    await service.submitQuiz('course-1', [1, 0, 2], user as any);
    expect(savedEnrollment.bestScore).toBe(100);
    expect(savedEnrollment.quizPassed).toBe(true);
    expect(savedEnrollment.save).toHaveBeenCalled();
  });
});
