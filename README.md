# agentic · desktop

Десктоп-клиент agentic. Electron-окно с Nuxt 4 SPA внутри.

## Архитектура

- **Renderer** — Nuxt 4 + Nuxt UI 4 (`ssr: false`), общается с backend по HTTP.
- **Electron main** (`electron/main.cjs`) — создаёт окно; в dev грузит `http://localhost:4000`, в prod — статический бандл из `.output/public`.
- **Preload** (`electron/preload.cjs`) — пробрасывает в renderer безопасный `window.agentic` (platform, versions).

```
app/
├── assets/css/main.css     # Nuxt UI + Tailwind CSS 4 + базовые стили
├── components/             # AppSidebar, AppModal, TaskCard, TaskModal
├── plugins/                # api.ts (ofetch+refresh), auth.client.ts (init сессии)
├── layouts/                # default (sidebar), auth (центр)
├── middleware/             # auth.global.ts (гард маршрутов)
├── pages/                  # login, register, index, projects/[id]
├── stores/                 # auth, workspaces, projects, board (Pinia)
└── types/                  # типы API
```

## Запуск (dev)

Требуется запущенный backend (`../backend`, порт 3001) и БД (`docker compose up -d` в корне репозитория).

```bash
npm install
npm run dev        # Nuxt (4000) + Electron окно одновременно
```

Отдельно:

```bash
npm run dev:nuxt       # только dev-сервер Nuxt на :4000
npm run dev:electron   # ждёт :4000 и открывает окно Electron
```

## Сборка (prod)

```bash
npm run build              # nuxt generate → .output/public
npm run start:electron     # окно Electron на статике
```

## Адрес API

Задаётся в `nuxt.config.ts` → `runtimeConfig.public.apiBase` (по умолчанию `http://localhost:3001/api`).
