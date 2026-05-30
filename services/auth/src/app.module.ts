/**
 * The root module wires the whole service together.
 *
 * A NestJS "module" is just a box that groups related code (controllers +
 * services + database models). The root AppModule imports the feature modules
 * (Users, Auth) plus the shared infrastructure (config + database).
 */
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // Loads environment variables. We read the SHARED root .env file so every
    // service uses the same JWT secret, Mongo URI, etc. isGlobal = available
    // everywhere without re-importing.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),

    // Connect to MongoDB. This service stores data in its OWN database
    // ("easylearn_auth"). Other services use other databases - that is what
    // keeps microservices independent.
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: `${config.get<string>('MONGO_URI')}/easylearn_auth`,
      }),
    }),

    UsersModule,
    AuthModule,
  ],
})
export class AppModule {}
