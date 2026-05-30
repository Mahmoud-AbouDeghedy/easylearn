/**
 * EnrollmentController - the /enrollments HTTP API (reached as /api/enrollments).
 * Every route requires login. Enrolling/progress are things a learner does for
 * THEMSELVES - the service always uses the logged-in user's id, never an id from
 * the request body, so you can't act on someone else's behalf.
 */
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { EnrollmentService } from './enrollment.service';
import { EnrollDto } from './dto/enroll.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('enrollments')
@UseGuards(GatewayAuthGuard)
export class EnrollmentController {
  constructor(private readonly enrollmentService: EnrollmentService) {}

  @Post()
  enroll(@Body() dto: EnrollDto, @CurrentUser() user: CurrentUserData) {
    return this.enrollmentService.enroll(dto.courseId, user);
  }

  @Get('me')
  findMine(@CurrentUser() user: CurrentUserData) {
    return this.enrollmentService.findMine(user);
  }

  @Get(':courseId')
  findForCourse(@Param('courseId') courseId: string, @CurrentUser() user: CurrentUserData) {
    return this.enrollmentService.findForCourse(courseId, user);
  }

  @Post(':courseId/lessons/:lessonId/complete')
  completeLesson(
    @Param('courseId') courseId: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.enrollmentService.completeLesson(courseId, lessonId, user);
  }

  @Post(':courseId/quiz')
  submitQuiz(
    @Param('courseId') courseId: string,
    @Body() dto: SubmitQuizDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.enrollmentService.submitQuiz(courseId, dto.answers, user);
  }

  @Get(':courseId/attempts')
  getAttempts(@Param('courseId') courseId: string, @CurrentUser() user: CurrentUserData) {
    return this.enrollmentService.getAttempts(courseId, user);
  }
}
