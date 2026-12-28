# Currency App

NestJS + PostgreSQL (Docker) + TypeORM. Курсы валют с open.er-api.com, обновление раз в час.

## Запуск
1. `cp .env.example .env` — задать свой пароль
2. `docker compose up -d` — дождаться (healthy)
3. `npm ci`
4. `npm run migration:run`
5. `npm run start:dev`

## API
- `GET /currencies?codes=EUR,RUB` — курсы (все или выбранные)
- `GET /currencies/:code` — одна валюта
- `GET /currencies/convert?from=EUR&to=RUB&amount=100` — конвертация
- `POST /currencies/sync` — обновить курсы вручную
