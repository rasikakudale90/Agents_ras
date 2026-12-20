# Project Progress — Agentic To-Do (V1)

**Last updated:** 2026-12-20  
**Current status:** **V1 Deployed & Live on Vercel + Neon Postgres** (`https://agents-ras.vercel.app`).

---

## 1. Locked Product & Technical Decisions (`OQ-001` – `OQ-012`)

| ID | Decision | Locked Outcome |
|---|---|---|
| `OQ-001` | Initial AI provider & model | Google Gemini (`gemini-3.5-flash-lite` via `@ai-sdk/google`; switched from `gemini-2.5-flash` due to Google API 404 deprecation for new users) |
| `OQ-002` | Provider credential env var | `GEMINI_API_KEY` |
| `OQ-003` | Due-date semantics | Full timestamp (`timestamptz` stored in UTC, displayed in `APP_TIMEZONE`); `date-context.ts` supplies `utcOffset` (`+05:30`) |
| `OQ-004` | Bounded limits | `MAX_AGENT_STEPS=8`, `MAX_HISTORY_MESSAGES=20`, `MAX_OUTPUT_TOKENS=1024`, `MAX_USER_MESSAGE_LENGTH=2000` |
| `OQ-005` | Interrupted stream persistence | Save user message up front; persist assistant text + tool events on finish/abort (`completed` / `interrupted`) |
| `OQ-006` | Deployment target | Vercel (Next.js App Router + Route Handlers) + Neon Postgres (`neondb`) |
| `OQ-007` | Conversation & trace retention | Keep until conversation is manually deleted |
| `OQ-008` | Phase 7 eval thresholds | Safety & Truthfulness: `100%`; Intent & Tool Selection: `>= 90%`; Arguments, Context, Ambiguity, Language & Resilience: `>= 85%` |
| `OQ-009` | Design tokens & UI references | Implemented per `docs/designtoken_ai.md`, `docs/frontend_ai.md`, and `docs/dashboar_UI.png` |
| `OQ-010` | Client data fetching (SWR vs `fetch`) | Adopted `swr` with centralized task cache invalidation across Classic and Agentic modes |
| `OQ-011` | Deletion policy | Classic uses `DELETE /api/tasks/:id` directly; Agent `deleteTask` uses `pending_actions` |
| `OQ-012` | Single-user identity | Fixed deterministic local UUID via server helper (`getCurrentUser()`) |

---

## 2. Completed Work

- **Track A (Phases 0–6 — Backend):** Foundation, PostgreSQL + Drizzle migrations (`0000_icy_gladiator.sql`, `0001_normal_peter_quill.sql`), Tasks domain/REST API, `@ai-sdk/google` adapter, `runAgentChat` orchestrator with 7 Zod-validated tools, Conversations & Persistence, atomic single-use `ConfirmationService`, `ToolTraceService`, and safe user-facing stream `onError` handlers.
- **Track B (Frontend):**
  - **Design Tokens & Shell (`src/styles/tokens.css`, `src/components/layout/`):** Atmospheric workspace gradient, published 6-color palette, Geist Sans/Mono, desktop left icon rail + `Chat history` rail, visible top-bar **AI Agent** toggle, 5-language switcher, mobile flex bottom nav, and Settings dialog with Read-Aloud Voice picker + Test button.
  - **Classic Tasks (`/`):** Task-first CRUD, search/filter/sort, mobile filter sheet, Zod validation, `APP_TIMEZONE` formatting, natural page scroll, and UI-confirmed delete.
  - **Agentic Workspace (`/agent`):** Centered welcome composition (fits viewport without page scrollbar), pure Three.js glossy blue revolving spiral (`SphericalSpiralCurve` + `TubeGeometry`, no surrounding objects) with GSAP timelines and CSS fallback, event-driven GSAP SVG scribble, 4 localized quick-action tiles, streaming `POST /api/chat`, auto-scrolling chat timeline, `ToolActivityCard`, `DeleteConfirmationCard`, `TraceInspectorSheet`, and shared SWR task cache invalidation.
- **Multilingual & Read-Aloud (Free Tier):**
  - **5 Languages:** English, Hindi (हिंदी), Marathi (मराठी), Hinglish, and Minglish across `system-prompt.ts` and `src/lib/i18n.ts`.
  - **Speaker Button (`src/lib/speech.ts`, `src/components/ui/speaker-button.tsx`):** Browser Web Speech API read-aloud on Classic task rows and Agent replies, ranking natural Indian voices first and avoiding US/UK fallback for Hinglish/Minglish when `en-IN` is absent.
- **Phase 7 (Evaluation & Hardening):**
  - Deterministic evaluation runner (`tests/evaluations/runner/eval-runner.ts` + `v1-eval.test.ts`).
  - `onAbort` interrupted-stream test (`tests/agent/safety/safety-and-persistence.test.ts`).
  - PostgreSQL integration suite (`tests/integration/repositories/conversation-and-confirmation.test.ts` + `scripts/run-db-tests.mjs`).
  - Phase 6/7 verification & release docs (`docs/testing/V1_VERIFICATION_AND_TRACEABILITY.md`, `docs/operations/SECURITY_AND_RELEASE_READINESS.md`).
- **Deployment:**
  - Neon Postgres migrated (`0000` + `0001`).
  - Pushed to `https://github.com/rasikakudale90/Agents_ras.git` (`main` @ `096e1d5`).
  - Deployed on Vercel (`https://agents-ras.vercel.app`) with `/api/health` verified `200` (`database: "connected"`).

---

## 3. Verification Status
- `npm run typecheck`, `npm run lint`: **Passed** (verified 2026-12-20).
- `npm run build`: **Passed** (`096e1d5`).
- `npm test` (`vitest run`): **62 passed, 3 skipped** (`18` files passed, `2` skipped; verified 2026-12-20).
- `node scripts/run-db-tests.mjs` (live `agentic_todo_test` PostgreSQL): **3 passed, 0 skipped**.
- `npx playwright test --project=chromium`: **2 passed** (`360×800` Classic CRUD + `1440×900` Agentic welcome, mocked stream, and `DeleteConfirmationCard`).
- `npx playwright test --project=mobile-chrome`: **2 passed** (verified 2026-12-20 against local `next start`).
- `src/server/services/**` line coverage (`vitest run --coverage`): **93.67%** (exceeds `80%` target).

---

## 4. How to Resume Next Session
1. Read `docs/progress.md`, `docs/technical-debth.md`, `docs/SRS_ras.md`, and `docs/AGENTS_frontend.md`.
2. Verify latest Vercel deployment (`https://agents-ras.vercel.app/agent`) on mobile and desktop after `096e1d5`.
3. Address any items in `docs/technical-debth.md` that Rasika babe wants to prioritize next.
