/**
 * UsersController - the /users HTTP endpoints (admin-facing).
 *
 * Routes here are reached as  GET /api/users  from the browser, which the
 * gateway forwards to  GET /users  on this service.
 */
import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('users')
@UseGuards(GatewayAuthGuard, RolesGuard) // every route requires login; @Roles adds role checks
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Admin-only: list everyone. Great for the Admin screen in the UI.
  @Get()
  @Roles('admin')
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map((u) => u.toJSON());
  }

  // A user can fetch their own profile; an admin can fetch anyone's.
  // This shows "object-level authorization" - checking not just the role but
  // whether THIS user may see THIS specific record.
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() current: CurrentUserData,
  ) {
    if (current.role !== 'admin' && current.userId !== id) {
      throw new ForbiddenException('You can only view your own profile');
    }
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user.toJSON();
  }
}
