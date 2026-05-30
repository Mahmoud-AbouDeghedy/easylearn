/**
 * InternalGuard - protects endpoints that are ONLY meant for other services to
 * call (never the browser). For example, the Enrollment service asks the Courses
 * service for a quiz's correct answers in order to grade a submission. We never
 * want a learner to reach that endpoint and see the answers.
 *
 * The caller must present the shared INTERNAL_API_KEY. The gateway sends it
 * automatically, and so does any service-to-service call. (Defense in depth -
 * see SECURITY.md, "Zero trust between services".)
 */
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class InternalGuard implements CanActivate {
  private readonly internalKey = process.env.INTERNAL_API_KEY;

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const provided = request.header('x-internal-key');
    if (!this.internalKey || provided !== this.internalKey) {
      throw new ForbiddenException('This endpoint is internal only');
    }
    return true;
  }
}
