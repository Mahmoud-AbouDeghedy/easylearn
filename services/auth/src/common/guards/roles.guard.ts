/**
 * RolesGuard - "you must have the right ROLE to reach this route".
 *
 * Works together with the @Roles('admin') decorator. This is AUTHORIZATION
 * (what you are allowed to do) as opposed to AUTHENTICATION (who you are).
 *
 * Example:
 *     @Roles('admin')
 *     @UseGuards(GatewayAuthGuard, RolesGuard)
 *     @Get()
 *     listUsers() { ... }   // only admins get here
 */
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Which roles did the route ask for (via @Roles(...))?
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No @Roles on this route -> no role restriction.
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const role = request.header('x-user-role');

    if (!role || !requiredRoles.includes(role)) {
      throw new ForbiddenException('You do not have permission to do this');
    }
    return true;
  }
}
