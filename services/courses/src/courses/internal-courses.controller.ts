/**
 * Internal-only endpoints, NOT exposed through the gateway.
 *
 * The Enrollment service calls GET /internal/courses/:id to fetch the full
 * course (including the quiz answers) so it can grade a learner's submission.
 * The InternalGuard requires the shared internal key, so even though this runs
 * on a reachable port in dev, a learner cannot call it to get the answers.
 */
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { InternalGuard } from '../common/guards/internal.guard';

@Controller('internal/courses')
@UseGuards(InternalGuard)
export class InternalCoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get(':id')
  getForGrading(@Param('id') id: string) {
    return this.coursesService.findFullForGrading(id);
  }
}
