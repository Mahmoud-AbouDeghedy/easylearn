/**
 * API GATEWAY - the single front door to the whole system.
 * ============================================================================
 * The React app NEVER talks to the microservices directly. It only talks to
 * this gateway, which:
 *
 *   1. Adds browser security (CORS, security headers, rate limiting).
 *   2. Verifies the JWT exactly once, then tells the services who the user is.
 *   3. Forwards ("proxies") each request to the correct microservice.
 *
 * Reading this file top-to-bottom shows you the full request pipeline. Each
 * `app.use(...)` is one step a request passes through, in order.
 * ============================================================================
 */
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { AppModule } from './app.module';
import { createJwtAuthMiddleware } from './security/jwt-auth.middleware';
import { scrubIdentityHeaders } from './security/scrub-identity.middleware';

async function bootstrap() {
  // bodyParser:false -> the gateway does NOT read request bodies. It only needs
  // headers (for the JWT). Leaving the body as a raw stream lets the proxy pipe
  // POST/PATCH bodies straight through to the services (and avoids a well-known
  // "POST request hangs behind a proxy" bug).
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const logger = new Logger('Gateway');

  // --- Read configuration (ConfigModule already loaded the root .env) --------
  const PORT = process.env.GATEWAY_PORT ?? 4000;
  const WEB_ORIGIN = process.env.WEB_ORIGIN ?? 'http://localhost:5173';
  const JWT_SECRET = process.env.JWT_SECRET as string;
  const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY ?? '';

  // Where each microservice lives. The gateway forwards to these.
  const services = {
    auth: process.env.AUTH_SERVICE_URL ?? 'http://localhost:4001',
    courses: process.env.COURSES_SERVICE_URL ?? 'http://localhost:4002',
    enrollment: process.env.ENROLLMENT_SERVICE_URL ?? 'http://localhost:4003',
    notifications: process.env.NOTIFICATIONS_SERVICE_URL ?? 'http://localhost:4004',
  };

  // Hide the fact we run Express (don't advertise your stack to attackers).
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  // === STEP 1: Security HTTP headers =========================================
  // helmet sets a bunch of protective response headers (e.g. it disables risky
  // browser behaviours, prevents clickjacking, etc.). One line, big win.
  app.use(helmet());

  // === STEP 2: CORS ==========================================================
  // The browser will only let our React app (WEB_ORIGIN) call this API. Any
  // other website's JS trying to call us is blocked by the browser.
  app.enableCors({
    origin: WEB_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // === STEP 3: Compress responses (gzip) =====================================
  app.use(compression());

  // === STEP 4: Strip forged identity headers =================================
  // Before anything else, remove any x-user-* / x-internal-key the CLIENT sent.
  // Only the gateway is allowed to set these. (See scrub-identity.middleware.)
  app.use(scrubIdentityHeaders);

  // === STEP 5: Rate limiting =================================================
  // Protects against brute-force and abuse. The login route is much stricter.
  const generalLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 300, // up to 300 requests/min per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { statusCode: 429, message: 'Too many requests, please slow down.' },
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // only 30 auth attempts per 15 min per IP (stops password guessing)
    standardHeaders: true,
    legacyHeaders: false,
    message: { statusCode: 429, message: 'Too many attempts, please try again later.' },
  });
  app.use('/api', generalLimiter);

  // === STEP 6: Verify JWT for protected routes ==============================
  const jwtAuth = createJwtAuthMiddleware(JWT_SECRET);

  // A small helper that builds a proxy to a given microservice.
  const proxyTo = (target: string) =>
    createProxyMiddleware({
      target,
      changeOrigin: true,
      // Strip the leading "/api" so /api/courses -> {coursesService}/courses
      pathRewrite: { '^/api': '' },
      logLevel: 'warn',
      // Send the shared internal key so the service knows the request really
      // came from the gateway (defense in depth).
      onProxyReq: (proxyReq) => {
        if (INTERNAL_API_KEY) {
          proxyReq.setHeader('x-internal-key', INTERNAL_API_KEY);
        }
      },
      // If a microservice is down, return a clean 502 instead of crashing.
      onError: (err, _req, res: any) => {
        logger.error(`Proxy error to ${target}: ${err.message}`);
        if (res.headersSent) return;
        try {
          res.status(502).json({ statusCode: 502, message: 'Service temporarily unavailable' });
        } catch {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ statusCode: 502, message: 'Service temporarily unavailable' }));
        }
      },
    });

  // === STEP 7: Route table ==================================================
  // PUBLIC: register/login. No JWT required, but a strict rate limit applies.
  app.use('/api/auth', authLimiter, proxyTo(services.auth));

  // PROTECTED: everything below requires a valid JWT (jwtAuth runs first).
  app.use('/api/users', jwtAuth, proxyTo(services.auth));
  app.use('/api/courses', jwtAuth, proxyTo(services.courses));
  app.use('/api/enrollments', jwtAuth, proxyTo(services.enrollment));
  app.use('/api/notifications', jwtAuth, proxyTo(services.notifications));

  await app.listen(PORT);
  logger.log(`API Gateway ready on http://localhost:${PORT}`);
  logger.log(`Allowing browser origin: ${WEB_ORIGIN}`);
}
bootstrap();
