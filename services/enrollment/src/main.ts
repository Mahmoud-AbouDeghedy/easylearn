/**
 * Enrollment & Progress service - entry point.
 * Owns enrollments, lesson progress and quiz attempts. Publishes
 * "learner.enrolled" and "quiz.completed" events to RabbitMQ.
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

  const port = process.env.ENROLLMENT_PORT ?? 4003;
  await app.listen(port);
  Logger.log(`Enrollment service ready on http://localhost:${port}`, 'Bootstrap');
}
bootstrap();
