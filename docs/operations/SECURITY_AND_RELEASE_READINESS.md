# Niyojan (V1) — Security, Privacy & Release Readiness Report

**Date:** 2026-12-20  
**Scope:** Phase 6 Security/Privacy Review & Phase 7 Release Readiness (`SRS_ras.md`)  
**Production URL:** `https://agents-ras.vercel.app`

---

## 1. Security & Threat Model Review (Phase 6)

### Architectural Controls
- **Server-Side Identity (`OQ-012`):** `getCurrentUser()` in `src/server/identity/current-user.ts` resolves the deterministic V1 user ID server-side; `userId` is never accepted from client payloads or exposed in agent tool schemas.
- **Strict Layering:** UI components never import server-only modules or Drizzle; Route Handlers delegate to `TaskService`, `ConversationService`, `ConfirmationService`, and `runAgentChat`. Agent tools (`src/server/agent/tools/*`) call services only.
- **Input & Tool Validation:** All API inputs (`src/server/validation/*.schemas.ts`) and all 7 agent tool inputs are validated with Zod on the server.
- **Destructive Action Gate:** `deleteTask` creates a single-use, user-bound, 10-minute expiring `pending_actions` record. Actual deletion executes atomically only via `POST /api/confirmations/:confirmationId/confirm`.
- **Prompt Injection Defense:** Task titles/descriptions and conversation content are treated as untrusted data; security rules and tool permissions are enforced in TypeScript services and SQL queries, not prompts alone.

### Logging, Secrets & Privacy Review (Phase 7 Task 8)
- **Environment Boundary:** Startup config is validated via `src/server/config/env.ts` (`env.test.ts` verified). Real `.env` values are excluded from Git (`.gitignore`) and never logged.
- **Error Sanitization:** `src/server/http/error-response.ts` and stream `onError` handlers return safe user-facing messages without exposing SQL, stack traces, internal paths, or provider credentials.
- **Tool Traces:** `ToolTraceService` (`src/server/agent/tracing/tool-trace.service.ts`) persists sanitized tool execution summaries for `GET /api/conversations/:conversationId/traces`.

### Backup & Recovery Assumptions (Phase 7 Task 7)
- **Database:** Managed Neon PostgreSQL (`neondb`) with versioned Drizzle SQL migrations (`drizzle/migrations/0000_icy_gladiator.sql`, `0001_normal_peter_quill.sql`).
- **Retention (`OQ-007`):** Conversations, messages, and traces are retained until manually deleted by the user.

---

## 2. Known Limitations & Post-Release Hygiene

1. **Single-User V1 (`OQ-012`):** Uses a fixed deterministic server-resolved UUID (no multi-user auth/login in V1, per SRS).
2. **Neon DB Password Rotation:** Rotate the Neon database password used during initial setup in Neon Console and update `DATABASE_URL` in Vercel Environment Variables (`docs/technical-debth.md`).
3. **Browser Read-Aloud Voices:** Free-tier `speechSynthesis` relies on OS/browser voices (`en-IN` / `hi-IN`); studio-quality neural Hinglish/Minglish TTS would require a future `/api/tts` integration.
4. **Live Browser Smoke Check:** Automated `chrome_devtools` browser check was blocked waiting on Chrome remote debugging approval; manual spot-check on `https://agents-ras.vercel.app` is recommended.

---

## 3. Release Readiness Recommendation (Phase 7)

- **Status:** **Ready for V1 PO Sign-Off.**
- **Evidence:** `typecheck`, `lint`, `vitest run` (`62 passed, 3 skipped`), `run-db-tests.mjs` (`3/3`), `chromium` Playwright (`2/2`), `mobile-chrome` Playwright (`2/2`), `v1-eval.test.ts` (`OQ-008`), and Vercel `/api/health` (`200`, `database: "connected"`).
