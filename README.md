# NestJS Boilerplate (NestJS + Drizzle + Nuxt + PostgreSQL + Redis)

Универсальный boilerplate для проектов на **NestJS** и **Nuxt** с базой через **Drizzle**, очередью задач и расписанием в Docker-окружении.

## 🚀 Основные возможности

*   **Современный стек:**
    *   **Nuxt 4** — сайт с серверным рендерингом. Браузер видит один адрес, запросы `/api/**` Nuxt передаёт в NestJS.
    *   **Node.js 24 LTS** и **NestJS 12** — вся логика и база. Приложение само отвечает по HTTP, отдельный веб-сервер не нужен.
    *   **PostgreSQL 18.7** — основная база данных, структура меняется только миграциями.
    *   **Redis 8.12** — очередь задач BullMQ.
*   **Worker:** отдельный процесс для очереди и расписания, чтобы тяжёлые задачи не тормозили запросы.
*   **Разделение окружений:** **Development** (правки кода применяются сразу, pgAdmin, отладчик) и **Production** (multi-stage сборка, только рабочие зависимости, запуск не от root).
*   **Миграции отдельным шагом:** в production выполняются один раз перед запуском новой версии.
*   **Корректная остановка:** начатая задача доделывается, соединения закрываются.
*   **Инструменты разработки:** pgAdmin 4, отладчик Node, Makefile для всех операций.

## 🎯 Для каких проектов

| Что делаете | Режим сайта |
|---|---|
| Интернет-магазин, объявления, новости, соцсеть: данные меняются, поисковики нужны | **SSR**, включён сразу |
| Сайт с разделами разного вида: магазин с блогом и админкой, сервис с лендингом и кабинетом | **Hybrid** |
| Сайт с редкими изменениями, а бэкенд нужен для форм и заявок | **SSG** |
| Админка, CRM, личный кабинет | **SPA**, но проще взять `nestjs-starter-typeorm-vue` |
| Только API: мобильное приложение, бот | `nestjs-starter-drizzle`, без сайта |
| Сайт без своего бэкенда | `nuxt-starter-*`, без NestJS |

Одна заготовка работает во всех четырёх режимах: меняется только `web/nuxt.config.ts`, а Docker, команды и NestJS остаются прежними. Подробная настройка каждого — в [SETUP.md](SETUP.md), раздел «Режимы сайта: SSR, Hybrid, SSG, SPA».

## 📂 Структура проекта

*   `api/` — NestJS: код, Dockerfile, миграции.
*   `web/` — Nuxt: страницы, Dockerfile.
*   `docker-compose.yml` — разработка.
*   `docker-compose.prod.yml` — production на сервере.
*   `docker-compose.prod.local.yml` — добавка для запуска production на своей машине.
*   `Makefile` — главный пульт управления проектом.

Это не готовое приложение: файлы копируются в новый проект.

## 🛠 Быстрый старт (Development)

1.  Создайте проекты NestJS и Nuxt — шаг 1 в [SETUP.md](SETUP.md).
2.  Скопируйте в папку проекта файлы boilerplate — шаг 2 в [SETUP.md](SETUP.md).
3.  Установите пакеты и добавьте команды — шаг 3 в [SETUP.md](SETUP.md).
4.  Настройте окружение и запустите:
    ```bash
    cp .env.example .env
    make setup
    ```

## 💻 Основные команды (Makefile)

*   `make up` / `make down` — запустить и остановить проект.
*   `make up-prod` — запустить production локально.
*   `make nest CMD="g resource users"` — выполнить команду Nest CLI.
*   `make npm-require PACKAGE=argon2` — установить пакет.
*   `make migration-generate NAME=add_users` — создать миграцию по изменениям в schema.ts.
*   `make migrate` — выполнить миграции.
*   `make npm-web-require PACKAGE=@pinia/nuxt` — установить пакет для сайта.
*   `make logs-web`, `make logs-app`, `make logs-worker` — логи.
*   `make shell` — войти в контейнер приложения.
*   `make validate` — проверить, что всё отвечает.
*   `make help` — все команды.

## 🔗 Доступы (Default)

*   **Сайт:** [http://localhost:3000](http://localhost:3000)
*   **NestJS напрямую:** [http://localhost:3001/health/ready](http://localhost:3001/health/ready)
*   **pgAdmin:** [http://localhost:8080](http://localhost:8080) — `admin@example.com` / `admin`
*   **PostgreSQL:** `localhost:5432` — `postgres` / `password`
*   **Redis:** `localhost:6379` — пароль `password`
*   **Отладчик Node:** `localhost:9229`

---
*Подробная инструкция по установке и настройке находится в [SETUP.md](SETUP.md).*
