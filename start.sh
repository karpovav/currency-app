#!/usr/bin/env bash
set -euo pipefail

# Переходим в папку скрипта — чтобы работало из любой точки
cd "$(dirname "$0")"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()  { echo -e "${GREEN}✓${NC} $1"; }
warn() { echo -e "${YELLOW}⚠${NC} $1"; }
fail() { echo -e "${RED}✗${NC} $1" >&2; exit 1; }

# 1. Проверка Docker
if ! docker info >/dev/null 2>&1; then
  fail "Docker не запущен. Открой Docker Desktop и попробуй снова."
fi
log "Docker работает"

# 2. Проверка .env
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    warn "Создан .env из .env.example — открой и впиши DB_PASSWORD, потом повтори запуск"
    exit 1
  else
    fail "Нет файла .env"
  fi
fi
log "Конфиг .env найден"

# 3. Поднимаем PostgreSQL
log "Поднимаю PostgreSQL..."
docker compose up -d postgres

# 4. Ждём healthy (таймаут 60 секунд)
log "Ожидаю готовности базы..."
for i in $(seq 1 60); do
  status=$(docker inspect --format='{{.State.Health.Status}}' currency_postgres 2>/dev/null || echo "missing")
  if [ "$status" = "healthy" ]; then
    log "База готова"
    break
  fi
  if [ "$i" = "60" ]; then
    fail "База не поднялась за 60 секунд. Смотри: docker compose logs postgres"
  fi
  sleep 1
done

# 5. Зависимости (если нет node_modules)
if [ ! -d node_modules ]; then
  log "Устанавливаю зависимости..."
  npm ci
fi

# 6. Миграции
log "Накатываю миграции..."
npm run migration:run

# 7. Запуск приложения
log "Запускаю приложение на http://localhost:3000"
npm run start:dev
