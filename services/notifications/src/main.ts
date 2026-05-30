/**
 * Notifications service - entry point.
 * CONSUMES RabbitMQ events and exposes a small API to read in-app notifications.
 */
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.NOTIFICATIONS_PORT ?? 4004;
  await app.listen(port);
  Logger.log(`Notifications service ready on http://localhost:${port}`, 'Bootstrap');
}
bootstrap();
