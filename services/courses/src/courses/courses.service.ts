/**
 * CoursesService - all course business logic and database access.
 *
 * Watch for three recurring ideas as you read:
 *   1. AUTHORIZATION: assertCanEdit() makes sure only the owner (or an admin)
 *      can change a course - "object-level" authorization.
 *   2. DATA SHAPING: toLearnerView() removes the quiz answers before a course is
 *      sent to a learner. Never rely on the frontend to hide secrets.
 *   3. EVENTS: when a course is published we publish a RabbitMQ event so other
 *      services (e.g. Notifications) can react, without us calling them.
 */
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from './schemas/course.schema';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import { SetQuizDto } from './dto/set-quiz.dto';
import { CurrentUserData } from '../common/decorators/current-user.decorator';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { EventName, CoursePublishedEvent } from '../rabbitmq/events';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly rabbit: RabbitMQService,
  ) {}

  // --- Create ---------------------------------------------------------------
  async create(dto: CreateCourseDto, user: CurrentUserData) {
    const course = await this.courseModel.create({
      ...dto,
      authorId: user.userId,
      authorName: user.name ?? 'Unknown author',
      status: 'draft',
    });
    return course.toJSON();
  }

  // --- List -----------------------------------------------------------------
  /**
   * Learners/admins see all PUBLISHED courses. Authors additionally see their
   * own drafts. With ?mine=true an author lists only their own courses.
   */
  async findAll(user: CurrentUserData, mine: boolean) {
    let filter: Record<string, unknown>;
    if (mine) {
      filter = { authorId: user.userId };
    } else if (user.role === 'admin') {
      filter = {};
    } else {
      filter = { $or: [{ status: 'published' }, { authorId: user.userId }] };
    }

    const courses = await this.courseModel.find(filter).sort({ createdAt: -1 }).exec();
    // In a list we only need a summary; and learners must not see answers.
    return courses.map((c) => this.toSummary(c, user));
  }

  // --- Read one -------------------------------------------------------------
  async findOne(id: string, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    const isOwnerOrAdmin = this.isOwnerOrAdmin(course, user);

    // A draft is only visible to its owner/admin. Use 404 (not 403) so we don't
    // even reveal that a hidden course with this id exists.
    if (course.status !== 'published' && !isOwnerOrAdmin) {
      throw new NotFoundException('Course not found');
    }

    // Owner/admin get the full course (with answers, for editing). Everyone else
    // gets the learner-safe view.
    return isOwnerOrAdmin ? course.toJSON() : this.toLearnerView(course);
  }

  /**
   * INTERNAL ONLY. Returns the full course including quiz answers + passingScore.
   * Used by the Enrollment service to grade a submission. Never exposed publicly.
   */
  async findFullForGrading(id: string) {
    const course = await this.getOrThrow(id);
    return course.toJSON();
  }

  // --- Update basic fields --------------------------------------------------
  async update(id: string, dto: UpdateCourseDto, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);
    Object.assign(course, dto);
    await course.save();
    return course.toJSON();
  }

  // --- Delete ---------------------------------------------------------------
  async remove(id: string, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);
    await course.deleteOne();
    return { deleted: true, id };
  }

  // --- Lessons --------------------------------------------------------------
  async addLesson(id: string, dto: CreateLessonDto, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);
    course.lessons.push({
      title: dto.title,
      content: dto.content,
      order: dto.order ?? course.lessons.length,
    } as any);
    await course.save();
    return course.toJSON();
  }

  async updateLesson(id: string, lessonId: string, dto: UpdateLessonDto, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);
    const lesson = course.lessons.id(lessonId);
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    Object.assign(lesson, dto);
    await course.save();
    return course.toJSON();
  }

  async removeLesson(id: string, lessonId: string, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);
    const lesson = course.lessons.id(lessonId);
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    lesson.deleteOne();
    await course.save();
    return course.toJSON();
  }

  // --- Quiz -----------------------------------------------------------------
  async setQuiz(id: string, dto: SetQuizDto, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);

    // Defensive check the validators can't express: the correct answer index
    // must actually point at a real option.
    for (const q of dto.questions) {
      if (q.correctIndex >= q.options.length) {
        throw new BadRequestException(
          `Question "${q.text}" has correctIndex out of range`,
        );
      }
    }

    course.questions.splice(0, course.questions.length); // clear
    for (const q of dto.questions) {
      course.questions.push(q as any);
    }
    await course.save();
    return course.toJSON();
  }

  // --- Publish (emits an event) --------------------------------------------
  async publish(id: string, user: CurrentUserData) {
    const course = await this.getOrThrow(id);
    this.assertCanEdit(course, user);

    if (course.lessons.length === 0) {
      throw new BadRequestException('Add at least one lesson before publishing');
    }

    course.status = 'published';
    course.publishedAt = new Date();
    await course.save();

    // Announce it. The Notifications service will turn this into a notification.
    const event: CoursePublishedEvent = {
      courseId: course.id,
      title: course.title,
      authorId: course.authorId,
      authorName: course.authorName,
    };
    await this.rabbit.publish(EventName.CoursePublished, event);

    return course.toJSON();
  }

  // ==========================================================================
  // Helpers
  // ==========================================================================

  private async getOrThrow(id: string): Promise<CourseDocument> {
    // Guard against invalid ObjectId strings -> clean 404 instead of a 500.
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Course not found');
    }
    const course = await this.courseModel.findById(id).exec();
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  private isOwnerOrAdmin(course: CourseDocument, user: CurrentUserData): boolean {
    return user.role === 'admin' || course.authorId === user.userId;
  }

  private assertCanEdit(course: CourseDocument, user: CurrentUserData): void {
    if (!this.isOwnerOrAdmin(course, user)) {
      throw new ForbiddenException('You can only edit your own courses');
    }
  }

  /** A course as a learner should see it: NO quiz answers. */
  private toLearnerView(course: CourseDocument) {
    const json = course.toJSON() as any;
    json.questions = (json.questions ?? []).map((q: any) => ({
      id: q.id ?? q._id,
      text: q.text,
      options: q.options,
      // correctIndex intentionally omitted
    }));
    return json;
  }

  /** A short version for list views. */
  private toSummary(course: CourseDocument, user: CurrentUserData) {
    return {
      id: course.id,
      title: course.title,
      description: course.description,
      category: course.category,
      level: course.level,
      authorId: course.authorId,
      authorName: course.authorName,
      status: course.status,
      lessonCount: course.lessons.length,
      questionCount: course.questions.length,
      isOwner: course.authorId === user.userId,
      createdAt: (course as any).createdAt,
      publishedAt: course.publishedAt,
    };
  }
}
