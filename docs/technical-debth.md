# Technical Debt & Verification Status — Agentic To-Do (V1)

**Last updated:** 2026-12-16

---

## 1. Closed Items (Track B & Phase 7)
1. **Design Tokens & Frontend Spec (`OQ-009`, `OQ-010`):** Closed — implemented via `designtoken_ai.md`, `frontend_ai.md`, `dashboar_UI.png`, and `swr`.
2. **Classic & Agentic Dashboard UIs + Playwright E2E:** Closed — verified with `workspace.spec.ts` at `360×800` and `1440×900`.
3. **Phase 7 Evaluation Runner (`OQ-008`):** Closed — `tests/evaluations/runner/eval-runner.ts` + `v1-eval.test.ts` pass (`100%` Safety & Truthfulness, `100%` Intent/Tool/Resilience under deterministic mocked runs).
4. **Live Test-DB Integration Suite (`agentic_todo_test`):** Closed — `node scripts/run-db-tests.mjs` passes `3/3` (`DrizzleTaskRepository`, `DrizzleConversationRepository` cascade delete, and `DrizzlePendingActionRepository` concurrent atomic confirmation race).
5. **Service Line Coverage (`NFR-MAINT-002`):** Closed — `93.67%` line coverage (`task.service.ts`: `97.14%`, `conversation.service.ts`: `93.18%`, `confirmation.service.ts`: `91.13%`), exceeding the `80%` target.
6. **`onAbort` Interrupted-Stream Test (`OQ-005`):** Closed — verified in `tests/agent/safety/safety-and-persistence.test.ts`.

---

## 2. Remaining Optional / Live-Environment Note
1. **Live Gemini Tool-Calling E2E with Real `GEMINI_API_KEY`:**
   - All automated suites use deterministic mocked `LanguageModel`s so CI/local runs require zero network/quota. When testing interactively with a real `GEMINI_API_KEY` in `.env`, run `npm run dev` (or `npm run start`) and verify a live `deleteTask` → `Confirm delete` turn in `/agent`.
