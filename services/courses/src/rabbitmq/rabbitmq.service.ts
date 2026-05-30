/**
 * RabbitMQService - a small, readable wrapper around the amqplib driver.
 * ============================================================================
 * It does three jobs:
 *   1. connect() to RabbitMQ (with automatic retry + reconnect).
 *   2. publish(routingKey, payload) - announce that something happened.
 *   3. subscribe(queue, routingKeys, handler) - react to events.
 *
 * Vocabulary (worth knowing for interviews):
 *   - Exchange: where producers send messages. We use a "topic" exchange, which
 *     routes a message to queues whose binding pattern matches the routing key.
 *   - Queue: a buffer that holds messages until a consumer processes them.
 *   - Binding: a rule linking a queue to an exchange for certain routing keys.
 *   - Ack/Nack: the consumer confirms (ack) it handled a message, or rejects
 *     (nack) it. Unacked messages are redelivered, so nothing is silently lost.
 *   - Dead-letter queue (DLQ): where messages go after they fail, so a single
 *     poison message does not block the queue forever.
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

  /** Connect, retrying forever until RabbitMQ is reachable (it may boot slower). */
  private async connectWithRetry(attempt = 1): Promise<void> {
    try {
      this.connection = await amqp.connect(this.url);
      this.channel = await this.connection.createChannel();

      // Declare the shared topic exchange. "durable" = survives broker restart.
      await this.channel.assertExchange(EXCHANGE, 'topic', { durable: true });

      // If we are reconnecting, re-establish any consumers we had before.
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

  /**
   * Publish an event. "Fire and forget" from the caller's point of view.
   * persistent:true asks RabbitMQ to write the message to disk so it survives a
   * broker restart (combined with durable queues = the message is not lost).
   */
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

  /**
   * Subscribe a durable queue to one or more routing keys. The handler is called
   * for every matching message. We remember the subscription so it can be
   * re-created automatically after a reconnect.
   */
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

    // Set up a dead-letter exchange + queue. Messages the handler fails to
    // process (3 nacks) end up here instead of being lost or looping forever.
    const deadLetterExchange = `${EXCHANGE}.dlx`;
    const deadLetterQueue = `${sub.queue}.dead`;
    await channel.assertExchange(deadLetterExchange, 'topic', { durable: true });
    await channel.assertQueue(deadLetterQueue, { durable: true });
    await channel.bindQueue(deadLetterQueue, deadLetterExchange, '#');

    // The real work queue, configured to dead-letter failed messages.
    await channel.assertQueue(sub.queue, {
      durable: true,
      deadLetterExchange,
    });
    for (const routingKey of sub.routingKeys) {
      await channel.bindQueue(sub.queue, EXCHANGE, routingKey);
    }

    // prefetch(10): only hand this consumer 10 unacked messages at a time, so a
    // slow consumer does not get flooded. Basic backpressure.
    await channel.prefetch(10);

    await channel.consume(sub.queue, async (msg: amqp.ConsumeMessage | null) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString());
        await sub.handler(msg.fields.routingKey, payload);
        channel.ack(msg); // success -> remove from queue
      } catch (err) {
        this.logger.error(
          `Handler failed for "${msg.fields.routingKey}": ${(err as Error).message}`,
        );
        // requeue:false -> do not retry endlessly; send to the dead-letter queue.
        channel.nack(msg, false, false);
      }
    });

    this.logger.log(`Subscribed queue "${sub.queue}" to [${sub.routingKeys.join(', ')}]`);
  }
}
