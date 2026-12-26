# Technical Debt & Pending Tasks — Niyojan (V1)

**Last updated:** 2026-12-26

---

## 1. Closed Items
1. **Design Tokens & Frontend Spec (`OQ-009`, `OQ-010`):** Closed — implemented via `designtoken_ai.md`, `frontend_ai.md`, `dashboar_UI.png`, and `swr`.
2. **Classic & Agentic UIs + Mobile Responsiveness (`360×800`):** Closed — fixed mobile header overflow, flex bottom nav, welcome centering, auto-scrolling chat timeline, and Classic `"Your tasks"` scroll.
3. **Gemini Model & Timezone Fix:** Closed — switched `AI_MODEL` to `gemini-3.5-flash-lite` and added `utcOffset` (`+05:30`) + explicit ISO timestamp rules so local times (e.g. `8pm`) store accurately in UTC.
4. **Multilingual & Free-Tier Speaker:** Closed — added English, Hindi, Marathi, Hinglish, and Minglish support + Web Speech API `SpeakerButton` with Indian voice ranking and Settings voice selector + Test button.
5. **Phase 7 Evaluation Runner (`OQ-008`), `onAbort` Test (`OQ-005`), DB Integration Tests, and `>= 80%` Service Coverage (`93.67%`):** Closed.
6. **GitHub & Vercel + Neon Deployment:** Closed — pushed to `rasikakudale90/Agents_ras` (`main`) and deployed to `https://agents-ras.vercel.app`.
7. **Playwright `mobile-chrome` Run & Phase 6/7 SRS Reports:** Closed — `npx playwright test --project=mobile-chrome` passed (`2/2`), and `docs/testing/V1_VERIFICATION_AND_TRACEABILITY.md` + `docs/operations/SECURITY_AND_RELEASE_READINESS.md` were added.
8. **Niyojan Branding, Spiral Loading Fix, Multilingual Voice Input & Multi-User Auth:** Closed — branded app as **Niyojan**, removed 3D spiral blue-sphere flash, added multilingual Web Speech API voice input (`MicButton`) to Classic & Agentic modes, and implemented PostgreSQL `users` + HMAC-signed HTTP-only sessions + themed `/login` & `/signup`.

---

## 2. Optional / Next-Session Items
1. **Rotate Neon DB Password (Security Hygiene):**
   - The Neon connection string was pasted in chat during initial setup; rotate the password in Neon Console and update `DATABASE_URL` in Vercel Environment Variables when convenient.
2. **Natural Hinglish/Minglish Neural TTS (If Moving Beyond Free Tier):**
   - Browser `speechSynthesis` reads Romanized Hinglish/Minglish using `en-IN` / `hi-IN` device voices. If studio-quality Hinglish/Minglish voice is desired later, add a `/api/tts` route backed by a neural TTS provider (e.g. Sarvam AI, Google Cloud TTS, or ElevenLabs).
3. **Live Vercel E2E Smoke Test:**
   - Test `https://agents-ras.vercel.app` manually on mobile & desktop for signup/login, task CRUD, Agent tool calling, delete confirmation, and Voice/Read-Aloud selection (automated `chrome_devtools` timed out awaiting remote debugging approval).
4. **Set Explicit `AUTH_SECRET` in Vercel Environment Variables:**
   - Add a dedicated random 32+ character `AUTH_SECRET` in Vercel so session signing does not rely on the `DATABASE_URL`-derived fallback.

---

## 3. Upcoming / Pending Work (LinkedIn Feedback & V2 Polish)
1. **Pre-Commit Preview Card for `updateTask` & `completeTask`:**
   - *Gap identified:* Currently only `deleteTask` uses `pending_actions` + `DeleteConfirmationCard`; `updateTask` and `completeTask` execute immediately when the target appears unambiguous.
   - *Improvement:* Show a preview-before-commit card displaying the exact target task(s) and proposed field diff (e.g., new due date or priority) before applying changes.
2. **Distinguishing Details in Ambiguity Clarification:**
   - *Gap identified:* When multiple tasks have identical or similar titles (e.g., three `"Call client"` tasks), listing titles alone makes them indistinguishable.
   - *Improvement:* Update `system-prompt.ts` (and optional clickable clarification chips in chat UI) to always include due date, priority, and a short description snippet when asking the user to pick between matching tasks.
3. **Safe Bulk / Batch Operations (Post-V1):**
   - *Gap identified:* V1 intentionally blocks bulk deletes (`deleteTask` accepts a single `id` only) to prevent accidental mass deletion (e.g., *"delete the old ones"*).
   - *Improvement:* If batch actions are introduced in V2, require listing every matched task with its distinguishing details behind a multi-item confirmation gate.
4. **Lightweight Classic vs. Agentic Usage Insight (Optional):**
   - *Gap identified:* No lightweight telemetry exists to see how users split their workflow between Classic Mode and Agentic Mode.
   - *Improvement:* Optionally record simple, privacy-safe aggregate counts of Classic vs. Agentic task actions if usage insights are needed later.
