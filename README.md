# Agentic To-Do Application (V1)

A Next.js + TypeScript modular monolith task manager with Classic and optional Agentic modes backed by PostgreSQL, Drizzle ORM, and the Vercel AI SDK.

## Prerequisites
- Node.js `v24.x` (tested on `v24.19.0`) and npm `11.x`
- PostgreSQL `16` (local instance)

## Local Setup
1. Copy `.env.example` to `.env` and fill in your local `DATABASE_URL` (and `GEMINI_API_KEY` when enabling Agent mode in Phase 3+).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Validate environment configuration (safe presence/format check):
   ```bash
   npm run check:env
   ```

## Available Scripts
- `npm run dev` — Start local development server
- `npm run build` — Production build
- `npm run lint` — ESLint check
- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`)
- `npm test` — Run Vitest unit/integration tests
- `npm run test:e2e` — Run Playwright E2E tests
- `npm run db:generate` — Generate Drizzle SQL migrations
- `npm run db:migrate` — Apply Drizzle SQL migrations
