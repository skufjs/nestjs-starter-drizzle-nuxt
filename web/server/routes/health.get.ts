/** Сайт запущен. API здесь не проверяем: для этого есть /api/health/ready */
export default defineEventHandler(() => ({ status: 'ok' }));
