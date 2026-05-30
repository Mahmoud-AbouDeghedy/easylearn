/**
 * NotificationsController - the /notifications HTTP API (reached as
 * /api/notifications). Read your notifications and mark them read. The frontend
 * polls GET /notifications/me/unread-count every few seconds to update the bell.
 */
import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('notifications')
@UseGuards(GatewayAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('me')
  findMine(@CurrentUser() user: CurrentUserData) {
    return this.notificationsService.findForUser(user.userId);
  }

  @Get('me/unread-count')
  unreadCount(@CurrentUser() user: CurrentUserData) {
    return this.notificationsService.unreadCount(user.userId);
  }

  @Patch('read-all')
  markAllRead(@CurrentUser() user: CurrentUserData) {
    return this.notificationsService.markAllRead(user.userId);
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.notificationsService.markRead(id, user.userId);
  }
}
