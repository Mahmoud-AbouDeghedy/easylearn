/**
 * Courses service - entry point.
 * Owns everything about courses, lessons and quizzes. Publishes "course.published"
 * to RabbitMQ. Internal (only the gateway calls it; see services/gateway).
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

  const port = process.env.COURSES_PORT ?? 4002;
  await app.listen(port);
  Logger.log(`Courses service ready on http://localhost:${port}`, 'Bootstrap');
}
bootstrap();
