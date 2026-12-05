# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/),
версии — по [SemVer](https://semver.org/lang/ru/).

## [Unreleased]

### Added

- Каркас приложения: Next.js 15, TypeScript strict, Tailwind CSS.
- 2D-радар с картой MapLibre и списком бортов.
- AR-режим с камерой, датчиком ориентации и проекцией целей на экран.
- Настраиваемый радиус AR-режима (10–250 км) и подсказки по краям экрана, куда повернуть камеру.
- Траектории бортов в AR-слое по наблюдениям текущей сессии.
- Серверный прокси OpenSky с кэшем и лимитом запросов.
- Демо-режим без ключей OpenSky.
- Юнит-тесты (Vitest) и e2e-тесты (Playwright).
- CI: lint, typecheck, test, build, e2e, dependency review.
