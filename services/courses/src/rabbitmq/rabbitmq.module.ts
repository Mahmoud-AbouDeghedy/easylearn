import { Global, Module } from '@nestjs/common';
import { RabbitMQService } from './rabbitmq.service';

/**
 * @Global() means any module can inject RabbitMQService without importing this
 * module everywhere. Handy for a piece of infrastructure used across the app.
 */
@Global()
@Module({
  providers: [RabbitMQService],
  exports: [RabbitMQService],
})
export class RabbitMQModule {}
