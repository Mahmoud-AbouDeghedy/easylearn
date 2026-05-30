/**
 * Identity-scrubbing middleware (gateway).
 *
 * The downstream services TRUST the x-user-* headers (they assume the gateway
 * verified the JWT and set them). That trust would be a giant hole if a browser
 * could simply send `x-user-role: admin` itself.
 *
 * So before we do ANYTHING else, we delete any identity/internal headers that
 * came from the client. Only the gateway is allowed to set them, and it does so
 * later, after verifying the token.
 *
 * This is the "header spoofing" defense. Try it: after the app is running, send
 *   curl -H "x-user-id: 123" http://localhost:4000/api/notifications
 * and you will still get 401 - the forged header is thrown away here.
 */
import { NextFunction, Request, Response } from 'express';

const PROTECTED_HEADERS = [
  'x-user-id',
  'x-user-role',
  'x-user-email',
  'x-user-name',
  'x-internal-key',
];

export function scrubIdentityHeaders(req: Request, _res: Response, next: NextFunction): void {
  for (const header of PROTECTED_HEADERS) {
    delete req.headers[header];
  }
  next();
}
