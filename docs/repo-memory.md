# Repository Memory — Niyojan

**Last updated:** 2026-12-26  
**Product Name:** **Niyojan** (नियोजन — planning / organizing)  
**Live URL:** `https://agents-ras.vercel.app/`  
**Repository:** `https://github.com/rasikakudale90/Agents_ras.git` (`main`)

---

## 1. Core Identity & Operating Rules
- **Product Owner:** Always address as **Rasika babe** (`docs/AGENTS_ras.md` Section 12).
- **Specs & Docs:** `docs/SRS_ras.md` (requirements), `docs/AGENTS_ras.md` & `docs/AGENTS_frontend.md` (rules), `docs/designtoken_ai.md` & `docs/frontend_ai.md` (UI), `docs/progress.md` (status), `docs/technical-debth.md` (pending & V2 work).
- **Never read/expose `.env` or secrets.** Use `.env.example` for safe placeholders only.

---

## 2. Implemented Architecture
- **Stack:** Next.js 15 App Router, TypeScript (strict), React 19, Tailwind CSS, SWR, PostgreSQL (Neon), Drizzle ORM + Drizzle Kit, Zod, Vercel AI SDK (`@ai-sdk/google`, `gemini-3.5-flash-lite`), Three.js + GSAP + Framer Motion, Vitest, Playwright.
- **Layering:** `UI → Route Handler → Service → Repository → PostgreSQL`. Agent tools call services only (never repositories/DB directly).
- **Multi-User Auth & Authorization:**
  - `users` table (`drizzle/migrations/0002_safe_hawkeye.sql`, with `42P01` auto-create fallback in `src/server/repositories/user.repository.ts`).
  - `scrypt` password hashing (`src/server/auth/password.ts`) + HMAC-SHA256 signed HTTP-only cookie `niyojan_session` (`src/server/auth/session.ts`).
  - `getCurrentUser()` (`src/server/identity/current-user.ts`) throws `401 UNAUTHENTICATED` when unauthenticated; `WorkspaceLayout` redirects unauthenticated visitors to `/login`.
  - Themed `/login` & `/signup` pages (`src/components/auth/auth-form.tsx`) matching `src/styles/tokens.css`.
- **Dual Modes:**
  - **Classic Mode (`/`):** Zero AI dependency; task CRUD, search/filter/sort, mobile filter sheet, `SpeakerButton` read-aloud, `MicButton` voice command/draft + title dictation (`src/lib/speech.ts`).
  - **Agentic Mode (`/agent`):** Bounded loop (`MAX_AGENT_STEPS=8`), 7 Zod-validated tools (`createTask`, `getAllTasks`, `getTaskById`, `updateTask`, `deleteTask`, `completeTask`, `getPendingTasks`), `ActionConfirmationCard` pre-commit previews (`pending_actions` with `payload` for `deleteTask`, `updateTask`, `completeTask`), clickable ambiguity clarification chips, `23:59:00` end-of-day default for date-only prompts (`system-prompt.ts`), `ToolActivityCard`, `TraceInspectorSheet`, 5-language support (EN, HI, MR, Hinglish, Minglish), `MicButton` voice input, and Three.js glossy blue spiral (`AgentOrbScene` with transparent spacer `loading` state).

---

## 3. Verified Baseline (2026-12-26, `main` @ `4806f0e`)
- `npm run typecheck`, `npm run lint`, `npm run build`: **Passed**.
- `npm test` (`vitest run`): **73 passed, 3 skipped** (`20` files passed, `2` DB repo files skipped without `TEST_DATABASE_URL`).
- `npx playwright test` (local `next start`): **8 passed** (`chromium` + `mobile-chrome`, covering `/login` redirect, Classic CRUD, Agentic delete confirmation, and pre-commit update preview + ambiguity clarification chips).

---

## 4. Next Session Priorities (from `docs/technical-debth.md`)
1. **Security Hygiene:** Rotate Neon DB password & set explicit `AUTH_SECRET` (>= 32 chars) in Vercel Environment Variables.
2. **Live Smoke Test:** Manually spot-check `https://agents-ras.vercel.app/` signup/login, Classic + Agentic CRUD, delete/update/complete confirmation previews, and voice/read-aloud.
3. **Future Post-V1 (Optional):** Safe multi-item confirmation gate if bulk operations are added post-V1, and optional neural TTS / aggregate mode telemetry.
