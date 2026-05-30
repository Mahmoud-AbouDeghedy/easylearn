/**
 * NotificationsService - storing and reading in-app notifications.
 *
 * Note how every read/update is scoped to a userId: a user can only ever see or
 * modify THEIR OWN notifications. That object-level check is applied in the
 * query itself (findOne({ _id, userId })), which is the safest way - the DB
 * simply won't return someone else's row.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';

interface CreateNotificationData {
  userId: string;
  type: string;
  title: string;
  message: string;
  meta?: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  create(data: CreateNotificationData) {
    return this.notificationModel.create({ ...data, read: false });
  }

  async findForUser(userId: string) {
    const items = await this.notificationModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .exec();
    return items.map((n) => n.toJSON());
  }

  async unreadCount(userId: string) {
    const count = await this.notificationModel.countDocuments({ userId, read: false }).exec();
    return { count };
  }

  async markRead(id: string, userId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Notification not found');
    }
    // Scoping the query by userId means a user cannot mark someone else's
    // notification as read - the filter just won't match.
    const updated = await this.notificationModel
      .findOneAndUpdate({ _id: id, userId }, { read: true }, { new: true })
      .exec();
    if (!updated) {
      throw new NotFoundException('Notification not found');
    }
    return updated.toJSON();
  }

  async markAllRead(userId: string) {
    const result = await this.notificationModel
      .updateMany({ userId, read: false }, { read: true })
      .exec();
    return { updated: result.modifiedCount };
  }
}
