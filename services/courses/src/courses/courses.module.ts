import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';
import { InternalCoursesController } from './internal-courses.controller';
import { Course, CourseSchema } from './schemas/course.schema';
import { GatewayAuthGuard } from '../common/guards/gateway-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { InternalGuard } from '../common/guards/internal.guard';

@Module({
  imports: [MongooseModule.forFeature([{ name: Course.name, schema: CourseSchema }])],
  controllers: [CoursesController, InternalCoursesController],
  providers: [CoursesService, GatewayAuthGuard, RolesGuard, InternalGuard],
})
export class CoursesModule {}
