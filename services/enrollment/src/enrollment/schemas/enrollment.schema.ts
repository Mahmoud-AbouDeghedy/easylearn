/**
 * Enrollment document - one per (learner, course) pair.
 *
 * Notice we copy courseTitle / authorId from the Courses service at enroll time
 * (denormalization). The Enrollment service never reaches into the Courses
 * database directly - services own their own data.
 */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type EnrollmentDocument = HydratedDocument<Enrollment>;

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
export class Enrollment {
  @Prop({ required: true, index: true })
  courseId: string;

  @Prop({ required: true })
  courseTitle: string;

  @Prop({ required: true, index: true })
  learnerId: string;

  @Prop({ required: true })
  learnerName: string;

  @Prop({ required: true })
  authorId: string;

  @Prop({ type: [String], default: [] })
  completedLessonIds: string[];

  @Prop({ default: 0 })
  totalLessons: number;

  @Prop({ default: 0, min: 0, max: 100 })
  progressPercent: number;

  @Prop({ default: false })
  quizPassed: boolean;

  @Prop({ default: 0, min: 0, max: 100 })
  bestScore: number;

  @Prop({ enum: ['active', 'completed'], default: 'active' })
  status: string;
}

export const EnrollmentSchema = SchemaFactory.createForClass(Enrollment);

// A learner can only enroll in a given course ONCE. This unique compound index
// enforces it at the database level (the strongest place to enforce it).
EnrollmentSchema.index({ courseId: 1, learnerId: 1 }, { unique: true });
