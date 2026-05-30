/**
 * A tiny health endpoint so you (and, in production, a load balancer) can check
 * the gateway is alive:  GET http://localhost:4000/health
 */
import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'gateway', time: new Date().toISOString() };
  }
}
