/**
 * The User document - how a user is stored in MongoDB.
 *
 * With @nestjs/mongoose you describe the shape with a class + decorators, and
 * Nest builds the Mongoose schema for you. Each @Prop is a field/column.
 */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// The three kinds of user in EasyLearn.
export type UserRole = 'learner' | 'author' | 'admin';

// "HydratedDocument" = a User plus Mongoose's helpers (.save(), ._id, etc.)
export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true, // auto-adds createdAt / updatedAt
  toJSON: {
    virtuals: true,
    // This transform runs every time a user is converted to JSON (i.e. sent in
    // an HTTP response). It is our safety net so we NEVER leak the password hash
    // and we expose a friendly "id" instead of Mongo's "_id".
    transform: (_doc, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash; // <-- critical: the hash must never leave the server
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  // We store a one-way bcrypt HASH, never the real password. Even we (and an
  // attacker who steals the DB) cannot read the original password back.
  @Prop({ required: true })
  passwordHash: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, enum: ['learner', 'author', 'admin'], default: 'learner' })
  role: UserRole;
}

export const UserSchema = SchemaFactory.createForClass(User);
