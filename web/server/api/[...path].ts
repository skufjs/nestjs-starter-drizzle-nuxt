/**
 * Всё, что приходит на /api/**, передаём в NestJS без приставки /api:
 * /api/users -> http://nestjs-app-...:3000/users
 * Для браузера это один адрес, поэтому CORS не нужен и работают cookie.
 */
export default defineEventHandler((event) => {
  const { apiUrl } = useRuntimeConfig(event);
  const path = event.path.replace(/^\/api/, '');

  return proxyRequest(event, apiUrl + path, {
    // Перенаправления отдаём браузеру, а не выполняем на сервере
    fetchOptions: { redirect: 'manual' },
  });
});
