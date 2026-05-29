# Meeting Cost Calculator

Simple full-stack app (Express + local JSON storage) with a static frontend to estimate meeting cost and provide a basic recommendation.

Quick start

1. Install dependencies

```bash
npm install
```

2. Start the app

```bash
npm start
```

Open http://localhost:3000

Environment variables

- `PORT` — HTTP port for the app

API

- `POST /api/meetings` — save meeting
- `GET  /api/meetings` — list saved meetings
