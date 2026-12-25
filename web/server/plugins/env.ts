/** Без адреса API сайт не запускается и называет переменную, как и NestJS. */
export default defineNitroPlugin(() => {
  // При сборке страниц с prerender адреса ещё нет, и это не ошибка
  if (import.meta.prerender) return;

  if (!useRuntimeConfig().apiUrl) {
    console.error('Не задана переменная окружения NUXT_API_URL');
    process.exit(1);
  }
});
