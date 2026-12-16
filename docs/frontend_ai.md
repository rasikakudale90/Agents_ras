# FRONTEND.md — Implementation Blueprint for Antigravity

**Product:** Agentic To-Do Application  
**Status:** Implementation specification; do not start coding until Product Owner authorizes the relevant SRS phase  
**Requirements authority:** `SRS_ras.md`  
**Agent rules:** `AGENTS.md`  
**Visual authority:** `designtoken.md`  
**Primary UI reference:** [Nexa AI — Smart Assistant Dashboard](https://dribbble.com/shots/27200082-Nexa-AI-Smart-Assistant-Dashboard)

> Build the V1 web app as a faithful reference-led adaptation of the Nexa composition: pale atmospheric canvas, quiet left rail, slim top bar, central blue orb, concise welcome heading, four task-oriented quick actions, and a wide prompt composer. Keep the Classic task workspace equally polished. The app must not look like a generic AI template. Use only product behavior and APIs defined in `SRS_ras.md`.

---

## 1. Non-negotiable implementation rules

1. Read `AGENTS.md`, `SRS_ras.md`, and `designtoken.md` fully before changes.
2. Do not implement until the Product Owner explicitly authorizes the phase.
3. `SRS_ras.md` defines product scope, domain behavior, API contracts, and backend boundaries. This file defines frontend presentation/integration only.
4. Do not invent endpoints, fields, task states, agent tools, confirmation behavior, or features.
5. Classic and Agentic modes use the same server-side application services, database, and task records. Never duplicate business logic in the browser.
6. Server data is authoritative. Never fake successful task or agent actions.
7. Never send `userId` from the browser; identity is resolved server-side.
8. Do not read, print, inspect, or expose `.env` files or secret values. Use configuration names and safe presence/validity checks only.
9. Do not add Goals, Projects, Calendar, Kanban, recurrence, subtasks, analytics, voice, collaboration, integrations, or other deferred features.
10. No final product name/logo is approved; use a neutral wordmark placeholder.

---

## 2. Locked stack and dependencies

### Existing approved stack (from SRS)

- Next.js App Router + React + TypeScript strict mode.
- Tailwind CSS + selectively customized shadcn/ui.
- Next.js Route Handlers for API.
- PostgreSQL + Drizzle ORM.
- Zod validation.
- Vercel AI SDK behind provider-independent server adapter.
- Vitest + Playwright.
- Framer Motion, GSAP, Lenis selectively.

Use the repository's existing package manager and conventions. Inspect before installing. Do not replace the approved stack.

### 3D rendering decision

The requested real 3D orb/floating objects need a renderer: **Three.js**. GSAP animates the scene; it does not render 3D. This blueprint proposes native Three.js as the only additional 3D dependency (no React Three Fiber, Drei, or physics engine). Because Three.js is not in the current locked SRS stack, treat the dependency as a Phase 0 design/architecture approval item. Do not install until explicitly approved. If not approved, use the documented CSS 3D fallback and state that it is not a true WebGL scene.

- Three.js: render orb and a maximum of 2–3 subtle floating objects.
- GSAP: animate Three.js transforms and SVG scribble strokes.
- Framer Motion: DOM component transitions only.
- Lenis: optional desktop-only scroll enhancement, added last and only if it does not harm accessibility.

Do not animate the same property through multiple libraries.

---

## 3. V1 frontend outcomes

Two modes share one app shell:

### Classic Dashboard

- Fully usable without AI configuration/provider availability.
- Create, list, view, update, complete, and delete tasks through documented APIs.
- Search, filter, sort, validation, loading/empty/error states.
- No AI dependency for task CRUD.

### Agentic Dashboard

- Optional and can be enabled/disabled through the approved setting/config behavior.
- Conversational UI backed by `POST /api/chat` and persisted conversations.
- Agent can perform only the seven approved task tools.
- Shows actual tool activity and truthful results.
- Agent deletion always uses server-side pending confirmation.

The UI must not imply the agent can plan calendars, schedule tasks autonomously, browse the web, access files, send messages, or perform actions outside the approved tool set.

---

## 4. Information architecture and routes

Keep navigation deliberately small:

- **Tasks** — Classic Dashboard.
- **Agent** — Agentic Dashboard, only when enabled.
- **Settings** — only the small setting needed to enable/disable Agent mode and show availability; no broad settings center.

Suggested page routes (reconcile with existing repository before creating):

- `/` — Classic Tasks workspace.
- `/agent` — Agent welcome and conversation workspace.

The API route paths are defined by SRS and must not be changed to match UI preferences.

### Shared app shell

Desktop:
- Left rail approximately 232–252px, quiet translucent light surface.
- Slim top bar approximately 58–66px.
- Main canvas uses `designtoken.md` ambient gradient.
- Center main content; no second permanent sidebar.

Mobile:
- No permanent desktop sidebar.
- Compact top bar + bottom navigation or accessible drawer for Tasks/Agent.
- Agent conversation history opens in a sheet/drawer.
- Native scrolling; no horizontal overflow.

---

## 5. Agent Dashboard — visual composition must follow reference

The initial/idle Agent screen is the closest visual recreation target. Match this sequence and relative spacing:

1. Quiet top utility bar.
2. Centered glossy 3D blue orb.
3. Large concise welcome heading; one short phrase may use ocean blue.
4. One-line supporting description.
5. Four quick-action tiles in a 2×2 desktop grid.
6. Wide rounded prompt composer below.
7. Conversation/history rail at left on desktop.

Do not add a hero banner, metrics, charts, pricing, model picker, tool marketplace, or decorative AI content.

### Quick action tiles

Use task-specific prompts only:
- “Add a task”
- “Show pending tasks”
- “Find a task”
- “Show high-priority tasks”

These are prefilled prompts, not separate backend features. Only use if each maps to the existing supported tools and task query contract. Keep the compact reference tile design: icon badge, short label, subtle trailing arrow/plus, white translucent surface, fine border, soft elevation.

### Composer

- Multiline prompt input, placeholder such as “Tell me what you need to get done…”
- Send control; keyboard behavior clearly communicated.
- Enter/Shift+Enter behavior must be accessible and discoverable.
- No fake attachments, voice, tools toggles, deep-learning switches, or unsupported controls.
- Keep composer reachable at bottom during active chat; account for mobile keyboard and safe areas.

### Active conversation

After the first message:
- Reduce orb prominence or move it to a small activity mark; conversation becomes primary.
- Render messages in a readable timeline.
- Show compact tool activity cards derived from real stream events.
- Show actual result summaries; do not display hidden model reasoning/chain-of-thought.
- Keep composer visible and scroll content independently.
- Provide stop/cancel only if server stream abort behavior is implemented; never claim a committed mutation was rolled back.

---

## 6. Classic Dashboard

Classic mode shares the same shell and visual language but is a focused task workspace, not a card-heavy admin dashboard.

### Main layout

- Page heading (e.g. “Your tasks”).
- Primary Add Task button.
- Search field and compact filters/sort.
- Task list with clear spacing and minimal dividers/surfaces.
- Optional task count only when derived from real results and genuinely useful.
- No invented metrics, scores, streaks, AI insights, or charts.

### Task row fields

Display only domain fields from SRS:
- Title.
- Priority (`LOW`, `MEDIUM`, `HIGH`).
- Due date when present.
- Completion state.
- Contextual edit/delete actions.

Do not add projects, tags, subtasks, recurring schedules, estimates, or extra fields.

### Create/edit form

- `title`: required, 1–200 characters.
- `description`: optional, maximum 2,000 characters.
- `dueDate`: optional; follow the Product Owner-approved date-only vs timestamp semantics.
- `priority`: `LOW | MEDIUM | HIGH`, default `MEDIUM`.

Use Zod-compatible validation and map server field errors. Do not implement schema semantics independently in the client.

### Task actions

- Create: `POST /api/tasks`.
- List/search/filter/sort: `GET /api/tasks`.
- Retrieve: `GET /api/tasks/:id`.
- Edit: `PATCH /api/tasks/:id`.
- Complete: `POST /api/tasks/:id/complete`.
- Classic delete: show UI confirmation first, then `DELETE /api/tasks/:id`.

Optimistic updates only when safe; reconcile with server response and revert/report on failure.

---

## 7. Conversation history and confirmations

### Conversation history

Use only:
- `GET /api/conversations`
- `POST /api/conversations`
- `GET /api/conversations/:id`
- `PATCH /api/conversations/:id`
- `DELETE /api/conversations/:id`

Support create, load, rename, and delete. Deleting a conversation must not delete tasks. Show a short title and recent activity; avoid colorful conversation cards.

### Agent delete confirmation

Agent tool `deleteTask` creates a pending confirmation; it never deletes immediately.

- Render a clear confirmation card identifying the task.
- Confirm: `POST /api/confirmations/:id/confirm`.
- Cancel: `POST /api/confirmations/:id/cancel`.
- Handle expiry, replay, and failure from server response.
- Pending action is user-bound, single-use, and expires according to SRS.
- Never show “Deleted” before confirmation succeeds.

---

## 8. Frontend API contract — use SRS exactly

| Method | Path | UI purpose |
|---|---|---|
| GET | `/api/health` | Safe app/database availability state |
| GET | `/api/tasks` | List/search/filter/sort |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Retrieve task |
| PATCH | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Classic delete after UI confirmation |
| POST | `/api/tasks/:id/complete` | Complete task |
| POST | `/api/chat` | Agent message + stream |
| GET | `/api/conversations` | List conversations |
| POST | `/api/conversations` | Create conversation |
| GET | `/api/conversations/:id` | Load conversation/messages |
| PATCH | `/api/conversations/:id` | Rename conversation |
| DELETE | `/api/conversations/:id` | Delete conversation |
| POST | `/api/confirmations/:id/confirm` | Confirm agent deletion |
| POST | `/api/confirmations/:id/cancel` | Cancel agent deletion |

### Task list query parameters

Use SRS contract only: `status`, `priority`, `dueBefore`, `dueAfter`, `q`, `sortBy`, `sortOrder`, and bounded `limit`/pagination as actually implemented. Supported sort keys: `dueDate`, `priority`, `createdAt`. Do not silently discard active filters.

### Error handling

Map the SRS error envelope `{ error: { code, message, details? } }` to understandable UI states. At minimum handle:
- `VALIDATION_ERROR`
- `NOT_FOUND`
- `CONFLICT`
- `CONFIRMATION_REQUIRED`
- `CONFIRMATION_EXPIRED`
- `PROVIDER_UNAVAILABLE`
- `INTERNAL_ERROR`

Do not show stack traces, secrets, raw provider errors, or internal prompts.

### Chat streaming

The exact Vercel AI SDK version/protocol must be pinned by backend before UI integration. Support the logical event categories from SRS:
- `message_start`
- `text_delta`
- `tool_call_started`
- `tool_call_finished`
- `confirmation_required`
- `error`
- `message_complete`

Each run/event must be correlated and handled in order. Handle completion, abort, disconnect, provider failure, malformed event, tool failure, and confirmation-required states. Do not build a competing parser before the backend contract is documented.

---

## 9. Agent tools and truthful activity UI

The frontend must understand exactly these seven tools (do not add UI for unapproved capabilities):

1. `createTask`
2. `getAllTasks`
3. `getTaskById`
4. `updateTask`
5. `deleteTask` — pending confirmation only
6. `completeTask`
7. `getPendingTasks`

Translate actual tool events into concise labels, e.g. “Checking pending tasks”, “Creating task”, “Updating task”, “Waiting for confirmation”. Only show a tool card when a real event exists. Display safe arguments/result summaries, not raw JSON by default. Do not expose hidden model reasoning.

Agent mutations must refresh/reconcile the same task data used by Classic mode. No separate task cache/source of truth for Agent mode.

---

## 10. Real 3D scene, GSAP, and scribble

### Orb and floating objects

- Use Three.js for a real WebGL scene if dependency is approved (see Section 2).
- Render one glossy dark-ocean-blue orb with cyan upper-left lighting, darker edge, soft shadow, transparent scene background.
- Add at most 2–3 small subtle 3D accents near orb (translucent rounded cube, bead, or curved ring segment). Do not add random icons, stars, particle clouds, or sci-fi rings.
- Use CSS gradient orb fallback for unsupported WebGL/low-power/reduced-motion contexts.
- Lazy-load the scene; it must not block the page or composer from becoming interactive.
- Cap pixel ratio, pause when tab hidden/off-screen, dispose GPU resources on unmount.

### GSAP state mapping

GSAP timelines are driven by actual application state, not a decorative timer:

| Real UI event/state | Animation |
|---|---|
| Idle | Slow subtle orb float/rotation; accents nearly static |
| Agent run starts | Orb light increases gently; accents begin slow arc movement |
| Tool call starts | One short, restrained pulse |
| Tool call finishes | Settle briefly; continue only if run remains active |
| Confirmation required | Stop active motion; emphasize readable confirmation card |
| Message complete | Gentle settle, return to idle |
| Error/abort | Kill active timeline and settle to still state |
| Reduced motion | No scene animation; static orb/fallback |

Never infer “thinking” or progress from elapsed time. If stream events do not expose a state, do not animate a state that cannot be verified.

### AI-working scribble

- SVG path(s), drawn with GSAP `stroke-dasharray`/`stroke-dashoffset`.
- Thin rounded stroke, restrained blue, hand-drawn quality.
- Display next to truthful status text, not as a standalone loader.
- Animate only while a real run/tool call is active; stop on complete/error/abort/confirmation-required.
- SVG is `aria-hidden`; separate polite live region announces status.
- Reduced motion: static mark or status dot.

### Animation library boundaries

- Three.js: render 3D.
- GSAP: animate 3D objects and SVG path.
- Framer Motion: DOM transitions, sheets/dialogs/list changes.
- Lenis: optional desktop scroll only, after core implementation.

---

## 11. Mobile-first behavior and viewport QA

Build and test in this order:
1. `360 × 800` narrow mobile.
2. `390 × 844` common mobile.
3. `768px` tablet.
4. `1024px` laptop.
5. `1440px` desktop.

At mobile widths:
- No permanent left sidebar; use bottom nav or drawer.
- Agent history opens as a sheet.
- Orb scales to approximately 76–96px; hide extra floating objects if needed.
- Quick actions stack or use a compact 2×2 layout only if labels fit comfortably.
- Composer remains above safe-area/keyboard and does not cover messages.
- Filters may use a bottom sheet.
- No hover-only affordances; no horizontal scroll.
- Native scrolling remains default; no Lenis on mobile by default.

At desktop widths:
- Use reference-like left rail and slim top bar.
- Keep central content max-width controlled.
- Do not stretch task rows across ultra-wide displays.

---

## 12. UI component inventory

Create components only when needed; do not create empty placeholder modules.

**Shell:** `AppShell`, `DesktopSidebar`, `MobileNavigation`, `TopBar`, `ModeSwitcher`.

**Classic:** `TaskWorkspace`, `TaskToolbar`, `TaskFilters`, `TaskList`, `TaskRow`, `TaskForm`, `DeleteTaskDialog`, `TaskEmptyState`, `TaskListSkeleton`.

**Agent:** `AgentWorkspace`, `AgentWelcome`, `AgentOrbScene`, `AgentOrbFallback`, `QuickPromptTile`, `ConversationList`, `ConversationSheet`, `ChatTimeline`, `ChatMessage`, `ChatComposer`, `AgentActivityScribble`, `ToolActivityCard`, `DeleteConfirmationCard`.

**Shared:** `InlineError`, toast/notification primitive, loading indicator, accessible dialog/sheet, connection status.

Customize shadcn primitives using `designtoken.md`; do not ship default shadcn styling unchanged.

---

## 13. Suggested frontend organization

Reconcile with the existing repository and SRS canonical tree before adding folders. Do not duplicate existing modules.

```text
src/
├── app/
│   ├── (workspace)/
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # Classic Tasks
│   │   └── agent/page.tsx           # Agentic workspace
│   ├── api/                         # Route Handlers per SRS
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/                          # customized shadcn primitives
│   ├── layout/
│   ├── tasks/
│   └── agent/
├── features/
│   ├── tasks/                       # client hooks, DTOs, UI state
│   ├── agent/                       # stream client, event mapping, UI state
│   └── conversations/
├── styles/
│   └── tokens.css
└── server/                          # server-only; never imported by client
```

The server structure, services, repositories, Drizzle schema, tools, and API routes must follow `SRS_ras.md`. Frontend modules call Route Handlers; Agent tools/services never run in the browser.

---

## 14. State, loading, and failure behavior

- Server is source of truth; centralize task cache keys and revalidation.
- Classic task mutations and Agent tool mutations must converge on the same task data.
- Conversation state is separate from task state.
- Guard against stale requests when filters/conversations change quickly.
- Show loading/pending feedback for every mutation.
- On failure, preserve user input where possible and provide retry/recovery.
- Do not mark a task completed/deleted/created until server confirms success.
- AI provider failure must not disable Classic mode.
- No unbounded polling; use stream and request lifecycle defined in SRS.
- SWR is preferred in SRS source baseline; confirm repository compatibility before adoption. Do not add another data-fetching library without approval.

---

## 15. Testing and acceptance

### Vitest

- Task row and priority/status display.
- Task form field validation and server error mapping.
- Filter/query serialization and reset.
- Delete confirmation UI states.
- Agent event-to-activity mapping.
- Confirmation-required/expired behavior.
- Orb state mapping and reduced-motion fallback.
- Scribble starts/stops only on correct run events.
- Conversation selection, rename, delete.

### Playwright

- Classic create, edit, complete, and confirmed delete.
- Search, status/priority/date filters, sorting.
- Classic remains fully usable when AI provider unavailable/disabled.
- Agent enabled/disabled visibility.
- Send chat message and render stream text.
- Render actual tool activity and refresh shared task state after successful agent mutation.
- Agent delete cancel, confirm, expiry paths.
- Conversation create/load/rename/delete.
- Mobile 360px and 390px flows; tablet and desktop layout.
- Keyboard navigation, focus handling, reduced-motion mode.

Use deterministic mocks for model/provider behavior; no real provider network calls in normal test/CI runs.

### Visual quality gate

Before marking UI complete, capture and review screenshots at 360px, 390px, 768px, 1024px, and 1440px for:
- Classic empty state.
- Classic populated task list.
- Agent welcome/idle state.
- Agent active conversation/tool activity.
- Agent delete confirmation.

Compare against the Dribbble composition for hierarchy, whitespace, orb placement, tile proportions, and composer treatment. Check accessibility and responsive usability separately; do not sacrifice usability for screenshot similarity.

---

## 16. Performance, accessibility, and security

- Lazy-load Three.js scene and keep the app interactive before it loads.
- WebGL failure must gracefully fall back; no blank hero region.
- Avoid excessive GPU use; pause hidden/offscreen scene and dispose resources.
- Respect `prefers-reduced-motion` across GSAP, Framer Motion, and Lenis.
- Use semantic landmarks, correct headings, accessible labels, visible focus, keyboard operation, focus trapping/restoration, screen-reader status announcements, sufficient contrast, and 200% zoom.
- Decorative 3D canvas is `aria-hidden`; all status is expressed in text.
- Never expose secrets, server traces, system prompts, or hidden model reasoning.
- Never send client-controlled identity fields.

---

## 17. Implementation order and phase gates

Do not bypass SRS phase gates. Follow the phase sequence in `SRS_ras.md` and wait for explicit authorization.

1. **Inspect and reconcile:** inspect repository, current stack, existing components, SRS, API contracts, and this design specification. Report conflicts before changing files.
2. **Design/dependency approval:** approve tokens, desktop/mobile composition, date semantics dependency, and Three.js dependency before installing or building 3D.
3. **Frontend foundation:** global tokens, font, app shell, navigation, accessible primitives, responsive base.
4. **Classic Dashboard:** implement real task APIs, CRUD, filters/sort, loading/empty/error states, tests. Ensure it works with Agent disabled.
5. **Agent welcome:** implement reference composition and quick prompts; connect only when backend chat contract is verified.
6. **Agent conversation:** streaming, history, tool activity, confirmation flow, shared task cache synchronization.
7. **3D/motion polish:** Three.js orb/floating objects, GSAP timelines, SVG scribble, Framer Motion microinteractions, optional Lenis last.
8. **Acceptance:** responsive, accessibility, visual screenshot, integration, and E2E validation; report actual outcomes.

Do not proceed when the relevant phase is not authorized, backend API/stream contract is unverified, date semantics remain unresolved for task forms, or a new dependency has not been approved.

---

## 18. Definition of Done

- [ ] UI follows `designtoken.md` and reference composition.
- [ ] Classic Dashboard is fully functional with AI disabled/unavailable.
- [ ] Agent uses only documented APIs and exactly seven approved tools.
- [ ] Both modes display the same persisted task records.
- [ ] All loading, empty, success, validation, error, and confirmation states exist.
- [ ] Agent activity and scribble are driven by actual events, not fake progress.
- [ ] 3D orb has fallback and does not block interaction.
- [ ] Mobile-first layout works from 360px without primary horizontal overflow.
- [ ] Accessibility and reduced-motion checks pass.
- [ ] No unsupported feature, fake data, invented API, or unapproved dependency.
- [ ] Vitest/Playwright and visual QA results are recorded honestly.
- [ ] Product Owner approval is obtained before phase closure.
