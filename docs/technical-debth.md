# Technical Debt & Pending Tasks — Agentic To-Do (V1)

**Last updated:** 2026-12-20

---

## 1. Closed Items
1. **Design Tokens & Frontend Spec (`OQ-009`, `OQ-010`):** Closed — implemented via `designtoken_ai.md`, `frontend_ai.md`, `dashboar_UI.png`, and `swr`.
2. **Classic & Agentic UIs + Mobile Responsiveness (`360×800`):** Closed — fixed mobile header overflow, flex bottom nav, welcome centering, auto-scrolling chat timeline, and Classic `"Your tasks"` scroll.
3. **Gemini Model & Timezone Fix:** Closed — switched `AI_MODEL` to `gemini-3.5-flash-lite` and added `utcOffset` (`+05:30`) + explicit ISO timestamp rules so local times (e.g. `8pm`) store accurately in UTC.
4. **Multilingual & Free-Tier Speaker:** Closed — added English, Hindi, Marathi, Hinglish, and Minglish support + Web Speech API `SpeakerButton` with Indian voice ranking and Settings voice selector + Test button.
5. **Phase 7 Evaluation Runner (`OQ-008`), `onAbort` Test (`OQ-005`), DB Integration Tests, and `>= 80%` Service Coverage (`93.67%`):** Closed.
6. **GitHub & Vercel + Neon Deployment:** Closed — pushed to `rasikakudale90/Agents_ras` (`main`) and deployed to `https://agents-ras.vercel.app`.
7. **Playwright `mobile-chrome` Run & Phase 6/7 SRS Reports:** Closed — `npx playwright test --project=mobile-chrome` passed (`2/2`), and `docs/testing/V1_VERIFICATION_AND_TRACEABILITY.md` + `docs/operations/SECURITY_AND_RELEASE_READINESS.md` were added.

---

## 2. Optional / Next-Session Items
1. **Rotate Neon DB Password (Security Hygiene):**
   - The Neon connection string was pasted in chat during initial setup; rotate the password in Neon Console and update `DATABASE_URL` in Vercel Environment Variables when convenient.
2. **Natural Hinglish/Minglish Neural TTS (If Moving Beyond Free Tier):**
   - Browser `speechSynthesis` reads Romanized Hinglish/Minglish using `en-IN` / `hi-IN` device voices. If studio-quality Hinglish/Minglish voice is desired later, add a `/api/tts` route backed by a neural TTS provider (e.g. Sarvam AI, Google Cloud TTS, or ElevenLabs).
3. **Live Vercel E2E Smoke Test (Post-`096e1d5`):**
   - Test `https://agents-ras.vercel.app` manually on mobile & desktop for task CRUD, Agent tool calling, delete confirmation, and Read-Aloud voice selection (automated `chrome_devtools` timed out awaiting remote debugging approval).
