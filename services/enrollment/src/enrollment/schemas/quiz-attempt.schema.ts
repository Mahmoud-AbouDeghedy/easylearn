/**
 * QuizAttempt document - one row per quiz submission. We keep every attempt
 * (a learner may retry) so we can show history and compute a best score.
 */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type QuizAttemptDocument = HydratedDocument<QuizAttempt>;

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
export class QuizAttempt {
  @Prop({ required: true, index: true })
  courseId: string;

  @Prop({ required: true, index: true })
  learnerId: string;

  // The option index the learner chose for each question, in order.
  @Prop({ type: [Number], default: [] })
  answers: number[];

  @Prop({ required: true })
  score: number; // 0..100

  @Prop({ required: true })
  passed: boolean;

  @Prop({ required: true })
  totalQuestions: number;

  @Prop({ required: true })
  correctCount: number;
}

export const QuizAttemptSchema = SchemaFactory.createForClass(QuizAttempt);
