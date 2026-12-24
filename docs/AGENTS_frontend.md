# AGENTS.md — Niyojan (Agentic To-Do Application)

These rules apply to every AI/coding agent working in this repository.

**Source-of-truth hierarchy:** [`SRS_ras.md`](./SRS_ras.md) governs product scope, architecture, data, APIs, and phase gates; [`designtoken.md`](./designtoken.md) governs visual tokens and motion; [`frontend.md`](./frontend.md) governs frontend composition and integration. This file governs agent behavior. If documents conflict, SRS wins for product/technical contracts; report the conflict to the Product Owner (PO) rather than guessing.

## 1. Authorization and workflow

- The PO's latest explicit instruction takes priority. A proposal, plan, generated document, or positive feedback is not implementation approval.
- Initial work is **inspection and planning only**. Do not edit files, install packages, create infrastructure, commit, push, or deploy until the PO explicitly authorizes Phase 0.
- After that, work only in the explicitly authorized phase. Stop at each phase boundary and wait for approval before proceeding.
- For every task: **Inspect → Understand → Plan → Implement → Test → Review → Document → Report.** Check Git status first, preserve existing changes, and inspect relevant code before editing.
- Make the smallest complete change. Do not silently resolve scope, architecture, security, data, or product ambiguities; report blockers and ask.

## 2. V1 product boundaries

V1 is a simple task manager with two modes:
- **Classic Dashboard:** manual task management, fully usable without AI.
- **Agentic Dashboard:** optional natural-language task operations.

Both modes must use the **same validation, application services, business rules, identity scope, and database records**. AI failure or disablement must not break Classic mode. The agent must execute real approved operations and must never pretend an operation succeeded.

Prioritize accuracy, safety, and reliability over feature count. Do not add deferred features (complex hierarchy, subtasks, recurring tasks, calendar/time-blocking, proactive scheduling, long-term memory, voice, multi-agent, MCP, integrations, collaboration, Kanban, advanced analytics, native apps) unless the PO approves them. Do not add infrastructure “just in case.”

## 3. Approved stack

Use the SRS-approved stack only:
- TypeScript (strict), Next.js App Router, React, Tailwind CSS, shadcn/ui.
- Next.js Route Handlers, PostgreSQL, Drizzle ORM and migrations.
- Zod, Vercel AI SDK, provider-independent AI adapter.
- Vitest and Playwright.

GSAP, Framer Motion, and Lenis may be used selectively for useful motion; respect reduced-motion and native mobile scrolling. Three.js is proposed in `frontend.md` for the requested real 3D orb; it is an additional dependency and must receive explicit PO approval before installation. Do not add other dependencies without a concrete requirement and approval.

## 4. Architecture rules

Build a **modular monolith**, not microservices. Keep this dependency direction:

`UI → Route Handler → Application Service → Repository → PostgreSQL`

Agent flow:

`Chat Route → Agent Orchestrator → Validated Tool → Application Service → Repository → PostgreSQL`

- Route Handlers handle transport only; services own business rules and transactions; repositories own database access.
- Agent tools/orchestrator must call services, never repositories or the database directly.
- UI must not import server-only code or access the database.
- Resolve identity on the server; never trust client-supplied `userId`.
- Avoid duplicated business logic, circular dependencies, SQL in routes/UI/tools, and raw ORM records at API boundaries.
- Follow the SRS folder responsibilities; inspect the actual repository before creating or moving files.

## 5. Agent rules and safety

The agent has exactly these seven V1 tools; do not add or rename them without approval:
`createTask`, `getAllTasks`, `getTaskById`, `updateTask`, `deleteTask`, `completeTask`, `getPendingTasks`.

Every tool must use Zod validation, trusted server context, bounded/sanitized results, and the relevant application service. Use the standard success/error result contract defined in the SRS. The model must not receive `userId` as a tool argument.

- Follow the SRS execution limits (including maximum 8 agent steps), context/timezone rules, and English/Hinglish behavior.
- Clarify ambiguous intent or task identity. Never invent state, tool results, or success.
- Do not automatically retry non-idempotent mutations without duplicate protection. Parallelize only independent safe operations.
- Handle provider errors, malformed calls, timeouts, cancellation, and step limits safely.

