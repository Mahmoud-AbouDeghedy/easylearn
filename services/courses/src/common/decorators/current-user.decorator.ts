/**
 * @CurrentUser() - reads the identity the GATEWAY attached to the request after
 * it verified the JWT. See the gateway's jwt-auth.middleware for the other side.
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
      name: rawName ? decodeURIComponent(rawName) : undefined,
    };
  },
);
