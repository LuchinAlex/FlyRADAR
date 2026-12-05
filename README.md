# FlyRADAR

AR-радар самолётов: наведите телефон на небо и увидите борта, которые сейчас над вами. Данные
приходят с OpenSky Network, AR-слой рисуется в браузере — без нативной сборки.

[![ci](https://github.com/LuchinAlex/FlyRADAR/actions/workflows/ci.yml/badge.svg)](https://github.com/LuchinAlex/FlyRADAR/actions/workflows/ci.yml)

## Что уже работает

- **2D-радар** — карта и список бортов в радиусе 150 км от выбранной точки.
- **AR-режим** — камера, датчик ориентации и подписи самолётов поверх изображения. Радиус
  настраивается от 10 до 250 км; борта в кадре получают карточку, а стрелки по краям подсказывают,
  куда повернуть камеру.
- **Демо-режим** — без ключей OpenSky приложение работает на сгенерированных рейсах.
- **Серверный прокси** — ключи OpenSky не попадают в браузер; ответы кэшируются на 12 секунд.
- **Ограничение запросов** — 30 запросов в минуту на клиента.

## Быстрый старт

Требования: Node.js 22+, npm 10+.

```bash
npm install
cp .env.example .env.local   # заполните, если нужны live-данные OpenSky
npm run dev
```

Откройте http://localhost:3000.

### Ключи OpenSky

1. Зарегистрируйтесь на https://opensky-network.org/.
2. Создайте API-клиент в личном кабинете.
3. Положите значения в `.env.local`:

```bash
OPENSKY_CLIENT_ID=your-client-id
OPENSKY_CLIENT_SECRET=your-client-secret
```

Без ключей приложение автоматически переходит в демо-режим.

## Команды

| Команда | Что делает |
|---|---|
| `make install` | Установка зависимостей по lockfile |
| `make dev` | Дев-сервер |
| `make lint` | ESLint |
| `make typecheck` | Генерация типов роутов и `tsc --noEmit` |
| `make test` | Юнит-тесты (Vitest) |
| `make build` | Продакшен-сборка |
| `make check` | lint + typecheck + test + build |
| `make e2e` | Сборка и Playwright-тесты |

Для локального `make e2e` один раз установите браузер: `npx playwright install chromium`.

## Архитектура

```text
src/
├─ app/
│  ├─ page.tsx              # лендинг
│  ├─ radar/page.tsx        # 2D-радар
│  ├─ ar/page.tsx           # AR-режим
│  └─ api/flights/route.ts  # прокси OpenSky + лимит запросов
├─ components/flight-list.tsx
├─ features/radar/radar-map.tsx
└─ lib/
   ├─ geo.ts                # пеленг, дистанция, угол места, проекция
   ├─ flights.ts            # схема рейса, разбор OpenSky, демо-данные
   ├─ opensky.ts            # токен, bbox, кэш
   ├─ client-api.ts
   ├─ rate-limit.ts
   └─ use-*.ts              # хуки геолокации и ориентации
```

Ключевая логика (`src/lib/geo.ts`, `src/lib/flights.ts`) не зависит от браузера и покрыта
юнит-тестами. UI-поток проверяется Playwright-тестами.

## Деплой

Проект рассчитан на Vercel: импортируйте репозиторий, добавьте `OPENSKY_CLIENT_ID` и
`OPENSKY_CLIENT_SECRET` в Environment Variables. Камера и датчик ориентации требуют HTTPS —
на Vercel это работает из коробки.

## Ограничения

- AR-проекция использует упрощённую модель (горизонт по центру кадра, без гироскопической
  стабилизации).
- Лимит запросов хранится в памяти инстанса; при горизонтальном масштабировании нужен Redis.
- Тайлы OpenStreetMap подходят для разработки и демо; для продакшена нужен свой tile-провайдер.

## Лицензия

MIT — см. [LICENSE](./LICENSE).
