/**
 * Unit tests for the Courses authorization + data-shaping logic.
 * ============================================================================
 * Two security properties we MUST guarantee:
 *   1. Only the owner (or an admin) can edit a course (prevents IDOR).
 *   2. Learners never receive the quiz answer key (prevents cheating / data
 *      exposure).
 *
 * Run:  npm --workspace services/courses run test
 */
import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ForbiddenException } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { Course } from './schemas/course.schema';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';

// A valid 24-hex-char Mongo ObjectId string. The service calls
// Types.ObjectId.isValid(id) and 404s on anything that isn't a real ObjectId,
// so our fake id must look like a real one.
const VALID_ID = '507f1f77bcf86cd799439011';

function makeCourse(overrides: any = {}) {
  return {
    id: VALID_ID,
    title: 'Test',
    authorId: 'author-1',
    status: 'published',
    lessons: [],
    questions: [{ id: 'q1', text: 'Q1', options: ['a', 'b'], correctIndex: 1 }],
    toJSON: function () {
      return {
        id: this.id,
        title: this.title,
        authorId: this.authorId,
        status: this.status,
        questions: this.questions.map((q: any) => ({ ...q })),
      };
    },
    save: jest.fn(),
    ...overrides,
  };
}

describe('CoursesService - authorization & data shaping', () => {
  let service: CoursesService;
  let courseModel: any;

  beforeEach(async () => {
    courseModel = {
      findById: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CoursesService,
        { provide: getModelToken(Course.name), useValue: courseModel },
        { provide: RabbitMQService, useValue: { publish: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(CoursesService);
  });

  const owner = { userId: 'author-1', role: 'author', name: 'Alex' };
  const otherAuthor = { userId: 'author-2', role: 'author', name: 'Mia' };
  const admin = { userId: 'admin-1', role: 'admin', name: 'Ada' };
  const learner = { userId: 'learner-1', role: 'learner', name: 'Leo' };

  it('lets the owner edit their course', async () => {
    const course = makeCourse();
    courseModel.findById.mockReturnValue({ exec: () => Promise.resolve(course) });

    await expect(
      service.update(VALID_ID, { title: 'Updated' }, owner as any),
    ).resolves.toBeDefined();
  });

  it('blocks a different author from editing (prevents IDOR)', async () => {
    const course = makeCourse();
    courseModel.findById.mockReturnValue({ exec: () => Promise.resolve(course) });

    await expect(
      service.update(VALID_ID, { title: 'Hacked' }, otherAuthor as any),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('lets an admin edit any course', async () => {
    const course = makeCourse();
    courseModel.findById.mockReturnValue({ exec: () => Promise.resolve(course) });

    await expect(
      service.update(VALID_ID, { title: 'Admin edit' }, admin as any),
    ).resolves.toBeDefined();
  });

  it('hides quiz answers from a learner viewing the course', async () => {
    const course = makeCourse();
    courseModel.findById.mockReturnValue({ exec: () => Promise.resolve(course) });

    const result: any = await service.findOne(VALID_ID, learner as any);

    // The learner view must NOT contain correctIndex on any question.
    expect(result.questions[0].correctIndex).toBeUndefined();
    expect(result.questions[0].text).toBe('Q1'); // but the question itself is there
  });

  it('shows quiz answers to the owner (for editing)', async () => {
    const course = makeCourse();
    courseModel.findById.mockReturnValue({ exec: () => Promise.resolve(course) });

    const result: any = await service.findOne(VALID_ID, owner as any);

    expect(result.questions[0].correctIndex).toBe(1);
  });
});
