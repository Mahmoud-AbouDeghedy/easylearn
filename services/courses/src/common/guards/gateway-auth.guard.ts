/**
 * "You must be logged in." Proven by the presence of the gateway-set x-user-id.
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
