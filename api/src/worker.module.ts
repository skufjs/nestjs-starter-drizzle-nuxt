import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { CoreModule } from './core/core.module.js';

/**
 * Worker: обработчики очереди (@Processor) и расписание (@Cron).
 * ScheduleModule подключён только здесь, поэтому расписание
 * не срабатывает второй раз в приложении.
 */
@Module({
  imports: [CoreModule, ScheduleModule.forRoot()],
})
export class WorkerModule {}
