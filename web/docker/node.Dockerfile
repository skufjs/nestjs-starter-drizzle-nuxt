# ==============================================================================
# Многоэтапный образ Node.js для Nuxt — Node 24 LTS (Debian slim)
# ==============================================================================
# Context: папка web/
# Stages:
#   node-base    — общая база: рабочая папка, пользователь, порт
#   development  — dev-среда: все зависимости, код монтируется с хоста, HMR
#   build        — сборка сайта в .output/
#   production   — prod-образ: только .output/, node_modules внутри неё
# ==============================================================================

FROM node:24.24.0-trixie-slim AS node-base

# Без анонимной статистики Nuxt
ENV NUXT_TELEMETRY_DISABLED=1

WORKDIR /app
RUN chown node:node /app
USER node

EXPOSE 3000

# ==============================================================================
# Development образ: код приходит с хоста, node_modules живут в томе
# ==============================================================================
FROM node-base AS development

ENV NODE_ENV=development
# Слушать все адреса контейнера, иначе сайт не откроется с хоста
ENV HOST=0.0.0.0

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

CMD ["npm", "run", "dev"]

# ==============================================================================
# Сборка сайта
# ==============================================================================
FROM node-base AS build

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . ./
RUN npm run build

# ==============================================================================
# Production образ
# ==============================================================================
FROM node-base AS production

ENV NODE_ENV=production

COPY --chown=node:node --from=build /app/.output ./.output

# node напрямую, а не через npm: иначе сигнал остановки не дойдёт до сервера
CMD ["node", ".output/server/index.mjs"]
