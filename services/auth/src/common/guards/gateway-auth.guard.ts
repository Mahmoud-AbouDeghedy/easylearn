/**
 * GatewayAuthGuard - "you must be logged in to reach this route".
 *
 * Because the gateway only sets x-user-id AFTER successfully verifying the JWT,
 * the presence of that header is our proof the caller is authenticated. If it
 * is missing, either the user is not logged in, or someone is calling the
 * service directly (bypassing the gateway) - both are rejected.
 */
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class GatewayAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (!request.header('x-user-id')) {
      throw new UnauthorizedException('Authentication required');
    }
    return true;
  }
}