**Deletion is confirmation-gated:** `deleteTask` only creates a pending action. Actual deletion requires an explicit user confirmation, enforced server-side. Confirmation must be user-bound, single-use, expiring (default 10 minutes), and atomically consumed with deletion. Expired, replayed, cancelled, or cross-user confirmations must never execute. Clearly identify the task and never claim deletion before success.

## 6. Environment and secrets — mandatory

All environment-specific configuration must be environment-driven and validated through a typed configuration boundary.

- Never hardcode credentials, API keys, database URLs, provider endpoints, or deployment settings.
- **Never read, inspect, print, expose, commit, or request real `.env` contents or secret values.** Never ask the PO to paste secrets.
- `.env.example` may contain variable names and safe placeholders only. Use safe presence/format checks; never log secrets or sensitive payloads.
- Keep development, test, staging, and production configuration separate.
- Missing AI configuration must leave Classic mode usable. Do not claim a service connection works unless safely tested.

## 7. Database, API, and security

- PostgreSQL is the persisted-data source of truth; Drizzle schema and versioned migrations define structure. Test migrations from an empty database.
- Use transactions for multi-record operations, UTC timestamps, appropriate ownership scoping, foreign keys, and justified indexes.
- Never edit an already-applied migration incompatibly; create a new migration. Never run destructive database commands or touch production data without explicit authorization and verified target.
- Validate every untrusted body, query, path, and model-generated argument with Zod. Server validation is authoritative.
- Follow SRS API contracts, consistent error envelopes/status codes, bounded pagination/results, and server-resolved identity.
- Never expose stack traces, SQL, internal paths, provider payloads, credentials, or secrets. Do not trust client conversation history as authoritative.

## 8. UI and accessibility

Create the Nexa-reference-led composition specified in `designtoken.md` and `frontend.md`, while retaining a premium, minimal, task-first, mobile-first experience—not a generic AI dashboard. Keep it uncluttered; avoid neon/AI clichés, excessive glass effects, robot/sparkle motifs, and redundant cards or metrics. Customize shadcn/ui rather than shipping its default look.

Support responsive layouts from 360px, keyboard use, semantic HTML, labels, visible focus, accessible dialogs, and reduced motion. Never rely on hover or color alone for essential information. Animation must not trap scrolling, shift layouts, or block interaction. Do not invent a product name, logo, or brand identity. Do not begin detailed UI styling before the relevant phase and required design approvals.

## 9. Testing and quality

Use Vitest and Playwright. Test validation, services, dates, ownership, transactions, migrations, agent tools/orchestration, confirmation lifecycle, failure paths, and key user journeys. Agent tests must be deterministic with mocked providers; the default test suite must not require network access or a real LLM.

Before task/phase closure, run applicable tests plus lint, TypeScript typecheck, and production build. Run Playwright for user-facing changes. Aim for the SRS service-coverage target (80%); report actual coverage. Never claim a check passed unless it was run and passed. Zero tolerance for unauthorized destructive actions.

## 10. Git, documentation, and completion

- Inspect `git status`; preserve unrelated and untracked user work.
- Do not reset, clean, rewrite history, commit, push, or deploy unless explicitly authorized.
- Never include `.env`, secrets, credentials, or sensitive data in Git.
- Keep `SRS_ras.md` authoritative. Update README, architecture/API/testing docs, ADRs, and phase reports when relevant. Distinguish planned, implemented, tested, verified, deferred, and blocked work.
- A task is complete only when its authorized acceptance criteria are met, relevant checks pass, the final diff is reviewed, and limitations are reported. A mock, stub, TODO, or hardcoded response is not a completed feature.

## 11. Required completion report

For each authorized task, report concisely:
1. **Task and authorized phase**
2. **Changes and files**
3. **Tests/checks:** exact commands and actual results
4. **Acceptance criteria:** met/not met with evidence
5. **Risks, blockers, and limitations**
6. **Phase status and recommended next step** — do not start the next phase without approval.

---

**Final rule:** Build a dependable task manager first and a dependable task agent second. Do not expand V1, bypass the architecture, expose secrets, or claim unverified success. Read `SRS_ras.md`, inspect the repository, report its actual state, and wait for explicit PO authorization before implementation.
