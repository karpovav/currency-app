# Currency App

REST API курсов валют на **NestJS**. Приложение ходит в публичное
[open.er-api.com](https://open.er-api.com/) (без ключа и регистрации), сохраняет
курсы в **PostgreSQL** (Docker) и отдаёт их по HTTP. Обновление — автоматически
раз в час по cron.

## Стек

- NestJS · TypeORM · PostgreSQL 17 (Docker Compose)
- `@nestjs/axios` — HTTP-клиент к внешнему API
- `@nestjs/schedule` — cron-обновление курсов
- `class-validator` / `class-transformer` — валидация query-параметров
- TypeORM migrations — версионируемая схема БД

## Быстрый старт

### 🚀 Один клик

```bash
cp .env.example .env   # вписать свой DB_PASSWORD
./start.sh
```

Скрипт сам проверит Docker, поднимет PostgreSQL, дождётся готовности базы,
установит зависимости (если их нет), накатит миграции и запустит приложение
в watch-режиме на http://localhost:3000.

### 🔧 Вручную (контроль каждого шага)

```bash
cp .env.example .env      # вписать свой DB_PASSWORD
docker compose up -d
docker compose ps         # дождаться статуса (healthy)
npm ci
npm run migration:run
npm run start:dev
```

> ⚠️ Порядок важен: миграции обязательны, так как `synchronize` выключен.
> Без них приложение упадёт с `relation "currencies" does not exist`.

## start.sh — что делает

| Шаг | Действие |
|---|---|
| 1 | Проверяет, что Docker запущен |
| 2 | Проверяет `.env`; если нет — копирует из `.env.example` и просит вписать пароль |
| 3 | Поднимает PostgreSQL (`docker compose up -d`) |
| 4 | Ждёт статуса `healthy` (до 60 секунд) |
| 5 | `npm ci`, если нет `node_modules` |
| 6 | `npm run migration:run` (идемпотентно) |
| 7 | `npm run start:dev` |

Скрипт безопасен к повторным запускам: база уже поднята — пропустит, миграции
уже накатаны — пропустит. Работает из любой директории (сам делает `cd` в папку
проекта).

## Переменные окружения

| Переменная | Пример | Описание |
|---|---|---|
| `DB_HOST` | `localhost` | Хост БД (в Docker-сети — `postgres`) |
| `DB_PORT` | `5432` | Порт |
| `DB_USERNAME` | `postgres` | Пользователь |
| `DB_PASSWORD` | `supersecret123` | Пароль |
| `DB_NAME` | `currency_db` | Имя базы |

## API

Все курсы выражены **относительно USD**: за 1 USD дают `rate` единиц валюты
`code`. Кросс-курс считается как `rate(to) / rate(from)`.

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

Правила:

- Не редактировать уже применённые миграции.
- После `revert` удалять откатанный файл, если он больше не нужен.
- Перед коммитом прогонять `migration:generate` — пустой diff означает, что
  код и схема согласованы.

## Docker

```bash
docker compose up -d          # поднять БД
docker compose logs -f postgres
docker compose down           # остановить (данные в томе сохраняются)
docker compose down -v        # удалить вместе с данными (полный сброс)
```

## Структура

```
.
├── docker-compose.yml           # PostgreSQL (с healthcheck и томом)
├── start.sh                     # однокомандный bootstrap
├── .env.example                 # шаблон переменных окружения
├── src/
│   ├── currency/
│   │   ├── currency.controller.ts   # HTTP-эндпоинты
│   │   ├── currency.service.ts      # синхронизация с API, фильтры, конвертация, cron
│   │   ├── dto/                     # валидация query-параметров
│   │   └── entities/                # TypeORM-сущности
│   ├── migrations/                  # версия схемы БД
│   ├── data-source.ts               # конфиг TypeORM для CLI
│   └── app.module.ts
└── README.md
```

## Примечания

- Источник курсов — бесплатный `open.er-api.com`, ключ API не требуется.
- `synchronize` в TypeORM намеренно выключен: схемой управляют только миграции.
- `onModuleInit` загружает курсы при старте; если база недоступна — приложение
  не падает, а подхватит данные по cron (`EVERY_HOUR`) или через
  `POST /currencies/sync`.
