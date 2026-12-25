// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },

  runtimeConfig: {
    // Адрес NestJS внутри сети Docker. Берётся из NUXT_API_URL при запуске, а не
    // при сборке. Ключ не в public, поэтому в браузер адрес не попадает
    apiUrl: '',
  },

  vite: {
    server: {
      // Docker на Mac не всегда передаёт событие об изменении файла, поэтому опрос
      watch: { usePolling: true, interval: 500 },
    },
  },
});
