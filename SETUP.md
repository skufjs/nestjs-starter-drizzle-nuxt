# Инструкция по работе с NestJS Boilerplate

Boilerplate для быстрого старта проекта на **Nuxt 4 + NestJS 12 + Drizzle + PostgreSQL 18.7 + Redis 8.12**.

---

## Содержание

1. [Для каких приложений подходит](#для-каких-приложений-подходит)
2. [Структура проекта](#структура-проекта)
3. [Быстрый старт (Development)](#быстрый-старт-development)
4. [Работа с окружениями](#работа-с-окружениями)
5. [Сайт на Nuxt](#сайт-на-nuxt)
6. [Режимы сайта: SSR, Hybrid, SSG, SPA](#режимы-сайта-ssr-hybrid-ssg-spa)
7. [Миграции](#миграции)
8. [Очередь и расписание](#очередь-и-расписание)
9. [Команды Makefile](#команды-makefile)
10. [Тестирование](#тестирование)
11. [Production-деплой](#production-деплой)
12. [Архитектура Docker](#архитектура-docker)
13. [Конфигурация сервисов](#конфигурация-сервисов)
14. [Отличия от варианта без Nuxt](#отличия-от-варианта-без-nuxt)
15. [Замены: Fastify, MySQL, без worker](#замены-fastify-mysql-без-worker)
16. [Troubleshooting](#troubleshooting)

---

## Для каких приложений подходит

- **REST или GraphQL API** для сайта на Nuxt из этого же репозитория, а заодно для мобильного приложения или других сервисов.
- **Проекты с фоновой работой:** письма, отчёты, обработка файлов, задачи по расписанию.
- **Проекты с реляционной базой,** где структура данных описана в файле `schema.ts`, а запросы похожи на SQL.

Сайт только показывает страницы, вся логика и база — в NestJS. Если сайт не нужен, берите `nestjs-starter-drizzle`.

---

## Структура проекта

```text
├── api/                              # NestJS, свой package.json
│   ├── docker/node.Dockerfile        # Образы для разработки и production
│   ├── drizzle/, drizzle.config.ts   # Миграции и настройки drizzle-kit
│   ├── scripts/migrate.mjs           # Выполняет миграции
│   ├── src/                          # Каркас приложения (ниже)
│   └── tsconfig.json, tsconfig.worker.json
├── web/                              # Nuxt, свой package.json
│   ├── docker/node.Dockerfile        # Образы для разработки и production
│   ├── app/pages/index.vue           # Страница: показывает ответ API
│   ├── server/api/[...path].ts       # Передаёт /api/** в NestJS
│   ├── server/routes/health.get.ts   # /health: сайт запущен
│   ├── server/plugins/env.ts         # Проверка NUXT_API_URL при запуске
│   └── nuxt.config.ts
├── docker-compose.yml                # Разработка
├── docker-compose.prod.yml           # Production (сервер, Dokploy)
├── docker-compose.prod.local.yml     # Добавка к prod: открытый порт на своей машине
├── .env.example                      # Готовый .env для разработки
├── .env.docker                       # Docker-переменные, если .env в проекте уже есть
├── .env.production.example           # Пример production-переменных
├── Makefile                          # Все команды
└── README.md / SETUP.md              # Документация
```

`api/` и `web/` независимы: у каждой папки свои зависимости и свой образ.

```text
api/src/
├── config/env.ts                 # Проверка переменных окружения
├── core/core.module.ts           # Общее для приложения и worker
├── database/
│   ├── database.options.ts       # Подключение к базе
│   ├── database.ts               # Тип подключения Database
│   └── schema.ts                 # Таблицы
├── health/                       # /health/live и /health/ready
├── app.module.ts, main.ts        # Приложение: HTTP
└── worker.module.ts, worker.ts   # Worker: очередь и расписание
```

---

## Быстрый старт (Development)

### Предварительные требования

- **Docker** и **Docker Compose** >= 2.24
- **Node.js 24** и **npm** — только чтобы создать проект (шаги 1 и 3)
- **Make** и **Git**

### Шаг 1. Создание проектов NestJS и Nuxt

```bash
mkdir my-project
cd my-project
npx @nestjs/cli@latest new api --package-manager npm --no-observe --skip-skills --skip-git
npm create nuxt@latest web -- --template minimal --packageManager npm --no-gitInit --no-modules
git init
```

- `--no-observe` — без встроенной телеметрии `@nestjs/observe`: она отправляет данные в платный внешний сервис.
- `--skip-skills` — без набора скиллов для ИИ-агентов. Если они нужны, уберите флаг.
- `--skip-git` и `--no-gitInit` — чтобы репозиторий был один, в корне проекта.

### Шаг 2. Копирование файлов boilerplate

Выполните в папке проекта:

```bash
rsync -a --exclude .git --exclude .idea --exclude .DS_Store --exclude /README.md --exclude /SETUP.md \
  ~/WorkSpace/boilerplates/nestjs/nestjs-starter-drizzle-nuxt/ ./
```

Команда добавит новые файлы и заменит четыре файла, созданных Nest: `src/main.ts`, `src/app.module.ts`, `tsconfig.json` и `.gitignore`, и два, созданных Nuxt: `nuxt.config.ts` и `app/app.vue`. Копируйте сразу после шага 1, пока своего кода в проекте нет.

### Шаг 3. Установка пакетов и команд

Все пакеты — для `api/`. В `web/` ничего добавлять не нужно.

```bash
cd api
npm install @nestjs/config @nestjs/drizzle drizzle-orm pg @nestjs/bullmq bullmq ioredis @nestjs/schedule @nestjs/terminus zod
npm install --save-dev drizzle-kit @types/pg
```

| Пакет | Зачем |
|---|---|
| `@nestjs/config`, `zod` | настройки из `.env` и их проверка при запуске |
| `@nestjs/drizzle`, `drizzle-orm`, `pg` | работа с PostgreSQL |
| `drizzle-kit`, `@types/pg` | создание миграций и типы, только для разработки |
| `@nestjs/bullmq`, `bullmq`, `ioredis` | очередь задач в Redis |
| `@nestjs/schedule` | задачи по расписанию |
| `@nestjs/terminus` | проверка состояния приложения |

**Версия Drizzle — 0.45, стабильная.** Первая версия (1.0) на 25.12.2026 вышла только как `rc`, а документация NestJS написана уже для неё. `@nestjs/drizzle` работает с обеими. Разница для вас одна: связи между таблицами. В 0.45 они описываются через `relations()`, а не `defineRelations()`, поэтому читайте раздел [Relations v1](https://orm.drizzle.team/docs/relations), а не раздел из документации NestJS.

Там же, в `api/`, добавьте команды в `package.json` и вернитесь в корень:

```bash
npm pkg set \
  "scripts.start:docker=nest start --watch --no-shell --debug 0.0.0.0:9229" \
  "scripts.worker:docker=nest start --watch --no-shell --path tsconfig.worker.json --entryFile worker"
cd ..
```

`--no-shell` обязателен: без него Nest CLI ищет старый процесс командой `ps`, которой в slim-образе нет. Старое приложение осталось бы работать, и правки кода не применялись бы.

### Шаг 4. Файлы проекта

Они уже скопированы на шаге 2, создавать ничего не нужно. Что для чего:

| Файл | Зачем | Меняете ли вы его |
|---|---|---|
| `api/src/main.ts` | запуск приложения | редко |
| `api/src/app.module.ts` | главный модуль приложения | да: подключаете сюда свои модули |
| `api/src/worker.ts` | запуск worker | нет |
| `api/src/worker.module.ts` | главный модуль worker | да: обработчики очереди и расписание |
| `api/src/core/core.module.ts` | общее для приложения и worker: настройки, база, очередь | редко |
| `api/src/config/env.ts` | список переменных `.env` с проверкой при запуске | да: когда добавляете переменную |
| `api/src/database/database.options.ts` | подключение к базе | нет |
| `api/src/database/schema.ts` | таблицы | да: описываете их здесь |
| `api/src/database/database.ts` | тип `Database` для подключения к базе | нет |
| `api/drizzle.config.ts` | подключение к базе для `drizzle-kit` | нет |
| `api/drizzle/meta/_journal.json` | список миграций, ведёт `drizzle-kit` | нет |
| `api/scripts/migrate.mjs` | выполняет миграции и показывает, какие выполнены. Один и тот же скрипт для разработки и production | нет |
| `api/src/health/database.health.ts` | проверка базы для `/health/ready` | нет |
| `api/src/health/health.controller.ts` | `/health/live` — процесс жив, `/health/ready` — база и Redis отвечают. Аналог `/up` в Laravel | редко |
| `api/src/health/health.module.ts` | подключает проверку состояния | нет |
| `api/tsconfig.json` | настройки TypeScript от Nest и `watchOptions`: с ними правки заметны и тогда, когда Docker на Mac не передаёт событие об изменении файла | редко |
| `api/tsconfig.worker.json` | отдельная сборка worker в разработке | нет |
| `web/nuxt.config.ts` | настройки Nuxt | да |
| `web/app/app.vue` | обёртка всех страниц | да |
| `web/app/pages/index.vue` | пример страницы: показывает ответ `/health/ready` | да: замените своей |
| `web/server/api/[...path].ts` | передаёт запросы `/api/**` в NestJS | редко |
| `web/server/routes/health.get.ts` | `/health` — сайт запущен | нет |
| `web/server/plugins/env.ts` | без `NUXT_API_URL` сайт не запустится | нет |

### Шаг 5. Настройка .env

```bash
cp .env.example .env
```

Значения для разработки уже готовы. Если порт занят другим проектом, поменяйте его в разделе «Порты Docker».

### Шаг 6. Запуск

```bash
make setup
```

Эта команда:
1. соберёт образ и установит в него зависимости;
2. запустит контейнеры и дождётся их готовности;
3. выполнит миграции.

**Готово!** Проект доступен:
- **Сайт:** http://localhost:3000
- **API через сайт:** http://localhost:3000/api/health/ready
- **NestJS напрямую:** http://localhost:3001/health/ready
- **pgAdmin:** http://localhost:8080

В pgAdmin при добавлении сервера укажите host `nestjs-postgres-drizzle-nuxt`, порт `5432`, а логин и пароль — из `.env`.

---

## Работа с окружениями

### Development

```bash
make up          # Запустить
make down        # Остановить
make logs        # Логи всех сервисов
```

- Код монтируется с хоста. После сохранения файла в `api/` приложение и worker пересобираются и перезапускаются сами. Правка в `web/` появляется в браузере без перезагрузки страницы (HMR).
- `node_modules` живут в томе Docker, а не в папке проекта. Новый пакет ставьте через `make npm-require PACKAGE=...` (в `api/`) или `make npm-web-require PACKAGE=...` (в `web/`). После `git pull` с новыми зависимостями выполните `make npm-install`.
- Чтобы редактор видел типы, выполните на хосте `npm install` в `api/` и в `web/`.
- Порты PostgreSQL, Redis, pgAdmin и отладчика открыты только для вашей машины.
- После правки `.env` выполните `make up`: контейнеры пересоздадутся с новыми значениями.

**Отладчик.** Приложение запущено с отладчиком на порту 9229. В PhpStorm или WebStorm: Run → Edit Configurations → Attach to Node.js/Chrome, порт 9229.

### Production на своей машине

```bash
cp .env.production.example .env.production
make up-prod
```

- Код собран внутрь образа, лишних пакетов в нём нет, процесс работает не от root.
- Миграции выполняет отдельный контейнер `nestjs-migrate-drizzle-nuxt` и завершается. Приложение ждёт его. Он запускает `api/scripts/migrate.mjs`: `drizzle-kit` в образ не попадает.
- Наружу открыт только порт сайта. NestJS доступен лишь через него.
- Данные лежат в отдельных томах, с базой разработки они не смешиваются.
- Имена сервисов и порт общие с разработкой, поэтому сначала выполните `make down`.

---

## Сайт на Nuxt

Браузер знает один адрес — сайта. Запрос на `/api/users` приходит в Nuxt, а он передаёт его в NestJS по внутренней сети Docker, уже без `/api`:

```text
браузер → http://localhost:3000/api/users → Nuxt → http://nestjs-app-drizzle-nuxt:3000/users → NestJS
```

- **CORS не нужен,** cookie работают: для браузера всё это один сайт.
- **В контроллерах NestJS `/api` не пишите:** `@Controller('users')`, а на странице — `/api/users`.
- **Адрес NestJS** задаёт переменная `NUXT_API_URL`. Она читается при запуске, поэтому поменять адрес можно без пересборки образа.

Данные на странице берите через `useFetch`:

```ts
const { data } = await useFetch('/api/users');
```

При первом открытии запрос делает сервер Nuxt, и данные сразу есть в HTML: их видят поисковики. Дальше запросы делает браузер.

| Laravel | Здесь |
|---|---|
| Blade, Inertia | страницы в `web/app/pages/`, адрес берётся из имени файла |
| `routes/web.php` | папка `web/app/pages/` |
| `routes/api.php` | контроллеры NestJS в `api/src/` |
| `npm run dev` (Vite) | ничего запускать не нужно: сайт в контейнере `nestjs-web-drizzle-nuxt` |

---

## Режимы сайта: SSR, Hybrid, SSG, SPA

Режим решает, кто и когда создаёт страницу. Он задаётся в `web/nuxt.config.ts`. NestJS, база и команды от него не зависят.

| | SSR | Hybrid | SSG | SPA |
|---|---|---|---|---|
| Кто создаёт страницу | сервер, на каждый запрос | зависит от адреса | сборка | браузер |
| Для чего | магазин, новости, объявления | сайт из разных частей | лендинг, документация | админка, кабинет |
| Поисковики | отлично | отлично, кроме `ssr: false` | отлично | плохо |
| Свои данные у каждого | да | да, без кеша | только в браузере | да |
| Как обновить содержимое | само | само, по сроку кеша | пересобрать сайт | само |
| Что менять | ничего | `routeRules` | `prerender` | `ssr: false` |

Не уверены — оставьте SSR и добавляйте `routeRules` по мере надобности: это и есть Hybrid.

**Node в production нужен в любом режиме:** через него запросы `/api/**` идут в NestJS. Поэтому Docker и команды одинаковы.

После правки `web/nuxt.config.ts` в разработке Nuxt перезапустится сам, а в production выполните `make up-prod`.

### SSR — включён сразу

Настраивать ничего не нужно. Правила для страниц:

```ts
const { data: product, error } = await useFetch(`/api/products/${id}`);
if (error.value) {
  throw createError({ statusCode: error.value.statusCode ?? 500, fatal: true });
}
```

- **Загружайте данные через `useFetch`, а не `$fetch`.** С `$fetch` запрос уйдёт дважды: с сервера и из браузера. `$fetch` нужен для действий: кнопка, отправка формы.
- **`createError` передаёт код ответа.** Без него страница несуществующего товара ответит 200, и поисковик её запомнит.
- **Cookie посетителя доходят до NestJS** и при загрузке на сервере: `useFetch('/api/...')` передаёт их сам. Вошедший пользователь сразу видит свою страницу.
- **`window` и `localStorage`** на сервере нет: обращайтесь к ним в `onMounted` или внутри `<ClientOnly>`.
- **Общее состояние — только через `useState`.** Переменная `ref` на уровне файла станет общей для всех посетителей, и один увидит данные другого.

### Hybrid — свой способ для каждого адреса

Добавьте в `web/nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  routeRules: {
    '/about': { prerender: true },
    '/blog/**': { swr: 3600 },
    '/admin/**': { ssr: false },
    // остальные адреса — SSR
  },
});
```

| Страница | Правило | Как работает |
|---|---|---|
| «О нас», условия, лендинг без данных из API | `prerender: true` | Создаётся один раз, при сборке |
| Блог, каталог, карточка товара | `swr: 3600` | Создаёт сервер и хранит час. Потом отдаёт старую и в фоне готовит новую |
| Корзина, профиль, поиск | ничего | SSR: создаётся на каждый запрос |
| Админка, личный кабинет | `ssr: false` | Рисует браузер, поисковики не видят |

Правила для `swr`:
- **Только для страниц, одинаковых у всех.** Сервер создаёт такую страницу без cookie, и вошедший пользователь выглядит гостем. Имя и корзину загружайте в браузере: `useFetch('/api/me', { server: false })` внутри `<ClientOnly>`.
- **Не ставьте `swr` на `/api/**`:** ответы NestJS тоже начнут храниться.
- **Параметры в адресе важны:** `/blog?page=1` и `/blog?page=2` хранятся отдельно.
- **Кеш лежит в памяти** и пропадает при перезапуске. Если копий сайта несколько, у каждой он свой.
- **`isr` из примеров в интернете не подходит:** он кеширует только на Vercel и Netlify, а здесь молча ничего не делает.

Правила складываются, а при споре побеждает более точное. `/blog/**` — это и сам `/blog`, и всё внутри него.

### SSG — страницы создаются при сборке

```ts
export default defineNuxtConfig({
  prerender: {
    crawlLinks: true,
    routes: ['/blog/hidden'], // адреса, которые Nuxt не найдёт сам
    ignore: ['/profile', '/admin'], // эти страницы останутся SSR
  },
});
```

С `crawlLinks` Nuxt создаёт все страницы без параметров (`about.vue`) и те страницы с параметром (`blog/[slug].vue`), на которые есть ссылки `<NuxtLink>`. Личные страницы обязательно перечислите в `ignore`: иначе для всех сохранится одна и та же, без данных.

**Во время сборки NestJS недоступен,** поэтому страница с `useFetch('/api/...')` создастся без данных. Решайте для каждой страницы:

- **данных из API нет** — `prerender` подходит;
- **данные есть, но меняются редко** — вместо `prerender` поставьте `swr: 86400`. Первый посетитель получит страницу от сервера, остальные — готовую, и сайт обновится сам раз в сутки. Чтобы обновить сразу, перезапустите контейнер сайта;
- **данные у каждого свои** — загружайте в браузере: `useFetch('/api/...', { server: false })`.

Пример `web/app/pages/index.vue` как раз берёт данные из API: замените его своей страницей или добавьте правило `routeRules: { '/': { prerender: false } }`. В `ignore` её не пишите: он сравнивает начало адреса, и `'/'` исключит весь сайт.

Проверка `error` с `createError`, как в разделе про SSR, здесь особенно важна: с ней сборка остановится, а без неё на сайт молча попадёт пустая страница.

Формы и заявки работают: запросы `/api/**` Nuxt по-прежнему передаёт в NestJS.

### SPA — всё рисует браузер

```ts
export default defineNuxtConfig({
  ssr: false,
});
```

- Запросы делает браузер. `await` перед `useFetch` не нужен: пока `status` равен `pending`, покажите загрузку.
- Адреса те же, `/api/...`: CORS настраивать не надо, cookie работают.
- До запуска Nuxt страница пуста. Своё содержимое для этого момента положите в `web/app/spa-loading-template.html`.
- Вход проверяйте в `web/app/middleware/auth.global.ts`, а права — обязательно в NestJS: middleware в браузере можно обойти.

Если весь проект — SPA, проще `nestjs-starter-typeorm-vue`: там в production вместо Node работает Nginx.

### Как проверить режим

Выполните `make up-prod` и посмотрите исходный HTML:

```bash
curl -s http://localhost:3000/blog
```

- Текст страницы есть — её создал сервер или сборка. Текста нет — `ssr: false`.
- Для `swr` в ответе (`curl -I`) есть заголовок `cache-control: s-maxage=3600`.

`prerender` работает только в собранном сайте, в `make up` его не видно.

---

## Миграции

Таблицы меняют только миграции. Команду `drizzle-kit push`, которая подгоняет базу под схему без миграций, не используйте: на рабочей базе она может удалить данные.

1. Опишите или измените таблицу в `api/src/database/schema.ts` (пустую строку `export {};` удалите):
   ```ts
   import { integer, pgTable, text } from 'drizzle-orm/pg-core';

   export const users = pgTable('users', {
     id: integer().primaryKey().generatedAlwaysAsIdentity(),
     email: text().notNull().unique(),
   });
   ```
2. Создайте миграцию:
   ```bash
   make migration-generate NAME=add_users
   ```
   Drizzle сравнивает схему не с базой, а с прошлой миграцией.
3. Прочитайте SQL-файл в `api/drizzle/`. Если вы переименовали колонку, `drizzle-kit` спросит, переименование это или новая колонка. От ответа зависит, сохранятся ли данные.
4. Выполните: `make migrate`.

Запросы:

```ts
constructor(@InjectDrizzle() private readonly db: Database) {}

this.db.select().from(users);
```

| Laravel | Здесь |
|---|---|
| `php artisan make:migration` | `make migration-create NAME=...` |
| — | `make migration-generate NAME=...` |
| `php artisan migrate` | `make migrate` |
| `php artisan migrate:status` | `make migrate-status` |
| `php artisan migrate:rollback` | нет, см. ниже |
| `php artisan migrate:fresh` | `make fresh` |

**Отката нет.** Drizzle не создаёт для миграций обратный шаг, поэтому команды `make rollback` здесь нет. Что делать вместо неё:
- **Миграция ещё только у вас.** Выполните `make migration-drop` и выберите её в списке (курсор уже стоит на последней), исправьте схему, выполните `make fresh` и создайте миграцию заново. Данные в базе разработки пропадут.
- **Миграция уже на сервере или у коллег.** Верните схему к прежнему виду и создайте новую миграцию: она отменит изменения.

**Не удаляйте SQL-файл руками:** запись о нём останется в журнале, и `make migrate` остановится с ошибкой. Для этого есть `make migration-drop`.

---

## Очередь и расписание

**Приложение и worker — один образ, два процесса.** Приложение отвечает на запросы и кладёт задачи в очередь. Worker выполняет их и следит за расписанием. Тяжёлая задача не тормозит запросы.

Планировщик отдельно не нужен. В Laravel `queue:work` и `schedule:work` — два процесса, потому что PHP обычно живёт один запрос. Node работает постоянно, и одного worker хватает на оба дела.

**Положить задачу в очередь** (модуль приложения):

```ts
// в imports модуля: BullModule.registerQueue({ name: 'default' })
constructor(@InjectQueue('default') private readonly queue: Queue) {}

await this.queue.add('welcome-email', { userId: user.id });
```

**Выполнить её** (провайдер в `WorkerModule`, там же нужен `BullModule.registerQueue({ name: 'default' })`):

```ts
@Processor('default')
export class DefaultProcessor extends WorkerHost {
  async process(job: Job) {
    // работа
  }
}
```

**Расписание** (тоже провайдер в `WorkerModule`):

```ts
@Cron(CronExpression.EVERY_DAY_AT_3AM)
async cleanUp() {}
```

Правила:
- **`@Processor` и `@Cron` подключайте только в `WorkerModule`.** В `AppModule` обработчик начнёт выполнять задачи внутри приложения.
- **Несколько копий worker.** Очередь раздаст им задачи по одной, а `@Cron` сработает в каждой копии. Тогда добавьте `@OnOneInstance()` из `@nestjs/locks`.
- **Задача может выполниться дважды,** например после сбоя. Пишите обработчик так, чтобы повтор не вредил.
- **При ошибке** задача повторяется до трёх раз. Настройка — `defaultJobOptions` в `core.module.ts`.
- **Время расписания — UTC.** Свой пояс: `@Cron('0 9 * * *', { timeZone: 'America/Moncton' })`.

---

## Команды Makefile

`make` или `make help` покажет весь список.

### Управление контейнерами

| Команда | Описание |
|---|---|
| `make setup` | Полная инициализация проекта с нуля |
| `make up` | Запустить контейнеры (Dev) |
| `make up-prod` | Собрать и запустить контейнеры (Prod) |
| `make down` | Остановить контейнеры |
| `make down-prod` | Остановить контейнеры (Prod) |
| `make restart` | Перезапустить контейнеры |
| `make build` | Собрать образы (Dev) |
| `make build-prod` | Собрать образы (Prod) |
| `make rebuild` | Пересобрать образы без кэша (Dev) |
| `make rebuild-prod` | Пересобрать prod образы без кэша |
| `make status` | Статус контейнеров |
| `make status-prod` | Статус контейнеров (Prod) |
| `make clean` | Удалить контейнеры и тома |
| `make clean-all` | Полная очистка (контейнеры, образы, тома) |
| `make dev-reset` | Сброс среды разработки |
| `make clean-prod` | Удалить prod контейнеры и тома |
| `make clean-all-prod` | Полная очистка prod (контейнеры, образы, тома) |
| `make prod-reset` | Сброс prod среды |

### Логи

| Команда | Описание |
|---|---|
| `make logs` | Показать логи всех сервисов |
| `make logs-prod` | Показать логи всех сервисов (Prod) |
| `make logs-web` | Просмотр логов сайта (Nuxt) |
| `make logs-web-prod` | Просмотр логов сайта (Prod) |
| `make logs-app` | Просмотр логов приложения |
| `make logs-app-prod` | Просмотр логов приложения (Prod) |
| `make logs-worker` | Просмотр логов Worker |
| `make logs-worker-prod` | Просмотр логов Worker (Prod) |
| `make logs-migrate-prod` | Просмотр логов миграций (Prod) |
| `make logs-postgres` | Просмотр логов PostgreSQL |
| `make logs-postgres-prod` | Просмотр логов PostgreSQL (Prod) |
| `make logs-redis` | Просмотр логов Redis |
| `make logs-redis-prod` | Просмотр логов Redis (Prod) |
| `make logs-pgadmin` | Просмотр логов pgAdmin |

### Shell-доступ

| Команда | Описание |
|---|---|
| `make shell-web` | Войти в контейнер сайта (Nuxt) |
| `make shell-web-prod` | Войти в контейнер сайта (Prod) |
| `make shell` | Войти в контейнер приложения |
| `make shell-prod` | Войти в контейнер приложения (Prod) |
| `make shell-worker` | Войти в контейнер Worker |
| `make shell-worker-prod` | Войти в контейнер Worker (Prod) |
| `make shell-postgres` | Подключиться к PostgreSQL CLI |
| `make shell-postgres-prod` | Подключиться к PostgreSQL CLI (Prod) |
| `make shell-redis` | Подключиться к Redis CLI |
| `make shell-redis-prod` | Подключиться к Redis CLI (Prod) |

### NestJS, Nuxt, пакеты и миграции

| Команда | Описание |
|---|---|
| `make npm-install` | Установить NPM зависимости (api и web) |
| `make npm-require` | Установить пакет в api (make npm-require PACKAGE=argon2) |
| `make npm` | Запустить команду npm в api (make npm CMD="outdated") |
| `make npm-web-require` | Установить пакет в web (make npm-web-require PACKAGE=@pinia/nuxt) |
| `make npm-web` | Запустить команду npm в web (make npm-web CMD="outdated") |
| `make nest` | Запустить Nest CLI (make nest CMD="g resource users") |
| `make migrate` | Запустить миграции |
| `make migrate-status` | Показать, какие миграции выполнены |
| `make migration-generate` | Создать миграцию по изменениям в schema.ts (make migration-generate NAME=add_users) |
| `make migration-create` | Создать пустую миграцию (make migration-create NAME=fill_roles) |
| `make migration-drop` | Удалить ещё не выполненную миграцию (спросит какую) |
| `make fresh` | Удалить все таблицы и выполнить миграции заново |
| `make test` | Запустить unit-тесты (Vitest) |
| `make test-e2e` | Запустить e2e-тесты |
| `make test-coverage` | Запустить тесты с покрытием кода |
| `make lint` | Проверить код линтером |
| `make info` | Показать информацию о проекте |
| `make validate` | Проверить доступность сервисов по HTTP |

---

## Тестирование

```bash
make test          # unit-тесты, файлы *.spec.ts рядом с кодом
make test-e2e      # тесты через HTTP, папка api/test/
make test-coverage
```

Все три команды проверяют `api/`. Для `web/` тестов в заготовке нет.

E2e-тесты работают с базой разработки. Если тест пишет в базу, заведите для тестов отдельную.

---

## Production-деплой

Перед деплоем проверьте:
- `DB_PASSWORD` и `REDIS_PASSWORD` длинные и случайные. Пустые compose не примет;
- `stop_grace_period` у worker больше самой долгой задачи. Сейчас это 60 секунд;
- настроены резервные копии тома `postgres-data-prod`.

### Dokploy

1. Создайте сервис типа **Compose** и укажите файл `docker-compose.prod.yml`.
2. Перенесите значения из `.env.production` в **Environment**. `WEB_PORT` не нужен: порты наружу не открываются.
3. В **Domains** выберите сервис `nestjs-web-drizzle-nuxt` и порт `3000`. NestJS отдельный домен не нужен: запросы к нему идут через сайт, на `/api/...`. HTTPS и домен берёт на себя Traefik.
4. Если на сервере несколько проектов из этого boilerplate, включите **Isolated Deployments**: имена сервисов у них одинаковые.

Миграции запускаются при каждом деплое сами.

**Если миграция упала,** новая версия не запустится, а старая к этому моменту уже остановлена: сайт не работает до исправления. Каждая миграция идёт в транзакции, поэтому упавшая не оставляет половину изменений. Посмотрите `make logs-migrate-prod` или логи в Dokploy, исправьте миграцию или верните прошлую версию кода и повторите деплой. Рискованную миграцию сначала проверяйте через `make up-prod`.

---

## Архитектура Docker

```text
                 ┌─────────────┐
                 │   Client    │
                 └──────┬──────┘
                        │ :3000
                 ┌──────▼──────┐
                 │  web, Nuxt  │
                 └──────┬──────┘
                        │ /api/** → :3000, внутренняя сеть
                 ┌──────▼──────┐  кладёт задачи   ┌────────────┐
                 │     app     │─────────────────►│ Redis 8.12 │
                 │ NestJS HTTP │                  └─────┬──────┘
                 └──────┬──────┘                        │ забирает
                        │                               │ задачи
                 ┌──────▼──────────┐              ┌─────▼──────┐
                 │ PostgreSQL 18.7 │◄─────────────│   worker   │
                 └──────▲──────────┘              │  + cron    │
                        │                         └────────────┘
                 ┌──────┴──────┐
                 │   migrate   │  один раз перед запуском (prod)
                 └─────────────┘
```

Отдельного веб-сервера нет: Node сам отвечает по HTTP. В разработке NestJS открыт ещё и напрямую, на порту 3001.

---

## Конфигурация сервисов

- **Сайт** (`nestjs-web-drizzle-nuxt`). Готовность проверяется по `/health`. API эта проверка не касается: если он недоступен, сайт работает и показывает ошибку.
- **Приложение** (`nestjs-app-drizzle-nuxt`). Готовность проверяется по `/health/ready`.
- **Worker** (`nestjs-worker-drizzle-nuxt`). HTTP у него нет, поэтому нет и проверки: если процесс упадёт, Docker перезапустит контейнер.
- **Миграции** (`nestjs-migrate-drizzle-nuxt`). Только production. Статус `Exited (0)` для него нормальный.
- **PostgreSQL.** Данные в томе `postgres-data`, в production — `postgres-data-prod`.
- **Redis.** Сохраняет данные на диск. Режим `noeviction`: если память кончится, Redis откажет в записи, но не выбросит задачи.
- **pgAdmin.** Только разработка.

Остановка: `init: true` и запуск через `node` доводят сигнал Docker до приложения, а `enableShutdownHooks()` закрывает соединения. Worker не берёт новые задачи и заканчивает начатую.

---

## Отличия от варианта без Nuxt

Папка `api/` совпадает с `nestjs-starter-drizzle` файл в файл. Отличия только в корне:

| Что | `nestjs-starter-drizzle` | Здесь |
|---|---|---|
| Код NestJS | в корне | в `api/` |
| Сайт | нет | `web/`, сервис `nestjs-web-drizzle-nuxt` |
| Порты в разработке | приложение 3000 | сайт 3000, NestJS 3001 |
| Порт в production | приложение | только сайт |
| Переменные | `APP_PORT` | `WEB_PORT`, `APP_PORT`, `NUXT_API_URL` |
| Команды | — | `logs-web`, `shell-web`, `npm-web`, `npm-web-require` |

Проверить, что `api/` не разошлась с исходной заготовкой:

```bash
diff -r ~/WorkSpace/boilerplates/nestjs/nestjs-starter-drizzle ~/WorkSpace/boilerplates/nestjs/nestjs-starter-drizzle-nuxt/api
```

В ответе должны быть только строки `Only in ...` про файлы корня: compose-файлы, `Makefile`, `.env*` и документацию. Если правили исходную заготовку, скопируйте изменённые файлы в `api/`.

---

## Замены: Fastify, MySQL, без worker

### Fastify вместо Express

Выполните в `api/` `npm install @nestjs/platform-fastify` и измените `api/src/main.ts`:

```ts
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';

const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter());
```

Docker не меняется.

### MySQL вместо PostgreSQL

Делайте в новом проекте, пока нет данных и миграций. Пути к файлам и команды `npm` — внутри `api/`, кроме compose-файлов, `.env` и `Makefile`.

В обоих compose-файлах замените настройки сервиса `nestjs-postgres-drizzle-nuxt`:

```yaml
    image: mysql:8.4
    environment:
      MYSQL_DATABASE: ${DB_DATABASE}
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres-data:/var/lib/mysql # в prod: postgres-data-prod
    healthcheck:
      test: [ "CMD-SHELL", "mysqladmin ping -h 127.0.0.1 -u root -p$$MYSQL_ROOT_PASSWORD" ]
```

Остальные строки сервиса, в том числе `interval` и `retries`, оставьте. В `docker-compose.yml` порт — `"127.0.0.1:${DB_FORWARD_PORT:-5432}:3306"`. Сервис pgAdmin удалите: он работает только с PostgreSQL, поэтому `make validate` покажет для него ✗.

| Где | Что поставить |
|---|---|
| `.env`, `.env.production` | `DB_PORT=3306`, `DB_USERNAME=root` |
| Пакеты | `npm install mysql2 && npm uninstall pg @types/pg` |
| `src/database/schema.ts` | `mysqlTable` из `drizzle-orm/mysql-core`. У `insert` вместо `.returning()` — `.$returningId()` |
| `src/database/database.ts` | `MySql2Database` из `drizzle-orm/mysql2` |
| `src/database/database.options.ts` | `PoolOptions` из `mysql2` вместо `PoolConfig` |
| `src/core/core.module.ts` | `drizzle` из `drizzle-orm/mysql2`, рядом со `schema` добавьте `mode: 'default' as const` |
| `drizzle.config.ts` | `dialect: 'mysql'` |
| `scripts/migrate.mjs` | `drizzle-orm/mysql2` вместо `drizzle-orm/node-postgres`, порт `3306`, закрытие через `await db.$client.promise().end()`. В `status()` — код под таблицей |
| `Makefile`, `fresh` | `MYSQL_PWD="$$MYSQL_ROOT_PASSWORD" mysql -u root -e "DROP DATABASE $$MYSQL_DATABASE; CREATE DATABASE $$MYSQL_DATABASE"` вместо команды `psql` |
| `Makefile`, `shell-postgres` и `shell-postgres-prod` | `sh -c 'MYSQL_PWD="$$MYSQL_ROOT_PASSWORD" mysql -u root "$$MYSQL_DATABASE"'` |

Замена в `scripts/migrate.mjs`, переменные `table` и `rows`:

```js
const [tables] = await db.execute("show tables like '__drizzle_migrations'");
const [rows] = tables.length
  ? await db.execute('select max(created_at) as last from __drizzle_migrations')
  : [[{ last: null }]];
```

MySQL не умеет отменять изменения таблиц. Если миграция упала посередине, первая её часть останется в базе.

### Без worker

Для маленького проекта всё может работать в одном процессе.

1. В `api/src/app.module.ts` добавьте в `imports` строку `ScheduleModule.forRoot()` из `@nestjs/schedule` и модули с обработчиками очереди.
2. Удалите `api/src/worker.ts`, `api/src/worker.module.ts`, `api/tsconfig.worker.json`.
3. Удалите сервис `nestjs-worker-drizzle-nuxt` из обоих compose-файлов и команду `worker:docker` из `api/package.json`.
4. В `Makefile` удалите проверку `worker.ts` в `check-files` и `$(WORKER_SERVICE)` везде, где он стоит рядом с `$(APP_SERVICE)`.

Приложение запускайте в одной копии, иначе расписание сработает несколько раз.

---

## Troubleshooting

### Сайт не открывается
- `make status`, затем `make logs-web`.

### Страница пишет «API не отвечает», или `/api/...` отдаёт 502
- NestJS не запустился: `make logs-app`. Ошибка TypeScript будет там.
- `Config validation error` — в `.env` нет переменной, она названа в сообщении.
- `port is already allocated` — порт занят. Поменяйте его в `.env`.

### `password authentication failed`
PostgreSQL запоминает пароль при первом запуске. Если поменяли `DB_PASSWORD` позже, верните прежний или удалите данные: `make clean`, затем `make setup`.

### `Cannot find module` после установки пакета
Пакет поставлен на хосте, а в контейнере его нет: `make npm-install`.

### Правки кода не применяются
- Проверьте, что в `api/tsconfig.json` есть `watchOptions` из шага 4.
- Посмотрите `make logs-app`: возможно, ошибка компиляции.

### Задачи не выполняются
- `make logs-worker`.
- Обработчик должен быть подключён в `WorkerModule`, а имя очереди — совпадать.

### `relation "..." does not exist`
Миграции не выполнены: `make migrate`.
