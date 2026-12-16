# Local Development Guide — Agentic To-Do (V1)

## 1. Prerequisites
- Node.js `v24.x` and npm `11.x`
- Local PostgreSQL `16` instance

## 2. Environment Setup
1. Copy `.env.example` to `.env`:
   - Set `DATABASE_URL` to your local PostgreSQL database (e.g., `postgresql://postgres:<password>@localhost:5432/agentic_todo`).
   - Set `APP_TIMEZONE` (e.g., `Asia/Kolkata` or `UTC`).
   - Optional for Classic mode, required for Agent mode: set `AI_PROVIDER=google`, `AI_MODEL=gemini-2.5-flash`, and `GEMINI_API_KEY`.
2. Validate configuration safely:
   ```bash
   npm run check:env
   ```

## 3. Database Migrations
1. Generate migrations after schema edits: `npm run db:generate`
2. Apply migrations to your local database: `npm run db:migrate`

## 4. Running & Testing
- Start dev server: `npm run dev`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit & API tests (no network/LLM needed): `npm test`
- Live PostgreSQL repository integration test: set `TEST_DATABASE_URL` and run `npm test`
- Production build: `npm run build`
