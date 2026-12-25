# ==============================================================================
# Многоэтапный образ Node.js для NestJS — Node 24 LTS (Debian slim)
# ==============================================================================
# Context: корень проекта (.)
# Stages:
#   node-base    — общая база: рабочая папка, пользователь, порт
#   development  — dev-среда: все зависимости, код монтируется с хоста
#   build        — компиляция TypeScript в dist/
#   production   — prod-образ: dist/ и только рабочие зависимости
#
# Почему slim, а не alpine: часть пакетов Node с нативным кодом не имеет
# готовых сборок под Alpine (musl) и ломается или собирается из исходников.
# ==============================================================================

FROM node:24.24.0-trixie-slim AS node-base

WORKDIR /app
RUN chown node:node /app
USER node

EXPOSE 3000

# ==============================================================================
# Development образ: код приходит с хоста, node_modules живут в томе
# ==============================================================================
FROM node-base AS development

ENV NODE_ENV=development

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

# 9229 — отладчик Node
EXPOSE 9229

CMD ["npm", "run", "start:docker"]

# ==============================================================================
# Сборка: TypeScript -> dist/
# ==============================================================================
FROM node-base AS build

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . ./
RUN npm run build

# ==============================================================================
# Production образ: один на приложение, worker и миграции
# ==============================================================================
FROM node-base AS production

ENV NODE_ENV=production

# Только рабочие зависимости: без TypeScript, тестов и линтера
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node --from=build /app/dist ./dist
# Миграции: SQL-файлы и скрипт, который их выполняет
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node scripts/migrate.mjs ./scripts/

# node напрямую, а не через npm: иначе сигнал остановки не дойдёт до приложения
CMD ["node", "dist/main.js"]
