import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnrollmentService } from './enrollment.service';
import { EnrollmentController } from './enrollment.controller';
import { CoursesClient } from './courses.client';
import { Enrollment, EnrollmentSchema } from './schemas/enrollment.schema';
import { QuizAttempt, QuizAttemptSchema } from './schemas/quiz-attempt.schema';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: QuizAttempt.name, schema: QuizAttemptSchema },
    ]),
  ],
  controllers: [EnrollmentController],
  providers: [EnrollmentService, CoursesClient, GatewayAuthGuard],
})
export class EnrollmentModule {}
