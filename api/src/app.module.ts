import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CoreModule } from './core/core.module.js';
import { HealthModule } from './health/health.module.js';

/** Приложение: HTTP-запросы. Задачи только кладёт в очередь. */
@Module({
  imports: [CoreModule, HealthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
