/**
 * UsersService - all database access for users lives here.
 *
 * Keeping DB queries in a service (not in the controller) is the standard
 * layering: controllers handle HTTP, services handle business logic + data.
 */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument, UserRole } from './schemas/user.schema';

interface CreateUserData {
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  findByEmail(email: string) {
    return this.userModel.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  findById(id: string) {
    return this.userModel.findById(id).exec();
  }

  create(data: CreateUserData) {
    return this.userModel.create(data);
  }

  findAll() {
    return this.userModel.find().sort({ createdAt: -1 }).exec();
  }
}
