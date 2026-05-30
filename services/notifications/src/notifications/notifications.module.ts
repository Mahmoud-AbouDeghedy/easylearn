import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsConsumer } from './notifications.consumer';
import { Notification, NotificationSchema } from './schemas/notification.schema';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Notification.name, schema: NotificationSchema }]),
  ],
  controllers: [NotificationsController],
  // NotificationsConsumer is a provider (not a controller): it has no HTTP
  // routes, it just listens to RabbitMQ.
  providers: [NotificationsService, NotificationsConsumer, GatewayAuthGuard],
})
export class NotificationsModule {}
