/**
 * CoursesController - the /courses HTTP API.
 *
 * Reached from the browser as /api/courses/... (the gateway forwards to here).
 * Every route requires login (GatewayAuthGuard). Routes that change data also
 * require the 'author' or 'admin' role (@Roles + RolesGuard). On top of the role
 * check, the service enforces that you can only edit YOUR OWN courses.
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import { SetQuizDto } from './dto/set-quiz.dto';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('courses')
@UseGuards(GatewayAuthGuard, RolesGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  findAll(@CurrentUser() user: CurrentUserData, @Query('mine') mine?: string) {
    return this.coursesService.findAll(user, mine === 'true');
  }

  @Post()
  @Roles('author', 'admin')
  create(@Body() dto: CreateCourseDto, @CurrentUser() user: CurrentUserData) {
    return this.coursesService.create(dto, user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.coursesService.findOne(id, user);
  }

  @Patch(':id')
  @Roles('author', 'admin')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.coursesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('author', 'admin')
  remove(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.coursesService.remove(id, user);
  }

  // --- Lessons --------------------------------------------------------------
  @Post(':id/lessons')
  @Roles('author', 'admin')
  addLesson(
    @Param('id') id: string,
    @Body() dto: CreateLessonDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.coursesService.addLesson(id, dto, user);
  }

  @Patch(':id/lessons/:lessonId')
  @Roles('author', 'admin')
  updateLesson(
    @Param('id') id: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UpdateLessonDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.coursesService.updateLesson(id, lessonId, dto, user);
  }

  @Delete(':id/lessons/:lessonId')
  @Roles('author', 'admin')
  removeLesson(
    @Param('id') id: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.coursesService.removeLesson(id, lessonId, user);
  }

  // --- Quiz -----------------------------------------------------------------
  @Put(':id/quiz')
  @Roles('author', 'admin')
  setQuiz(
    @Param('id') id: string,
    @Body() dto: SetQuizDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.coursesService.setQuiz(id, dto, user);
  }

  // --- Publish --------------------------------------------------------------
  @Post(':id/publish')
  @Roles('author', 'admin')
  publish(@Param('id') id: string, @CurrentUser() user: CurrentUserData) {
    return this.coursesService.publish(id, user);
  }
}
