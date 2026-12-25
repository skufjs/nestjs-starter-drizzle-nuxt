/** Без адреса API сайт не запускается и называет переменную, как и NestJS. */
export default defineNitroPlugin(() => {
  if (!useRuntimeConfig().apiUrl) {
    console.error('Не задана переменная окружения NUXT_API_URL');
    process.exit(1);
  }
});
