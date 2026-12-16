# ADR-0001: Initial V1 Architecture & Locked Decisions

- **Status:** Accepted
- **Date:** 2026-12-15
- **Context:** Establishing the V1 implementation baseline for the Agentic To-Do Application (`docs/SRS_ras.md`).

## Decisions

1. **Modular Monolith:** Single Next.js App Router TypeScript (strict) application with layered boundaries:
   `UI / Route Handler → Application Service → Repository → PostgreSQL`.
2. **Backend-First Execution:** Phases 0–6 build and verify the complete backend (tasks, REST API, Gemini adapter, 7 task tools, conversations, and confirmation-gated deletion) before detailed frontend styling (`frontend.md` and `designtoken.md` to be supplied by PO).
3. **Database & ORM:** PostgreSQL with Drizzle ORM (`pg` driver) and versioned SQL migrations in `drizzle/migrations`.
4. **Due-Date Semantics (`OQ-003`):** Full `timestamptz` stored in UTC and formatted/interpreted in `APP_TIMEZONE`.
5. **Single-User Identity (`OQ-012`):** Fixed deterministic local UUID resolved server-side via `getCurrentUser()`.
6. **AI Provider (`OQ-001`, `OQ-002`):** Google Gemini (`gemini-2.5-flash`) via `@ai-sdk/google` behind a provider-independent adapter, configured via `GEMINI_API_KEY`.
7. **Deletion Policy (`OQ-011`):** Classic mode deletes via `DELETE /api/tasks/:id` after UI confirmation; Agent mode `deleteTask` only creates a `pending_actions` record requiring explicit server-verified confirmation.
8. **Deployment (`OQ-006`):** Local-only for V1.
