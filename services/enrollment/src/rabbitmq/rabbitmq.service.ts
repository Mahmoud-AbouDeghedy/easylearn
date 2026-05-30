/**
 * RabbitMQService - small readable wrapper around amqplib. See the long comment
 * in the courses service version for the full vocabulary explanation. This copy
 * is used here mainly to PUBLISH the "learner.enrolled" and "quiz.completed"
 * events.
 */
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';
import { EXCHANGE } from './events';

type EventHandler = (routingKey: string, payload: any) => Promise<void> | void;

interface Subscription {
  queue: string;
  routingKeys: string[];
  handler: EventHandler;
}

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('RabbitMQ');
  private readonly url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';

  private connection?: any; // amqplib 0.10 returns ChannelModel; typed as any to stay version-agnostic
  private channel?: any;
  private readonly subscriptions: Subscription[] = [];
  private reconnecting = false;

  async onModuleInit() {
    await this.connectWithRetry();
  }

  async onModuleDestroy() {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  private async connectWithRetry(attempt = 1): Promise<void> {
    try {
      this.connection = await amqp.connect(this.url);
      this.channel = await this.connection.createChannel();
      await this.channel.assertExchange(EXCHANGE, 'topic', { durable: true });

      for (const sub of this.subscriptions) {
        await this.bindConsumer(sub);
      }

      this.connection.on('close', () => this.handleClose());
      this.connection.on('error', (err: any) =>
        this.logger.error(`Connection error: ${err.message}`),
      );

      this.logger.log('Connected to RabbitMQ');
    } catch (err) {
      const delayMs = Math.min(attempt * 1000, 10000);
      this.logger.warn(
        `RabbitMQ not ready (attempt ${attempt}): ${(err as Error).message}. Retrying in ${delayMs}ms...`,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return this.connectWithRetry(attempt + 1);
    }
  }

  private handleClose() {
    if (this.reconnecting) return;
    this.reconnecting = true;
    this.logger.warn('RabbitMQ connection closed - attempting to reconnect...');
    setTimeout(async () => {
      this.reconnecting = false;
      await this.connectWithRetry();
    }, 2000);
  }

  async publish(routingKey: string, payload: unknown): Promise<void> {
    if (!this.channel) {
      this.logger.error(`Cannot publish "${routingKey}" - no channel yet`);
      return;
    }
    const content = Buffer.from(JSON.stringify(payload));
    this.channel.publish(EXCHANGE, routingKey, content, {
      persistent: true,
      contentType: 'application/json',
    });
    this.logger.log(`Published event "${routingKey}"`);
  }

  async subscribe(queue: string, routingKeys: string[], handler: EventHandler): Promise<void> {
    const sub: Subscription = { queue, routingKeys, handler };
    this.subscriptions.push(sub);
    if (this.channel) {
      await this.bindConsumer(sub);
    }
  }

  private async bindConsumer(sub: Subscription): Promise<void> {
    const channel = this.channel;
    if (!channel) return;

    const deadLetterExchange = `${EXCHANGE}.dlx`;
    const deadLetterQueue = `${sub.queue}.dead`;
    await channel.assertExchange(deadLetterExchange, 'topic', { durable: true });
    await channel.assertQueue(deadLetterQueue, { durable: true });
    await channel.bindQueue(deadLetterQueue, deadLetterExchange, '#');

    await channel.assertQueue(sub.queue, { durable: true, deadLetterExchange });
    for (const routingKey of sub.routingKeys) {
      await channel.bindQueue(sub.queue, EXCHANGE, routingKey);
    }

    await channel.prefetch(10);
    await channel.consume(sub.queue, async (msg: amqp.ConsumeMessage | null) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString());
        await sub.handler(msg.fields.routingKey, payload);
        channel.ack(msg);
      } catch (err) {
        this.logger.error(
          `Handler failed for "${msg.fields.routingKey}": ${(err as Error).message}`,
        );
        channel.nack(msg, false, false);
      }
    });

    this.logger.log(`Subscribed queue "${sub.queue}" to [${sub.routingKeys.join(', ')}]`);
  }
}
