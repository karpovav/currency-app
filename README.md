# Currency App

REST API курсов валют на **NestJS**. Приложениe ходит в публичнoe [open.er-api.com](https://open.er-api.com/),⁭ сохраняет курсы в **PostgreSQL** (в Docker) и отдаёт их по HTTP. Обновление по расписанию — раз в час.

## Стек
- NestJS 10 · TypeORM · PostgreSQL 17 (Docker Compose)
- @nestjs/axios — HTTP-клиент к внешнему API
- @nestjs/schedule — cron-обновление
- class-validator — валидация query-параметров
- TypeORM migrations — управление схемой

## Быстрый старт

```bash
# 1. Настроить окружение
cp .env.example .env      # вписать свой DB_PASSWORD

# 2. Поднять базу и дождаться (healthy)
docker compose up -d
docker compose ps

# 3. Установить зависимости и накатить схему
npm ci
npm run migration:run

# 4. Запустить приложение
npm run start:dev
```

> ⚠️ Порядок важен: миграции обязательны (`synchronize` выключен), иначе
> приложение упадёт с `relation "currencies" does not exist`.

## Переменные окружения

| Переменная | Пример | Описание |
|---|---|---|
| `DB_HOST` | `localhost` | Хост БД (в Docker-сети — `postgres`) |
| `DB_PORT` | `5432` | Порт |
| `DB_USERNAME` | `postgres` | Пользователь |
| `DB_PASSWORD` | `supersecret123` | Пароль |
| `DB_NAME` | `currency_db` | Имя базы |

## API

Все курсы выражены **относительно USD**: за 1 USD дают `rate` единиц валюты `code`.⁬
Кросс-курс считается как `rate(to) / rate(from)`.

### Получить все курсы

```bash
curl http://localhost:3000/currencies
```

```json
[
  { "code": "EUR", "rate": 0.852, "baseCurrency": "USD", "updatedAt": "2026-12-28T04:35:12.000Z" },
  { "code": "RUB", "rate": 78.4,  "baseCurrency": "USD", "updatedAt": "2026-12-28T04:35:12.000Z" }
]
```

### Фильтр по кодам

```bash
curl "http://localhost:3000/currencies?codes=EUR,RUB,GBP"
```

### Одна валюта

```bash
curl http://localhost:3000/currencies/EUR
```

Регистр не важен (`eur` = `EUR`). Если валюты нет — `404`:

```bash
curl http://localhost:3000/currencies/xyz
# { "statusCode": 404, "message": "Валюта XYZ не найдена" }
```

### Конвертация (кросс-курс)

```bash
curl "http://localhost:3000/currencies/convert?from=EUR&to=RUB&amount=100"
```

```json
{ "from": "EUR", "to": "RUB", "amount": 100, "rate": 92.018781, "result": 9201.88 }
```

`amount` необязателен — по умолчанию `1`. Некорректный ввод → `400`:

```bash
curl "http://localhost:3000/currencies/convert?from=EUR&to=RUB&amount=abc"
# { "statusCode": 400, "message": ["amount должен быть числом"] }
```

### Принудительно обновить курсы из API

```bash
curl -X POST http://localhost:3000/currencies/sync
# "Успешно обновлено 157 курсов."
```

## Полезные флаги

```bash
curl -i  http://localhost:3000/currencies          # показать HTTP-статус
curl -s  http://localhost:3000/currencies | jq     # красивый вывод
curl -s  http://localhost:3000/currencies | jq '.[] | select(.code=="RUB")'
```

> В zsh/bash параметры с `&` **обязательно** берите в кавычки, иначе команда
> уйдёт в фон.

## Миграции

```bash
npm run migration:generate -- src/migrations/Name   # создать по diff сущностей
npm run migration:run                               # накатить
npm run migration:revert                            # откатить последнюю
npm run typeorm -- migration:show                   # статус: [X] применена / [ ] нет
```

Правила: не редактировать применённые миграции; после `revert` удалять
откатанный файл, если он больше не нужен; перед коммитом прогонять
`migration:generate` — пустой diff означает, что код и схема согласованы.

## Docker

```bash
docker compose up -d          # поднять БД
docker compose logs -f postgres
docker compose down           # остановить (данные в томе сохраняются)
docker compose down -v        # удалить вместе с данными
```

## Структура

```
src/
├── currency/
│   ├── currency.controller.ts   # HTTP-эндпоинты
│   ├── currency.service.ts      # синхронизация с API, фильтры, конвертация, cron
│   ├── dto/                     # валидация query-параметров
│   └── entities/                # TypeORM-сущности
├── migrations/                  # версия схемы БД
├── data-source.ts               # конфиг TypeORM для CLI
└── app.module.ts
