/**
 * The Course document and its embedded sub-documents (Lesson, QuizQuestion).
 * ============================================================================
 * We EMBED lessons and quiz questions inside the course document rather than
 * storing them in separate collections. This is a classic MongoDB modelling
 * choice: because a lesson only ever belongs to one course and we almost always
 * load them together, embedding keeps everything in a single fast read.
 * (In a relational DB you would use separate tables + JOINs.)
 */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CourseStatus = 'draft' | 'published';
export type CourseDocument = HydratedDocument<Course>;

// --- A single lesson inside a course ---------------------------------------
@Schema({ _id: true })
export class Lesson {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true })
  content: string; // lesson body (plain text / markdown)

  @Prop({ required: true, default: 0 })
  order: number; // display order within the course
}
export const LessonSchema = SchemaFactory.createForClass(Lesson);

// --- A single quiz question inside a course --------------------------------
@Schema({ _id: true })
export class QuizQuestion {
  @Prop({ required: true, trim: true })
  text: string;

  @Prop({ type: [String], required: true })
  options: string[];

  // The index (0-based) of the correct option. THIS MUST NEVER BE SENT TO
  // LEARNERS - see CoursesService.toLearnerView().
  @Prop({ required: true })
  correctIndex: number;
}
export const QuizQuestionSchema = SchemaFactory.createForClass(QuizQuestion);

// --- The course itself ------------------------------------------------------
@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class Course {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, trim: true })
  description: string;

  @Prop({ trim: true, default: 'General' })
  category: string;

  @Prop({ enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' })
  level: string;

  // Who created it. We store the id (for authorization) AND the name (so we can
  // display "by Jane" without calling the auth service on every read).
  // Storing a copy of data you need from another service is called
  // "denormalization" and is common in microservices.
  @Prop({ required: true, index: true })
  authorId: string;

  @Prop({ required: true })
  authorName: string;

  @Prop({ enum: ['draft', 'published'], default: 'draft', index: true })
  status: CourseStatus;

  @Prop({ type: [LessonSchema], default: [] })
  lessons: Types.DocumentArray<Lesson>;

  @Prop({ type: [QuizQuestionSchema], default: [] })
  questions: Types.DocumentArray<QuizQuestion>;

  // Percentage needed to pass the quiz.
  @Prop({ default: 70, min: 0, max: 100 })
  passingScore: number;

  @Prop()
  publishedAt?: Date;
}

export const CourseSchema = SchemaFactory.createForClass(Course);
