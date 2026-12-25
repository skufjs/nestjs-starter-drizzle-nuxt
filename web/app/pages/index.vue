<script setup lang="ts">
interface Health {
  status: string;
  details: Record<string, { status: string }>;
}

// При открытии страницы запрос делает сервер Nuxt, и ответ уже есть в HTML.
// При нажатии на кнопку тот же запрос делает браузер.
// Если база или Redis не отвечают, NestJS вернёт 503, а подробности будут в error.data
const { data, error, refresh } = await useFetch<Health>('/api/health/ready');
const health = computed<Health | undefined>(() => {
  const body = data.value ?? error.value?.data;
  // Нет details — ответил не NestJS, а сам Nuxt: до API он не достучался
  return body?.details ? body : undefined;
});
</script>

<template>
  <main>
    <h1>NestJS + Nuxt</h1>
    <p v-if="!health">API не отвечает</p>
    <template v-else>
      <p>API: {{ health.status }}</p>
      <ul>
        <li v-for="(check, name) in health.details" :key="name">{{ name }}: {{ check.status }}</li>
      </ul>
    </template>
    <button @click="refresh()">Проверить ещё раз</button>
  </main>
</template>
