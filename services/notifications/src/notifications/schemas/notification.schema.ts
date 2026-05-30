import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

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
export class Notification {
  // The user this notification is FOR (the recipient).
  @Prop({ required: true, index: true })
  userId: string;

  // A short category, e.g. 'course.published', useful for icons in the UI.
  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ default: false })
  read: boolean;

  // Free-form extra data (e.g. { courseId }) so the UI can link somewhere.
  @Prop({ type: Object, default: {} })
  meta: Record<string, unknown>;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
