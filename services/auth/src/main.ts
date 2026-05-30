/**
 * Auth service - entry point ("bootstrap").
 *
 * Each microservice is its own tiny NestJS application with its own main.ts.
 * This one is responsible for everything about USERS and AUTHENTICATION:
 *   - registering a new account (hashing the password)
 *   - logging in (checking the password, issuing a JWT)
 *   - returning the current user / listing users (admin)
 *
 * Notice there is NO CORS or helmet here. This service is INTERNAL: only the
 * API Gateway talks to it. All the browser-facing security lives in the
 * gateway (one place to get right). See services/gateway.
 */
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ---------------------------------------------------------------------------
  // Global input validation. This single line is a big security win:
  //   whitelist            -> strips any property the DTO does not declare
  //   forbidNonWhitelisted -> rejects requests that send unknown properties
  //   transform            -> turns the raw JSON into a typed DTO instance
  //
  // "whitelist" prevents "mass assignment" attacks: e.g. a user trying to send
  // { "role": "admin" } to a field we never intended to accept is dropped.
  // ---------------------------------------------------------------------------
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.AUTH_PORT ?? 4001;
  await app.listen(port);
  Logger.log(`Auth service ready on http://localhost:${port}`, 'Bootstrap');
}
bootstrap();
