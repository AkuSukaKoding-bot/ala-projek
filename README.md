# Everline — Daily Streak

Personal & community daily-streak tracking web application built with React, Vite, Tailwind CSS v4, Express, and SQLite (`sql.js`).

## Requirements
- Node.js 20.18+ or 22.12+
- npm

## Run locally (Development)
Start the backend API and Vite dev server in two terminals:

```bash
npm run dev:api
```

```bash
npm run dev -- --host --port 5173
```

Open `http://localhost:5173` (or your LAN IP printed by Vite).

## Production build & single-server hosting
```bash
npm run build
npm start
```

The Node server (`server/index.js`) serves both the `/api/*` endpoints and the built `dist/` frontend on `PORT` (default `3001`), storing data in `data/everline.db`.

## Features
- **Accounts & Ownership Security**: Register/Sign in with `scrypt` password hashing and `HttpOnly` HMAC-signed session cookies. Each user can only ignite, edit, or delete their own streak (`user_id` enforced on the server), plus optional **Guest (Local only)** mode.
- **Global Leaderboard**: Live database-backed ranking across registered accounts with Follow filters.
- **Flame Ignition Animations**: Layered fire & ember animation whenever a check-in increases your streak.
- **Overview, My Streak, Calendar, Analytics, Achievements, Settings**: Full responsive desktop & mobile views.
