/**
 * JWT authentication middleware (gateway).
 *
 * This is the ONE place in the whole system where a JWT is verified. If the
 * token is valid, we extract the user's identity from it and attach it to the
 * request as trusted x-user-* headers, which then get forwarded to whichever
 * microservice handles the request.
 *
 * Two important security details:
 *   - We REJECT requests with no/invalid token (401).
 *   - The headers we set are TRUSTED downstream, so we MUST make sure a client
 *     cannot send them itself. That stripping happens in scrub-identity.middleware.
 */
import { NextFunction, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';

interface JwtPayload {
  sub: string;
  role: string;
  email: string;
  name: string;
}

export function createJwtAuthMiddleware(secret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ statusCode: 401, message: 'Authentication required' });
      return;
    }

    const token = authHeader.slice('Bearer '.length);

    try {
      const payload = jwt.verify(token, secret) as JwtPayload;

      // Attach the verified identity. Downstream services trust these because
      // only the gateway can set them (see scrub-identity.middleware).
      req.headers['x-user-id'] = payload.sub;
      req.headers['x-user-role'] = payload.role ?? '';
      req.headers['x-user-email'] = payload.email ?? '';
      // Names may contain non-ASCII; URL-encode so it is a valid header value.
      req.headers['x-user-name'] = encodeURIComponent(payload.name ?? '');

      next();
    } catch {
      // Covers expired tokens, bad signatures, malformed tokens, etc.
      res.status(401).json({ statusCode: 401, message: 'Invalid or expired token' });
    }
  };
}
