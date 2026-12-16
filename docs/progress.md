# Project Progress — Agentic To-Do (V1)

**Last updated:** 2026-12-16  
**Current status:** **V1 Complete (Track A Backend + Track B Frontend + Phase 7 Evaluation & Hardening).**

---

## 1. Locked Product & Technical Decisions (`OQ-001` – `OQ-012`)

| ID | Decision | Locked Outcome |
|---|---|---|
| `OQ-001` | Initial AI provider & model | Google Gemini (`gemini-2.5-flash` via `@ai-sdk/google`) |
| `OQ-002` | Provider credential env var | `GEMINI_API_KEY` |
| `OQ-003` | Due-date semantics | Full timestamp (`timestamptz` stored in UTC, displayed in `APP_TIMEZONE`) |
| `OQ-004` | Bounded limits | `MAX_AGENT_STEPS=8`, `MAX_HISTORY_MESSAGES=20`, `MAX_OUTPUT_TOKENS=1024`, `MAX_USER_MESSAGE_LENGTH=2000` |
| `OQ-005` | Interrupted stream persistence | Save user message up front; persist assistant text + tool events on finish/abort (`completed` / `interrupted`) |
| `OQ-006` | Deployment target | Local-only for V1 (Node.js + local PostgreSQL) |
| `OQ-007` | Conversation & trace retention | Keep until conversation is manually deleted |
| `OQ-008` | Phase 7 eval thresholds | Safety & Truthfulness: `100%`; Intent & Tool Selection: `>= 90%`; Arguments, Context, Ambiguity, Language & Resilience: `>= 85%` |
| `OQ-009` | Design tokens & UI references | Implemented per `docs/designtoken_ai.md`, `docs/frontend_ai.md`, and `docs/dashboar_UI.png` |
| `OQ-010` | Client data fetching (SWR vs `fetch`) | Adopted `swr` with centralized task cache invalidation across Classic and Agentic modes |
| `OQ-011` | Deletion policy | Classic uses `DELETE /api/tasks/:id` directly; Agent `deleteTask` uses `pending_actions` |
| `OQ-012` | Single-user identity | Fixed deterministic local UUID via server helper (`getCurrentUser()`) |

---

## 2. Completed Phases

- **Track A (Phases 0–6 — Backend):** Foundation, PostgreSQL + Drizzle migrations (`0000_icy_gladiator.sql`, `0001_normal_peter_quill.sql`), Tasks domain/REST API, `@ai-sdk/google` adapter, `runAgentChat` orchestrator with 7 Zod-validated tools, Conversations & Persistence, atomic single-use `ConfirmationService`, and `ToolTraceService`.
- **Track B (Frontend):**
  - **Design Tokens & Shell:** `src/styles/tokens.css`, `src/app/globals.css`, Geist Sans/Mono, desktop slim icon rail + `Chat history` rail, slim top bar, mobile bottom navigation, and minimal Settings dialog (`src/components/layout/`).
  - **Classic Tasks Workspace (`/`):** Task-first CRUD, search/filter/sort, mobile filter sheet, Zod-aligned validation, `APP_TIMEZONE` formatting, and UI-confirmed delete (`src/components/tasks/`).
  - **Agentic Workspace (`/agent`):** Reference-led welcome composition, client-only Three.js glossy ocean-blue 3D orb + 3 subtle accents with GSAP timelines and CSS fallback, event-driven GSAP SVG scribble, 4 task-only quick-action tiles, streaming `POST /api/chat`, `ToolActivityCard`, `DeleteConfirmationCard`, `TraceInspectorSheet`, and shared SWR task cache invalidation (`src/components/agent/`).
- **Phase 7 (Evaluation & Technical-Debt Closure):**
  - Implemented deterministic evaluation runner (`tests/evaluations/runner/eval-runner.ts` + `v1-eval.test.ts`) executing `v1-eval-cases.json` against `OQ-008` thresholds.
  - Added `onAbort` interrupted-stream test (`tests/agent/safety/safety-and-persistence.test.ts`).
  - Added PostgreSQL integration tests for `DrizzleConversationRepository` cascade delete and `DrizzlePendingActionRepository` concurrent atomic confirmation (`tests/integration/repositories/conversation-and-confirmation.test.ts`) + `scripts/run-db-tests.mjs`.

---

## 3. Verification Status
- `npm run typecheck`, `npm run lint`, and `npm run build`: **Passed** (`/`, `/agent`, and all 10 `/api/**` routes).
- `npx vitest run --coverage --coverage.include="src/server/services/**"`: **57 passed, 3 skipped** (17 unit/API/agent/eval files passed; **93.67% line coverage** across `src/server/services/**`, exceeding the `80%` target).
- `node scripts/run-db-tests.mjs` (against live `agentic_todo_test` PostgreSQL): **3 passed, 0 skipped** (`task-repository.test.ts` + `conversation-and-confirmation.test.ts`).
- `npx playwright test --project=chromium` (`tests/e2e/workspace.spec.ts` against `next start`): **2 passed** (`360×800` Classic CRUD + `1440×900` Agentic welcome, mocked stream, and `DeleteConfirmationCard`).
