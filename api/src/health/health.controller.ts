import { InjectQueue } from '@nestjs/bullmq';
import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorService,
} from '@nestjs/terminus';
import { Queue } from 'bullmq';
import { DatabaseHealthIndicator } from './database.health.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly indicators: HealthIndicatorService,
    private readonly db: DatabaseHealthIndicator,
    @InjectQueue('default') private readonly queue: Queue,
  ) {}

  /** Процесс жив. Базу и Redis здесь не проверяем: перезапуск их не починит. */
  @Get('live')
  @HealthCheck()
  live() {
    return this.health.check([]);
  }

  /** Приложение готово принимать запросы: база и Redis отвечают. */
  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () =>
        this.indicators
          .check('redis')
          .attempt(() => this.queue.getWaitingCount())
          .withTimeout('1s'),
    ]);
  }
}
