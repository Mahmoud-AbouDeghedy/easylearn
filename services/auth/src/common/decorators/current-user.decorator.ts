/**
 * @CurrentUser() - a custom parameter decorator.
 *
 * Reminder of the architecture: the API Gateway is the ONLY thing that verifies
 * the JWT. After it does, it forwards the request to this service with the
 * user's identity placed in trusted headers:
 *     x-user-id, x-user-role, x-user-email, x-user-name
 *
 * This decorator simply reads those headers so a controller method can write:
 *     getProfile(@CurrentUser() user: CurrentUserData) { ... }
 *
 * The gateway STRIPS any x-user-* headers a client tries to send, so a browser
 * cannot forge its identity. (See the gateway's auth middleware.)
 */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface CurrentUserData {
  userId: string;
  role: string;
  email?: string;
  name?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserData => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const rawName = request.header('x-user-name');
    return {
      userId: request.header('x-user-id') ?? '',
      role: request.header('x-user-role') ?? '',
      email: request.header('x-user-email') ?? undefined,
      // The gateway URL-encodes the name so non-ASCII characters survive being
      // passed as an HTTP header. We decode it back here.
      name: rawName ? decodeURIComponent(rawName) : undefined,
    };
  },
);
