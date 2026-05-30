import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User, UserSchema } from './schemas/user.schema';

@Module({
  // forFeature registers the User model so it can be injected with @InjectModel.
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
  controllers: [UsersController],
  providers: [UsersService],
  // Export so the AuthModule can reuse UsersService (login/register need it).
  exports: [UsersService],
})
export class UsersModule {}
