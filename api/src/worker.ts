import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module.js';

// То же приложение, но без HTTP-сервера
const app = await NestFactory.createApplicationContext(WorkerModule);
app.enableShutdownHooks();

// Пока нет ни одного обработчика и расписания, процессу нечего ждать, и Node
// завершил бы его. Таймер держит worker запущенным; остановке он не мешает
setInterval(() => {}, 60_000);

new Logger('Worker').log('Worker запущен');
