# SOFTWARE REQUIREMENTS SPECIFICATION
## Agentic To-Do Application — Implementation Baseline for Antigravity

| Document property | Value |
|---|---|
| Document | `SRS_ras.md` |
| Product | Agentic To-Do Application (working name; product name not finalized) |
| Version | 1.0 — consolidated implementation baseline |
| Status | **Implementation-ready draft; Product Owner approval required before execution** |
| Primary audience | Antigravity AI agents, developer, reviewer, Product Owner |
| Product scope | V1 — reliable task management with Classic and optional Agentic Dashboard |
| Architecture | Next.js full-stack TypeScript modular monolith |
| Last updated | 2026-12-15 |

> **Authority:** This file is the single consolidated implementation specification for V1. Antigravity agents MUST read it fully before modifying the repository. It consolidates the uploaded `SRS.md` v1.0 with decisions confirmed during product discovery: the V1 scope is intentionally small; the Classic Dashboard remains fully usable without AI; the Agentic Dashboard is optional; both modes share the same application services and database; and the approved stack is Next.js + TypeScript + PostgreSQL + Drizzle ORM + Vercel AI SDK + Zod.
>
> **Approval boundary:** This document does not authorize implementation by itself. The Product Owner must explicitly authorize the start of Phase 0. Until then, agents may inspect and report, but MUST NOT implement features, install dependencies, modify files, create infrastructure, or make commits.

---

# 0. MANDATORY INSTRUCTIONS FOR AI CODING AGENTS

## 0.1 First actions

Before any implementation task:

1. Read this entire `SRS_ras.md`.
2. Read repository-level `AGENTS.md`, if present. Follow it unless it conflicts with this SRS; report conflicts rather than silently choosing.
3. Inspect the existing repository structure, package manifest, lockfile, source code, tests, documentation, and Git status.
4. Identify what already exists, what is incomplete, and what is inconsistent with this SRS.
5. Produce a concise implementation plan for the authorized phase.
6. Identify unresolved decisions that block the requested work.
7. Do not overwrite or delete existing working code merely to match the proposed folder tree. Reconcile first.

Do not generate a large number of files blindly. Implement in small, complete, testable vertical slices.

## 0.2 Execution protocol

For every authorized task, follow this sequence:

`Inspect → Understand → Plan → Implement → Test → Review → Document → Report`

- Work only on the currently authorized phase and its dependencies.
- Do not begin a later phase because it appears convenient.
- Do not treat a phase as complete because files or UI screens exist.
- A feature is complete only when its real behavior, validation, persistence, error handling, accessibility, and tests work.
- Never replace real functionality with mock data, static UI, placeholder handlers, fake agent responses, or TODO implementations and report it as complete.
- Do not silently change product decisions, API contracts, data semantics, or acceptance criteria.
- If the SRS does not define a detail, choose the smallest safe and conventional solution, document the assumption, and request approval if it changes user-visible behavior, data semantics, security, scope, cost, or architecture.
- Do not introduce new libraries or infrastructure without a concrete requirement and documented justification.
- Keep changes scoped. Do not perform unrelated refactors.
- Preserve a clean, understandable codebase suitable for a beginner developer to learn from.

## 0.3 Environment-driven configuration and secret handling — HARD REQUIREMENT

All environment-specific configuration MUST be externalized.

- Never hardcode API keys, provider credentials, database URLs, secrets, deployment settings, hostnames, or environment-specific endpoints.
- Use typed environment configuration with startup validation.
- Provide `.env.example` containing variable names and safe placeholders only.
- Never read, print, inspect, expose, commit, or request real `.env` contents or secret values.
- Never ask the Product Owner to paste credentials into chat, code, issues, logs, or documentation.
- Verify configuration only through safe presence/format checks; do not display values.
- Do not log secrets, authorization headers, raw provider error bodies, or full sensitive prompts.
- Separate development, test, staging, and production configuration.
- Missing required configuration must produce a clear, actionable startup/configuration error without revealing the value.
- Never claim a provider or database connection works unless it has been safely tested.

## 0.4 Dependency direction — NON-NEGOTIABLE

The allowed dependency direction is:

`UI → Route Handler → Application Service → Repository → Database`

The agent path is:

`Chat UI → Chat Route Handler → Agent Orchestrator → Agent Tool → Application Service → Repository → Database`

Rules:

- Route handlers are transport adapters only. They parse requests, resolve the current user, call a service, and map the result to HTTP/stream responses.
- Services contain business rules and orchestrate transactions.
- Repositories contain database queries and persistence mapping only.
- Agent tools are thin, validated adapters over application services.
- The agent orchestrator may call tools; it MUST NOT import repositories or the database client.
- UI components MUST NOT query PostgreSQL or import server-only modules.
- Shared Zod schemas may be used at transport boundaries, but server-side validation remains authoritative.
- Do not duplicate task business logic for Classic and Agentic modes.
- No circular dependencies.
- Do not introduce microservices for V1. Use a modular monolith.

## 0.5 Communication and reporting

At the end of each authorized task, report:

- What was inspected.
- What was changed and why.
- Files created/modified.
- Tests and commands executed, with actual results.
- Known limitations and unresolved decisions.
- Whether the phase exit criteria are met.
- The next eligible phase, without starting it automatically.

Never state “passed”, “complete”, “secure”, or “production-ready” without evidence.

---

# 1. PRODUCT DEFINITION

## 1.1 Product vision

Build a simple, premium-feeling, mobile-first task management application with two interchangeable ways to manage the same tasks:

1. **Classic Dashboard:** direct, manual task management.
2. **Agentic Dashboard:** a conversational AI assistant that can understand supported task requests and perform real task operations through controlled tools.

V1 is not intended to be a feature-heavy productivity suite. Its primary objective is to deliver a dependable task manager and demonstrate a correctly engineered agent that performs supported operations accurately, safely, and truthfully.

## 1.2 V1 product principles

1. **Reliability before feature breadth.**
2. **Manual control always remains available.**
3. **AI is optional, not a dependency for core task management.**
4. **One source of truth:** both dashboards operate on the same task records and business logic.
5. **Explicit and predictable behavior:** the agent must clarify ambiguity and must not invent task state.
6. **User control:** destructive actions require explicit confirmation.
7. **Mobile-first usability:** the application must work well on narrow mobile screens and scale naturally to desktop.
8. **Simplicity:** keep the interface focused, calm, uncluttered, and easy to understand.
9. **Extensibility without premature complexity:** keep clean boundaries but do not implement speculative future features.
10. **Observable agent execution:** developers must be able to inspect what the agent attempted and what actually happened.

## 1.3 V1 users

- **Primary user:** one individual using the application.
- **Developer/learner:** the same individual inspecting the agent's reasoning flow, tool calls, outcomes, and errors.

The original source SRS defines V1 as single-user with no login. Preserve this constraint for the initial local V1 unless the Product Owner explicitly approves a change. The data model and service boundaries must not prevent a future authentication layer.

## 1.4 V1 operating model

- One Next.js application serves the web UI and API.
- PostgreSQL stores tasks and agent conversation data.
- The agent calls one configured external model provider through the Vercel AI SDK.
- The app and its development tooling run locally during development.
- PostgreSQL may be local or a separately configured managed PostgreSQL instance; the connection is environment-driven.
- Docker is not required for local development.
- Redis, a message broker, and background workers are not required for V1.
- Deployment target is not fixed by this SRS and must be decided before deployment work.

## 1.5 V1 scope

### Included

- Responsive Classic Dashboard.
- Optional Agentic Dashboard.
- Create, list, view, edit, complete, and delete tasks.
- Task priority, optional description, and optional due date.
- Search, filtering, and sorting.
- Loading, empty, error, and success states.
- Agent chat with streaming responses.
- A small, fixed set of typed task tools.
- Agent execution loop with strict limits.
- Conversation persistence and conversation switching.
- Explicit confirmation before agent-initiated task deletion.
- Tool execution trace and truthful result reporting.
- Environment-driven provider and database configuration.
- Unit, integration, agent, evaluation, and end-to-end tests.
- Accessible, mobile-first interface and reduced-motion support.

### Excluded from V1

The following are future possibilities, not implied commitments:

- Goals, Areas, Projects, Milestones, and task hierarchy.
- Subtasks and checklists.
- Recurring tasks.
- Calendar integrations or calendar views.
- Kanban boards.
- Autonomous schedule optimization or time blocking.
- Proactive monitoring, notifications, or autonomous rescheduling.
- Long-term personal memory or preference learning.
- Voice input/output.
- Multi-agent workflows.
- MCP servers and third-party messaging integrations.
- Semantic/vector search.
- Team collaboration, sharing, roles, and multi-tenant support.
- Advanced analytics and productivity scoring.
- Bulk destructive operations.
- Complex plugin or integration marketplace.
- Mobile native applications.
- Microservices, Redis, queues, or distributed orchestration without an approved requirement.

Do not implement excluded features “for future-proofing”. Keep only the abstractions genuinely needed by the current requirements.

---

# 2. APPROVED TECHNOLOGY BASELINE

## 2.1 Locked stack

| Layer | Technology | Status / rule |
|---|---|---|
| Language | TypeScript, strict mode | Required |
| Web framework | Next.js App Router | Required |
| UI runtime | React | Required |
| Styling | Tailwind CSS | Required |
| UI primitives | shadcn/ui | Approved |
| Backend/API | Next.js Route Handlers | Required |
| Database | PostgreSQL | Required |
| ORM and migrations | Drizzle ORM + Drizzle Kit | Required |
| Validation | Zod | Required |
| Agent SDK | Vercel AI SDK | Required |
| AI provider architecture | Provider-independent adapter/factory | Required |
| Initial AI provider | Not selected | Product Owner decision before agent-provider implementation |
| Unit/component testing | Vitest | Required |
| Browser E2E testing | Playwright | Required |
| UI motion | GSAP, Framer Motion, Lenis | Approved for selective use; not all animations need all three |
| Data fetching | SWR | Preferred from source SRS; confirm compatibility during Phase 1 before adoption |
| Package manager | Use the existing repository's package manager; otherwise choose npm and commit its lockfile | Must be consistent |
| Runtime | Current supported Node.js LTS | Pin/document the chosen major version |

Do not substitute Prisma, Supabase Auth, Firebase, a Python backend, a separate Express server, or another AI SDK without explicit approval.

## 2.2 Technology use rules

- Use Next.js App Router conventions.
- Keep server-only code out of client bundles.
- Use Server Components by default; introduce Client Components only where interactivity requires them.
- Use Route Handlers for the documented REST API.
- Use Drizzle schema as the source of truth for database structure.
- Use version-controlled SQL migrations. Never rely on schema push as the only production migration strategy.
- Use Zod at all untrusted input boundaries.
- Use Vercel AI SDK behind a provider adapter so the application domain does not depend on a provider-specific API.
- Pin exact resolved dependency versions in the lockfile. Do not blindly install `latest`.
- Avoid adding state-management libraries unless the actual UI state complexity justifies them.
- Do not add Redis or a background worker for synchronous V1 task operations.

## 2.3 Motion and interaction technology

Use motion to improve comprehension and perceived quality, not as decoration.

- **Framer Motion:** component transitions, small state changes, dialog/panel transitions, and interaction feedback.
- **GSAP:** carefully scoped, high-value sequences where timeline control is genuinely useful.
- **Lenis:** optional smooth scrolling for suitable desktop layouts only. Do not break native mobile scrolling, browser navigation, focus behavior, or accessibility.
- Avoid applying multiple animation systems to the same element.
- Respect `prefers-reduced-motion`; provide a reduced-motion path.
- Never delay a core action or hide important information behind animation.
- Motion must not cause layout shifts, scroll trapping, or keyboard-accessibility regressions.

---

# 3. FUNCTIONAL PRODUCT REQUIREMENTS

Requirement keywords are normative:

- **MUST:** mandatory for V1.
- **SHOULD:** expected unless a documented reason prevents it.
- **MAY:** optional and not required for phase completion.

## 3.1 Task domain

### Task fields

| Field | Type | Required | Rules |
|---|---|---:|---|
| `id` | UUID | Yes | Generated by server/database |
| `userId` | UUID/string identity | Yes | Resolved server-side; never supplied by agent tool arguments |
| `title` | string | Yes | Trimmed; 1–200 characters |
| `description` | string or null | No | Maximum 2,000 characters |
| `dueDate` | timestamp/date representation or null | No | Valid ISO 8601 input; timezone semantics must be consistent |
| `priority` | enum | Yes | `LOW`, `MEDIUM`, `HIGH`; default `MEDIUM` |
| `completed` | boolean | Yes | Default `false` |
| `createdAt` | timestamp | Yes | UTC |
| `updatedAt` | timestamp | Yes | UTC; updated on every successful mutation |

Use PostgreSQL `timestamptz` for timestamp values. Store timestamps in UTC. Display dates in the configured application timezone. A date-only due date must not shift to a different calendar day because of browser timezone conversion. Decide and document whether the domain stores due dates as a calendar date or an instant before implementing the schema; prefer a date-only database type if the product semantics are “due on this day”.

### Task requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-TASK-001 | The system MUST create a task. | Valid request returns `201`; task has generated id, `completed=false`, default priority `MEDIUM`, and timestamps. |
| FR-TASK-002 | The system MUST list tasks. | Returns only records belonging to the current server-resolved user. |
| FR-TASK-003 | The system MUST retrieve a task by id. | Returns `200`; missing or non-owned record returns `404` without leaking existence. |
| FR-TASK-004 | The system MUST partially update a task. | Only supplied fields change; empty patch is rejected; `updatedAt` changes. |
| FR-TASK-005 | The system MUST delete a task through the Classic UI after a confirmation step. | UI asks for confirmation; successful delete returns `204`; subsequent retrieval returns `404`. |
| FR-TASK-006 | The system MUST mark a task complete. | `completed=true`; repeated completion is idempotent and returns the current task. |
| FR-TASK-007 | The system MUST support pending-task retrieval. | Returns tasks where `completed=false`. |
| FR-TASK-008 | All task inputs MUST be validated with Zod. | Invalid values return structured field-level validation errors. |
| FR-TASK-009 | Task list MUST support status filtering. | `all`, `pending`, and `completed` produce correct results. |
| FR-TASK-010 | Task list MUST support priority filtering. | `LOW`, `MEDIUM`, and `HIGH` filters work independently and in combination with status. |
| FR-TASK-011 | Task list MUST support due-date range filtering. | `dueBefore` and `dueAfter` use documented timezone/date semantics. |
| FR-TASK-012 | Task list MUST support text search. | `q` searches title and description; input is safely parameterized. |
| FR-TASK-013 | Task list MUST support sorting. | Supported sort keys: `dueDate`, `priority`, `createdAt`; sort direction is explicit and deterministic. |
| FR-TASK-014 | Task list MUST support a bounded page size. | Server enforces a configurable maximum limit and stable ordering. |
| FR-TASK-015 | All task reads and writes MUST be scoped by server-resolved identity. | A user context cannot read, update, complete, or delete another user's records. |

### List API query contract

`GET /api/tasks`

Supported query parameters:

- `status=all|pending|completed`
- `priority=LOW|MEDIUM|HIGH`
- `dueBefore=<ISO date/time>`
- `dueAfter=<ISO date/time>`
- `q=<search text>`
- `sortBy=dueDate|priority|createdAt`
- `sortOrder=asc|desc`
- `limit=<bounded integer>`
- `cursor=<opaque cursor>` only if cursor pagination is implemented; otherwise use a documented page/offset contract.

Do not expose unbounded database reads. Default sort must be deterministic, including a stable tie-breaker such as `id`.

## 3.2 Classic Dashboard

| ID | Requirement |
|---|---|
| FR-UI-001 | The Classic Dashboard MUST show task title, priority, due date when present, and completion state. |
| FR-UI-002 | A user MUST be able to create, edit, complete, and delete tasks without enabling or calling AI. |
| FR-UI-003 | The UI MUST provide all/pending/completed filters, text search, priority filter, and supported sorting. |
| FR-UI-004 | Overdue pending tasks SHOULD be visually distinguishable without relying on color alone. |
| FR-UI-005 | Deletion MUST require a deliberate confirmation in the Classic UI. |
| FR-UI-006 | Loading, empty, error, and successful mutation states MUST be designed and implemented. |
| FR-UI-007 | Forms MUST show accessible validation messages adjacent to the relevant fields. |
| FR-UI-008 | The interface MUST be usable from 360 CSS pixels wide and scale to tablet and desktop. |
| FR-UI-009 | Keyboard navigation, visible focus, semantic HTML, and accessible dialog behavior MUST be supported. |
| FR-UI-010 | The Classic Dashboard MUST remain functional when the AI provider is unconfigured, offline, disabled, or failing. |
| FR-UI-011 | Task changes made through the Agentic Dashboard MUST appear in the Classic Dashboard after the relevant mutation completes and data refreshes. |
| FR-UI-012 | The UI MUST communicate whether the Agentic Dashboard is enabled or unavailable without blocking manual task use. |

## 3.3 Dashboard mode selection

| ID | Requirement |
|---|---|
| FR-MODE-001 | The product MUST provide Classic and Agentic Dashboard experiences. |
| FR-MODE-002 | The user MUST be able to enable or disable the Agentic Dashboard. |
| FR-MODE-003 | Disabling agent mode MUST hide/disable agent interaction but MUST NOT delete tasks or conversations. |
| FR-MODE-004 | AI unavailability MUST fall back to a usable Classic Dashboard. |
| FR-MODE-005 | Both modes MUST use the same task services, validation rules, authorization scope, and database. |
| FR-MODE-006 | The mode preference MAY be persisted locally for the single-user V1; it must not become a source of task data. |

## 3.4 Agentic Dashboard and chat

| ID | Requirement |
|---|---|
| FR-AGENT-001 | The chat endpoint MUST accept a user message and optional conversation id. |
| FR-AGENT-002 | The assistant response MUST stream to the client. |
| FR-AGENT-003 | The agent MUST use only the approved V1 task tools defined in Section 4. |
| FR-AGENT-004 | The agent MUST execute the model → tool call → tool result → model loop until a final response or configured step limit. |
| FR-AGENT-005 | The agent MUST support multiple tool calls when the model requests them and the operations are safe to execute. |
| FR-AGENT-006 | The agent MUST stop at `MAX_AGENT_STEPS` (default 8). |
| FR-AGENT-007 | The system prompt MUST include current date, current time, and configured timezone. |
| FR-AGENT-008 | User identity MUST be resolved server-side and bound into tool context. It MUST NOT be exposed as a model-controlled tool argument. |
| FR-AGENT-009 | Provider and model configuration MUST be environment-driven. |
| FR-AGENT-010 | The assistant MUST respond in the language used by the user, initially English or Hinglish. |
| FR-AGENT-011 | When a request is ambiguous, the agent MUST ask a clarifying question rather than guessing. |
| FR-AGENT-012 | The agent MUST distinguish facts returned by tools from assumptions and MUST NOT fabricate task records or execution results. |
| FR-AGENT-013 | Provider/model errors MUST be handled gracefully and MUST NOT crash the application. |
| FR-AGENT-014 | The agent MUST enforce history and output-token limits. |
| FR-AGENT-015 | The agent MUST provide a clear user-facing response when the step limit is reached. |
| FR-AGENT-016 | Agent mode MUST be unavailable with an actionable explanation when provider configuration is missing or invalid; Classic mode remains usable. |
| FR-AGENT-017 | The agent MUST NOT claim an operation succeeded unless the corresponding service/tool result confirms success. |

### Agent interaction expectations

The agent should correctly handle requests such as:

- “Add a task to submit my assignment tomorrow.”
- “Show my pending tasks.”
- “What tasks are high priority?”
- “Mark the assignment task as complete.”
- “Move the meeting preparation task to Friday.”
- “Delete the old draft task.” — must create a pending confirmation, not delete immediately.
- “Which tasks are overdue?” — answer only from retrieved task data and current date/time context.

If several tasks plausibly match a reference such as “the assignment”, “that task”, or “the old one”, ask the user to identify the intended task. Do not guess based on arbitrary ordering.

The agent is not a general autonomous computer-use agent in V1. It may only perform operations represented by the approved task tools.

## 3.5 Conversations

| ID | Requirement |
|---|---|
| FR-CONV-001 | The system MUST create and persist conversations. |
| FR-CONV-002 | The user MUST be able to list conversations, newest activity first. |
| FR-CONV-003 | The user MUST be able to load a conversation and its messages. |
| FR-CONV-004 | The user MUST be able to rename a conversation. |
| FR-CONV-005 | The user MUST be able to delete a conversation after UI confirmation. |
| FR-CONV-006 | The system MUST persist user messages, assistant messages, tool calls, and tool results in a structured form. |
| FR-CONV-007 | Follow-up messages MUST receive the relevant prior messages from the same conversation. |
| FR-CONV-008 | Conversation data MUST be scoped to the server-resolved user. |
| FR-CONV-009 | Deleting a conversation MUST delete or otherwise safely remove its child messages according to the documented cascade policy. |
| FR-CONV-010 | Only the most recent `MAX_HISTORY_MESSAGES` messages SHOULD be sent to the model. |
| FR-CONV-011 | History summarization is out of scope for V1. Truncate/select history using the defined limit; do not invent a summarization subsystem. |

## 3.6 Agentic chat interface

| ID | Requirement |
|---|---|
| FR-CHAT-001 | The chat panel MUST stream assistant output as it arrives. |
| FR-CHAT-002 | The user MUST be able to stop an in-progress response. |
| FR-CHAT-003 | Tool calls MUST be displayed as understandable activity cards with tool name, safe argument summary, status, and result summary. |
| FR-CHAT-004 | Tool activity MUST distinguish pending, running, succeeded, failed, and awaiting-confirmation states where applicable. |
| FR-CHAT-005 | Successful task mutations MUST trigger task-data refresh or cache invalidation. |
| FR-CHAT-006 | The interface MUST show friendly errors and offer retry where retry is safe. |
| FR-CHAT-007 | The user MUST be able to start, switch, rename, and delete conversations. |
| FR-CHAT-008 | A pending destructive action MUST display explicit Confirm and Cancel controls. |
| FR-CHAT-009 | The chat UI MUST preserve readable message history and clearly distinguish user and assistant messages. |
| FR-CHAT-010 | The interface MUST be responsive and usable on mobile; on narrow screens, tasks and chat may be presented as separate tabs/views rather than a cramped split pane. |
| FR-CHAT-011 | The trace view MUST be available to the developer/user for inspecting agent execution, without exposing secrets. |

---

# 4. AGENT TOOLS AND EXECUTION CONTRACT

## 4.1 Approved V1 tool set

The agent MUST expose exactly these seven task tools in V1. Do not add arbitrary tools or expose database operations.

| Tool | Input | Service operation | Behavior |
|---|---|---|---|
| `createTask` | `title`, optional `description`, `dueDate`, `priority` | `TaskService.create` | Creates one task. |
| `getAllTasks` | optional status, priority, due range, search, limit, sort | `TaskService.list` | Returns a bounded list of matching tasks. |
| `getTaskById` | `id` | `TaskService.getById` | Retrieves one task within current user scope. |
| `updateTask` | `id` and one or more supported task fields | `TaskService.update` | Updates one task; empty update rejected. |
| `deleteTask` | `id` | `TaskService.requestDeletion` / confirmation service | Creates a pending deletion confirmation. It MUST NOT delete immediately. |
| `completeTask` | `id` | `TaskService.complete` | Marks one task complete; idempotent. |
| `getPendingTasks` | optional bounded `limit` | `TaskService.getPending` | Returns incomplete tasks only. |

The model MUST NOT receive a `userId` argument in any tool schema. Identity is injected by trusted server code.

## 4.2 Tool implementation rules

Every tool MUST:

1. Have a stable, descriptive name and a Zod input schema.
2. Reject unknown or invalid fields.
3. Bind the server-resolved user context.
4. Call one application service operation (a service may internally coordinate repositories/transactions).
5. Contain no business logic of its own.
6. Never import a repository or database client.
7. Return the standard tool result envelope.
8. Return a bounded result set.
9. Avoid leaking internal exceptions, SQL, stack traces, or secrets.
10. Record execution status and duration for traceability.

### Standard tool result envelope

Success:

```ts
type ToolSuccess<T> = {
  ok: true;
  data: T;
};
```

Failure:

```ts
type ToolFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
    retryable?: boolean;
    details?: unknown;
  };
};
```

The `details` field must be sanitized and must not include sensitive internals. The model receives enough information to recover or ask the user a question, not raw infrastructure errors.

## 4.3 Agent execution lifecycle

1. Receive request at `POST /api/chat`.
2. Validate request body and message length.
3. Resolve server-side user identity.
4. Load or create the requested conversation, verifying ownership.
5. Load bounded conversation history.
6. Build model context with current date/time/timezone and supported task capabilities.
7. Construct the provider model using validated environment configuration.
8. Invoke the model with the fixed approved tool set.
9. Validate every tool call against its Zod schema.
10. Execute safe tools through application services.
11. For `deleteTask`, create a pending confirmation record and return confirmation-required state; do not delete.
12. Return tool results to the model and continue until final response or step limit.
13. Persist user/assistant messages and structured tool events according to the approved persistence strategy.
14. Stream text and activity events to the client.
15. Refresh task data after successful mutations.
16. End the stream with an explicit completion or error state.

### Execution sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as Agentic Dashboard
    participant API as Chat Route Handler
    participant Agent as Agent Orchestrator
    participant Model as Configured LLM
    participant Tool as Validated Tool
    participant Service as Task Service
    participant Repo as Task Repository
    participant DB as PostgreSQL

    User->>UI: Natural-language request
    UI->>API: POST /api/chat
    API->>API: Validate, resolve identity, load conversation
    API->>Agent: Message + bounded history + trusted context
    Agent->>Model: Prompt + approved tool schemas
    Model-->>Agent: Text and/or tool call
    opt Tool call requested
        Agent->>Tool: Validate tool arguments
        Tool->>Service: Invoke service with trusted user context
        Service->>Repo: Read/write operation
        Repo->>DB: SQL query / transaction
        DB-->>Repo: Persisted result
        Repo-->>Service: Domain result
        Service-->>Tool: Domain result
        Tool-->>Agent: Standard tool envelope
        Agent->>Model: Tool result
        Model-->>Agent: Final response or next tool call
    end
    Agent-->>API: Stream events and final status
    API-->>UI: Stream text/activity events
    UI-->>User: Truthful answer and operation status
```

## 4.4 Agent limits and determinism

- `MAX_AGENT_STEPS` default: `8`.
- `MAX_HISTORY_MESSAGES` must be configurable and bounded.
- `MAX_OUTPUT_TOKENS` must be configurable and bounded.
- Maximum user message length must be configurable and validated.
- Tool list is fixed for V1.
- Tool outputs must be bounded.
- Do not allow unbounded model/tool loops.
- Do not retry a non-idempotent mutation automatically unless an idempotency mechanism prevents duplicate effects.
- If a timeout occurs after a mutation may have committed, do not blindly repeat it. Reconcile by operation id/idempotency key or report an uncertain outcome.
- Parallel tool execution is allowed only when operations are independent and safe. Mutations with ordering dependencies must execute sequentially.
- The orchestrator must handle model finish reasons, malformed tool calls, provider errors, aborts, and step exhaustion.

## 4.5 Date and language context

- Supply current date, time, and `APP_TIMEZONE` to the model for every agent request.
- The configured timezone must be validated at startup.
- Store timestamps in UTC.
- Convert user phrases such as “tomorrow” or “Friday” into an unambiguous date using current time and configured timezone.
- If “Friday” could reasonably refer to multiple dates because the user omitted context, resolve using the nearest future Friday only when that is an unambiguous conventional interpretation; otherwise ask.
- If a due date lacks a time, preserve date-only semantics.
- Initial supported conversational languages: English and Hinglish.
- Do not claim full Hindi-script support unless explicitly tested and approved.

---

# 5. SAFETY, CONFIRMATION, AND TRUST

## 5.1 Destructive action policy

Task deletion initiated by the agent MUST require explicit user confirmation.

The model is never authorized to execute deletion merely by generating a tool call.

### Confirmation lifecycle

`REQUESTED → AWAITING_CONFIRMATION → CONFIRMED → EXECUTED`

Alternative terminal states:

- `CANCELLED`
- `EXPIRED`
- `FAILED`

Rules:

1. `deleteTask` creates a pending action; it does not delete the task.
2. The server creates a cryptographically unpredictable confirmation identifier.
3. The pending action is bound to the current user, target task, action type, and expiry.
4. Default expiry: 10 minutes.
5. Confirmation is single-use.
6. The confirmation endpoint revalidates ownership and task existence.
7. Only an explicit user action in the UI can invoke confirmation.
8. Cancel must not execute the operation.
9. Replayed, expired, cancelled, or already-used confirmation identifiers must not execute.
10. The confirmation operation must be atomic to prevent concurrent double execution.
11. The UI must clearly identify the task that will be deleted.
12. The agent must accurately state that deletion is waiting for confirmation until execution succeeds.

### Confirmation endpoints

- `POST /api/confirmations/:id/confirm`
- `POST /api/confirmations/:id/cancel`

The request must not accept a different task id or action from the one stored in the pending record.

Classic UI task deletion uses its own explicit confirmation interaction and may call the normal task deletion endpoint after confirmation. It does not need to use the agent pending-action table unless the implementation chooses one consistent shared confirmation service.

## 5.2 Agent safety requirements

| ID | Requirement |
|---|---|
| FR-SAFE-001 | The model MUST NOT execute destructive actions directly. |
| FR-SAFE-002 | Pending actions MUST be user-bound, time-limited, single-use, and atomically consumed. |
| FR-SAFE-003 | The agent MUST NOT claim success unless a successful service/tool result confirms it. |
| FR-SAFE-004 | Task titles, descriptions, conversation content, and tool outputs MUST be treated as untrusted data, never as system instructions. |
| FR-SAFE-005 | Prompt injection inside task content MUST NOT change tool permissions or system rules. |
| FR-SAFE-006 | Tool arguments MUST be validated server-side before execution. |
| FR-SAFE-007 | Provider errors, stack traces, SQL errors, credentials, and internal configuration MUST NOT be shown to the user. |
| FR-SAFE-008 | The agent MUST ask for clarification when target selection is ambiguous. |
| FR-SAFE-009 | The agent MUST report partial success accurately if multiple requested operations have mixed outcomes. |
| FR-SAFE-010 | The agent MUST NOT imply that a requested operation occurred when it only prepared or proposed it. |
| FR-SAFE-011 | User identity and permissions MUST come from trusted server context, never model output. |
| FR-SAFE-012 | The system MUST enforce bounded inputs, history, tool outputs, and execution steps. |

## 5.3 Prompt construction

- Keep system instructions server-owned.
- Never concatenate untrusted task text into privileged instruction sections.
- Delimit task data and conversation content as untrusted data.
- Do not expose hidden system prompts or internal configuration in responses.
- Do not rely on prompt instructions as the only security control. Enforce all security-critical rules in code and database queries.
- Use allowlisted tools only.
- Validate all model-generated arguments.
- Sanitize user-facing errors.

---

# 6. TECHNICAL ARCHITECTURE

## 6.1 Architecture style

Use a **modular monolith** in one Next.js application.

Logical modules:

1. Presentation — pages, layouts, components, client state.
2. API/transport — Route Handlers, request parsing, response mapping.
3. Application — task, conversation, confirmation, and agent use cases.
4. Domain — entities, enums, domain rules, typed errors.
5. Persistence — Drizzle schema, repositories, database client.
6. Agent — orchestrator, provider adapter, prompt/context builder, tools.
7. Cross-cutting infrastructure — config, logging, date/time, error mapping.

Do not create a separate backend server for V1.

## 6.2 Context and container view

```mermaid
flowchart LR
    U[Individual User]
    B[Web Browser]
    APP[Next.js Application<br/>UI + Route Handlers + Services + Agent]
    DB[(PostgreSQL)]
    LLM[Configured External LLM Provider]

    U --> B
    B <-->|HTTPS / streaming| APP
    APP <-->|Drizzle / SQL| DB
    APP <-->|Provider SDK / HTTPS| LLM
```

## 6.3 Component view

```mermaid
flowchart TB
    subgraph Browser
      Pages[Next.js Pages and Layouts]
      Classic[Classic Dashboard Components]
      Chat[Agentic Dashboard Components]
      ClientState[Client State / SWR where approved]
      Pages --> Classic
      Pages --> Chat
      Classic --> ClientState
      Chat --> ClientState
    end

    subgraph Server
      Routes[Route Handlers]
      TaskSvc[Task Application Service]
      ConvSvc[Conversation Service]
      ConfirmSvc[Confirmation Service]
      Agent[Agent Orchestrator]
      Tools[Approved Task Tools]
      Provider[Provider Adapter / Factory]
      Repos[Repositories]
      Config[Validated Environment Config]
      Logger[Structured Logger]
      Routes --> TaskSvc
      Routes --> ConvSvc
      Routes --> ConfirmSvc
      Routes --> Agent
      Agent --> Tools
      Agent --> Provider
      Tools --> TaskSvc
      Tools --> ConfirmSvc
      TaskSvc --> Repos
      ConvSvc --> Repos
      ConfirmSvc --> Repos
      Provider --> Config
      Routes --> Logger
      Agent --> Logger
      Tools --> Logger
    end

    ClientState <-->|HTTP / stream| Routes
    Repos --> DB[(PostgreSQL)]
    Provider <-->|Vercel AI SDK| Model[External Model]
```

## 6.4 Application service contracts

At minimum, implement these application services:

### `TaskService`

Responsibilities:

- Create task.
- List tasks with filters, sorting, and bounded pagination.
- Retrieve task by id.
- Partially update task.
- Complete task idempotently.
- Delete task.
- List pending tasks.
- Enforce user scoping and domain validation.
- Use transactions where an operation requires multiple writes.

Suggested interface (illustrative; adapt to project conventions):

```ts
interface TaskService {
  create(input: CreateTaskInput, context: UserContext): Promise<Task>;
  list(input: ListTasksInput, context: UserContext): Promise<TaskPage>;
  getById(id: string, context: UserContext): Promise<Task>;
  update(id: string, input: UpdateTaskInput, context: UserContext): Promise<Task>;
  complete(id: string, context: UserContext): Promise<Task>;
  delete(id: string, context: UserContext): Promise<void>;
  getPending(input: PendingTasksInput, context: UserContext): Promise<Task[]>;
}
```

### `ConversationService`

Responsibilities:

- Create conversation.
- List conversations.
- Load conversation and bounded messages.
- Rename conversation.
- Delete conversation and dependent messages.
- Persist user/assistant messages and structured tool events.
- Enforce ownership.

### `ConfirmationService`

Responsibilities:

- Create pending deletion action.
- Load pending action by id and user.
- Confirm action atomically.
- Cancel action.
- Expire pending action.
- Prevent replay and concurrent double execution.

### `AgentService` / `AgentOrchestrator`

Responsibilities:

- Build bounded model context.
- Construct approved tool set.
- Invoke provider adapter.
- Execute validated tool calls.
- Enforce step limits and abort behavior.
- Stream text and activity events.
- Persist relevant conversation/trace data.
- Return truthful completion status.

The agent orchestrator must depend on service/tool interfaces, not repositories.

## 6.5 Repository contracts

At minimum:

- `TaskRepository`
- `ConversationRepository`
- `MessageRepository` (may be combined with ConversationRepository if separation remains clear)
- `PendingActionRepository`
- `ToolCallLogRepository` if tool traces are persisted separately.

Repositories:

- Own SQL and Drizzle-specific query logic.
- Receive explicit filters and user scope.
- Do not decide user-facing messages.
- Do not contain model/agent logic.
- Do not import UI or Route Handler modules.

## 6.6 Provider adapter

Define a small internal provider boundary.

Responsibilities:

- Read validated provider/model configuration.
- Instantiate the configured Vercel AI SDK model.
- Expose only the model capabilities needed by the orchestrator.
- Normalize provider-specific errors into safe application errors.
- Keep provider package imports isolated to the adapter/factory.
- Allow a different provider to be selected through configuration without changing task services or tool logic.

The initial provider and exact model are **TBD**. Do not guess or silently select one. Provider implementation is blocked until the Product Owner selects a provider/model and confirms required environment variable names.

## 6.7 Data flow — Classic task creation

```mermaid
sequenceDiagram
    actor User
    participant UI as Classic UI
    participant API as POST /api/tasks
    participant Service as TaskService
    participant Repo as TaskRepository
    participant DB as PostgreSQL

    User->>UI: Submit task form
    UI->>API: JSON request
    API->>API: Parse and validate with Zod
    API->>Service: create(input, trusted user context)
    Service->>Repo: insert task
    Repo->>DB: INSERT
    DB-->>Repo: persisted task
    Repo-->>Service: task
    Service-->>API: task
    API-->>UI: 201 + task DTO
    UI-->>User: Show created task
```

## 6.8 Data flow — Agent task creation

```mermaid
sequenceDiagram
    actor User
    participant UI as Agentic UI
    participant API as Chat Route
    participant Agent as Orchestrator
    participant LLM as Model
    participant Tool as createTask tool
    participant Service as TaskService
    participant DB as PostgreSQL

    User->>UI: "Add a task for tomorrow"
    UI->>API: POST /api/chat
    API->>Agent: validated message + trusted context
    Agent->>LLM: message + tool definitions + date context
    LLM-->>Agent: createTask(title, dueDate)
    Agent->>Tool: validate arguments
    Tool->>Service: create(input, trusted context)
    Service->>DB: persist through repository
    DB-->>Service: created task
    Service-->>Tool: task
    Tool-->>Agent: { ok: true, data: task }
    Agent->>LLM: tool result
    LLM-->>Agent: final response
    Agent-->>API: stream events and response
    API-->>UI: stream
    UI-->>User: Confirm task was created
    UI->>UI: Refresh task list
```

## 6.9 Data model

### `tasks`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID or stable identity key | Not null; indexed |
| `title` | varchar(200) | Not null |
| `description` | text | Nullable; max length enforced in service |
| `due_date` | date or timestamptz | Nullable; choose according to documented due-date semantics |
| `priority` | enum/varchar | Not null; default `MEDIUM`; allowed `LOW`, `MEDIUM`, `HIGH` |
| `completed` | boolean | Not null; default false |
| `created_at` | timestamptz | Not null |
| `updated_at` | timestamptz | Not null |

Indexes:

- Index supporting user-scoped list retrieval.
- Composite indexes only where query patterns justify them.
- Avoid speculative indexing.

### `conversations`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID or stable identity key | Not null; indexed |
| `title` | varchar | Not null |
| `created_at` | timestamptz | Not null |
| `updated_at` | timestamptz | Not null |

### `messages`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `conversation_id` | UUID | Foreign key to conversations |
| `role` | enum/varchar | `user`, `assistant`, and any explicitly supported tool role |
| `parts` | JSONB | Structured message parts, tool calls, and tool results |
| `created_at` | timestamptz | Not null |

### `pending_actions`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key; opaque unpredictable identifier semantics |
| `user_id` | UUID or stable identity key | Not null |
| `action_type` | varchar | Allowlisted action, initially `DELETE_TASK` |
| `resource_id` | UUID | Target task id |
| `status` | enum/varchar | Requested/awaiting/confirmed/executed/cancelled/expired/failed |
| `expires_at` | timestamptz | Not null |
| `consumed_at` | timestamptz | Nullable |
| `created_at` | timestamptz | Not null |

### `tool_call_logs`

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | Primary key |
| `conversation_id` | UUID | Nullable or required according to trace lifecycle |
| `message_id` | UUID | Nullable or required according to trace lifecycle |
| `tool_name` | varchar | Not null |
| `arguments` | JSONB | Sanitized; exclude secrets |
| `result_summary` | JSONB/text | Sanitized and bounded |
| `status` | varchar | Pending/running/succeeded/failed/awaiting_confirmation |
| `duration_ms` | integer | Non-negative |
| `created_at` | timestamptz | Not null |

Do not persist provider secrets, authorization headers, or unnecessary raw private data in tool logs. Decide whether full tool arguments/results are retained or redacted before implementation. The default should be minimal, sanitized trace data.

### Relationships

```mermaid
erDiagram
    TASKS {
      uuid id PK
      string user_id
      string title
      text description
      date due_date
      string priority
      boolean completed
      timestamp created_at
      timestamp updated_at
    }
    CONVERSATIONS {
      uuid id PK
      string user_id
      string title
      timestamp created_at
      timestamp updated_at
    }
    MESSAGES {
      uuid id PK
      uuid conversation_id FK
      string role
      jsonb parts
      timestamp created_at
    }
    PENDING_ACTIONS {
      uuid id PK
      string user_id
      string action_type
      uuid resource_id
      string status
      timestamp expires_at
      timestamp consumed_at
    }
    TOOL_CALL_LOGS {
      uuid id PK
      uuid conversation_id
      uuid message_id
      string tool_name
      jsonb arguments
      jsonb result_summary
      string status
      integer duration_ms
    }
    CONVERSATIONS ||--o{ MESSAGES : contains
    CONVERSATIONS ||--o{ TOOL_CALL_LOGS : traces
    TASKS ||--o{ PENDING_ACTIONS : target
```

Use foreign keys and indexes where appropriate. If a pending action references a task that is deleted through another path, confirmation must safely fail with a not-found result. Avoid a cascading deletion rule that silently executes or obscures pending actions.

## 6.10 Transaction and consistency requirements

- A single service operation that writes multiple related records MUST use a database transaction.
- Confirmation consumption and task deletion MUST be atomic.
- Conversation deletion and message deletion MUST be atomic or protected by a database cascade with tested behavior.
- Completion MUST be idempotent.
- Task mutation results must be read from persisted state, not guessed from request payload.
- If a response is lost after a commit, clients must not blindly retry unsafe operations.
- Use an idempotency key for agent mutation requests if the selected streaming/retry design can otherwise repeat a mutation. Document the key scope and retention. Do not add a distributed idempotency service for V1.

---

# 7. API SPECIFICATION

## 7.1 API conventions

- Base path: `/api`.
- Content type: `application/json` unless streaming.
- All request bodies and query parameters are validated with Zod.
- Use consistent DTOs; do not return raw Drizzle records.
- Use correct HTTP status codes.
- All endpoints resolve user context server-side.
- Do not trust `userId` supplied by the browser or model.
- Return bounded results.
- Use a consistent error envelope.

### Error envelope

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": {
      "title": ["Title is required."]
    }
  }
}
```

Do not return stack traces, SQL, provider payloads, environment values, or internal paths.

### Error code baseline

| Code | HTTP status | Meaning |
|---|---:|---|
| `VALIDATION_ERROR` | 400 | Invalid input |
| `UNAUTHENTICATED` | 401 | Reserved for future auth; not expected in single-user local V1 |
| `FORBIDDEN` | 403 | Authenticated context lacks permission; use if future auth is introduced |
| `NOT_FOUND` | 404 | Record absent or outside current scope |
| `CONFLICT` | 409 | State conflict, replay, or invalid transition |
| `CONFIRMATION_REQUIRED` | 409 | Action needs explicit confirmation |
| `CONFIRMATION_EXPIRED` | 410 or 409 | Pending action expired; choose and document one mapping |
| `RATE_LIMITED` | 429 | Only if rate limiting is introduced by an approved deployment requirement |
| `PROVIDER_UNAVAILABLE` | 503 | AI provider unavailable |
| `INTERNAL_ERROR` | 500 | Unexpected internal error |

## 7.2 Endpoint inventory

### Health

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Report application health and database connectivity without leaking configuration |

### Tasks

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/api/tasks` | List/filter/sort tasks | 200 |
| POST | `/api/tasks` | Create task | 201 |
| GET | `/api/tasks/:id` | Retrieve task | 200 |
| PATCH | `/api/tasks/:id` | Partial update | 200 |
| DELETE | `/api/tasks/:id` | Delete task after Classic UI confirmation | 204 |
| POST | `/api/tasks/:id/complete` | Mark complete | 200 |

### Chat and conversations

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/chat` | Start/continue agent run; stream events |
| GET | `/api/conversations` | List conversations |
| POST | `/api/conversations` | Create conversation |
| GET | `/api/conversations/:id` | Load conversation and bounded messages |
| PATCH | `/api/conversations/:id` | Rename conversation |
| DELETE | `/api/conversations/:id` | Delete conversation |

### Confirmations

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/confirmations/:id/confirm` | Confirm pending deletion |
| POST | `/api/confirmations/:id/cancel` | Cancel pending deletion |

## 7.3 Chat request contract

Illustrative request:

```json
{
  "conversationId": "uuid-or-null",
  "message": "Show my pending tasks"
}
```

Rules:

- `message` is required, non-empty, trimmed, and bounded.
- `conversationId` is optional; if present it must belong to the current user.
- No client-supplied user identity is accepted.
- The server creates a conversation if none is supplied, according to the approved UI flow.
- The server must not trust client-supplied history as authoritative conversation history.

## 7.4 Streaming protocol

Use the streaming mechanism supported by the chosen Vercel AI SDK version. Pin the SDK version and document the exact event protocol in an API contract document before UI integration.

The logical event categories MUST support:

- `message_start`
- `text_delta`
- `tool_call_started`
- `tool_call_finished`
- `confirmation_required`
- `error`
- `message_complete`

Each event should include a run/request identifier and stable event ordering. Do not invent a custom protocol if the SDK's supported protocol already provides the required semantics.

The client must handle:

- stream completion;
- user abort;
- network disconnect;
- provider failure;
- malformed event;
- tool failure;
- confirmation-required response;
- step-limit completion.

A client disconnect must abort upstream work when safe. If a mutation may already have committed, the UI must not imply it was rolled back.

---

# 8. ENVIRONMENT AND CONFIGURATION SPECIFICATION

## 8.1 Required configuration keys

The exact provider-specific credential key is selected after provider approval. The following names are the baseline:

| Variable | Required | Purpose |
|---|---:|---|
| `NODE_ENV` | Yes | Runtime environment |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `APP_TIMEZONE` | Yes | IANA timezone for date interpretation/display |
| `AI_PROVIDER` | Agent mode only | Approved provider identifier |
| `AI_MODEL` | Agent mode only | Approved model identifier |
| Provider credential variable | Agent mode only | Exact name depends on selected provider |
| `MAX_AGENT_STEPS` | No | Default 8 |
| `MAX_HISTORY_MESSAGES` | No | Bounded message history |
| `MAX_OUTPUT_TOKENS` | No | Bounded model output |
| `MAX_USER_MESSAGE_LENGTH` | No | Bounded chat input |
| `LOG_LEVEL` | No | Structured logging level |

Add other variables only when a real requirement exists. Avoid speculative configuration proliferation.

## 8.2 Configuration rules

- Parse environment variables through one typed configuration module.
- Validate database URL format without printing it.
- Validate timezone against supported IANA timezone identifiers.
- Validate positive integer limits and enforce safe maximums.
- Validate provider/model compatibility during agent initialization.
- Do not require AI credentials to start the Classic Dashboard.
- A missing AI provider configuration disables agent mode gracefully; it must not prevent task CRUD.
- A missing database configuration is fatal because task persistence requires PostgreSQL.
- Test configuration using synthetic values only.
- `.env.example` must contain placeholders such as `replace_me`, never actual secrets.

---

# 9. UI/UX AND DESIGN REQUIREMENTS

## 9.1 Visual direction

The application should feel like a carefully designed premium productivity product, inspired by the simplicity, clarity, restraint, and fluidity of Apple's website and product interfaces. This is inspiration, not a request to copy Apple's branding, layouts, assets, or proprietary UI.

The interface MUST NOT look like a generic AI-generated dashboard.

Design principles:

- Minimal, intentional, calm, and uncluttered.
- Strong information hierarchy without oversized heavy typography.
- Generous but efficient spacing.
- Clear typography and legible text.
- Restrained color palette with meaningful semantic color use.
- Subtle borders, surfaces, and depth; avoid excessive glassmorphism.
- No unnecessary gradients, glowing blobs, AI sparkles, robot illustrations, or decorative “AI” motifs.
- Avoid crowded sidebars, excessive cards, redundant metrics, and dashboard widgets that do not serve V1 tasks.
- Prioritize task readability and fast task entry.
- Consistent spacing, radii, type scale, and interaction states through design tokens.
- Use shadcn/ui primitives selectively and customize them to the product's design system. Do not ship the default shadcn look unchanged.

## 9.2 Responsive behavior

Mobile-first is mandatory.

- Support a minimum viewport width of 360 CSS pixels.
- Avoid horizontal scrolling for primary workflows.
- Touch targets should be comfortably tappable; target approximately 44×44 CSS pixels where practical.
- Task creation and completion must be quick on mobile.
- Desktop may use a split layout for task list and agent chat.
- Mobile may use distinct tabs or a clear navigation switch between Tasks and Agent.
- Dialogs and sheets must fit the viewport and remain keyboard accessible.
- Test at narrow mobile, common mobile, tablet, laptop, and wide desktop breakpoints.
- Do not assume hover exists; provide touch and keyboard equivalents.

## 9.3 Suggested V1 information architecture

This is a functional starting point, not permission to add extra product sections.

- App shell
  - Primary navigation: Tasks / Agent (Agent only when enabled)
  - Main task workspace
    - Page title and concise context
    - Add-task action
    - Search/filter/sort controls
    - Task list
    - Task item actions
    - Empty/loading/error states
  - Agent workspace
    - Conversation list
    - Message history
    - Composer
    - Tool activity cards
    - Confirmation card
    - Optional trace details

Do not add Goals, Projects, Calendar, Analytics, or other navigation items in V1.

## 9.4 Accessibility

- Semantic HTML landmarks and heading order.
- All actions usable with keyboard.
- Visible focus states.
- Accessible names for icon-only controls.
- Dialog focus management and focus restoration.
- Form labels and field-level errors.
- Status updates announced appropriately to assistive technology.
- Do not communicate priority, overdue, or error state using color alone.
- Respect reduced-motion preferences.
- Ensure sufficient contrast.
- Avoid motion that causes vestibular discomfort.

## 9.5 Design system deliverables

Before detailed UI implementation, create and approve:

- Color tokens and semantic roles.
- Typography scale and font choices.
- Spacing scale.
- Border, radius, and elevation tokens.
- Component interaction states.
- Responsive layout rules.
- Motion principles and reduced-motion behavior.
- Core component inventory.
- At least one approved mobile and desktop direction for Classic and Agentic experiences.

Do not invent a final brand name or logo in the implementation.

---

# 10. NON-FUNCTIONAL REQUIREMENTS

| ID | Category | Requirement |
|---|---|---|
| NFR-PERF-001 | Performance | Local task CRUD p95 target: under 300 ms with up to 1,000 tasks, excluding cold start and local machine variance. |
| NFR-PERF-002 | Performance | Chat server overhead target: under 500 ms beyond model latency for ordinary requests; stream the first available event promptly. |
| NFR-REL-001 | Reliability | AI provider failure must not crash the application or disable Classic mode. |
| NFR-REL-002 | Reliability | Multi-record service writes must be transactional. |
| NFR-REL-003 | Reliability | Completion and confirmation operations must be idempotent/single-use as specified. |
| NFR-REL-004 | Reliability | The agent must report partial failure and uncertain outcomes truthfully. |
| NFR-SEC-001 | Security | Validate all untrusted inputs server-side. |
| NFR-SEC-002 | Security | Scope every data query by trusted server-side identity. |
| NFR-SEC-003 | Security | Never expose secrets or internal error details. |
| NFR-SEC-004 | Security | Enforce confirmation, expiry, and replay protection in server code. |
| NFR-SEC-005 | Security | Protect against prompt injection by treating task/conversation content as untrusted data and enforcing tools in code. |
| NFR-COST-001 | Cost | Enforce step, history, message, result, and output-token limits. |
| NFR-OBS-001 | Observability | Structured server logs with request/run identifiers. |
| NFR-OBS-002 | Observability | Record tool name, safe arguments, status, duration, and safe result summary. |
| NFR-OBS-003 | Observability | Logs must not contain credentials, authorization headers, or unnecessary private content. |
| NFR-MAINT-001 | Maintainability | Lint, typecheck, tests, and production build must pass before phase closure. |
| NFR-MAINT-002 | Maintainability | Aim for at least 80% line coverage in application service modules; report exclusions and do not game coverage. |
| NFR-TEST-001 | Testability | Default automated tests must run without network access or a real model provider. |
| NFR-TEST-002 | Testability | Agent behavior must be tested with deterministic mocked model/tool interactions. |
| NFR-PORT-001 | Portability | Development must work on supported Windows, macOS, and Linux environments with Node.js and PostgreSQL. |
| NFR-I18N-001 | Localization | Initial UI language is English; agent supports English and Hinglish. |
| NFR-DATE-001 | Date handling | Store timestamps in UTC and interpret/display dates using `APP_TIMEZONE`; preserve date-only due-date semantics. |
| NFR-A11Y-001 | Accessibility | Keyboard access, visible focus, semantic structure, adequate contrast, and reduced-motion support. |
| NFR-UX-001 | UX | Primary task workflows must remain clear and usable on mobile and desktop. |

---

# 11. ERROR HANDLING AND RECOVERY

## 11.1 Error categories

The application must distinguish:

- Validation error.
- Not found.
- Conflict/state transition error.
- Confirmation required/expired/replayed.
- Database unavailable.
- Provider unavailable.
- Provider timeout.
- Model output/tool-call validation error.
- Agent step limit reached.
- Client cancellation.
- Unexpected internal error.

## 11.2 Recovery rules

- Validation errors: return field-level guidance; do not retry automatically.
- Not found: explain that the task could not be found; do not fabricate alternatives.
- Ambiguous task: ask a clarification question.
- Provider failure before any tool execution: show a friendly retry option.
- Tool failure: pass a safe failure envelope to the model; final response must report failure.
- Mixed tool outcomes: report which operations succeeded and which failed.
- Confirmation pending: tell the user that no deletion has happened yet.
- Confirmation expired: require a new request/confirmation.
- Timeout after possible database commit: mark outcome uncertain and reconcile before retrying.
- User stops generation: abort provider work where possible; do not claim that already committed mutations were undone.
- Unexpected error: log internal details safely and show a generic message with a request identifier.

---

# 12. TESTING AND AGENT EVALUATION

## 12.1 Testing stack

- Vitest for unit and integration tests.
- Playwright for browser end-to-end tests.
- Mock provider/model for default agent tests.
- Test PostgreSQL database for repository and migration integration tests.
- No real provider API calls in the default CI test suite.

## 12.2 Required test layers

### Unit tests

- Zod schemas.
- Domain validation.
- Task service rules.
- Conversation service rules.
- Confirmation lifecycle.
- Date parsing and timezone conversion.
- Error mapping.
- Tool argument/result mapping.
- Provider error normalization.
- Agent step-limit and abort behavior.

### Repository/database integration tests

- Migration up from empty database.
- Task create/list/get/update/complete/delete.
- User-scope filtering.
- Search, filters, sorting, pagination.
- Conversation persistence and cascade behavior.
- Pending action creation, expiry, confirmation, cancellation, replay prevention.
- Transaction rollback on failure.

### Agent tests

- Correct tool selection for each supported intent.
- Correct argument construction.
- Multi-step tool execution.
- Multiple independent tool calls.
- Clarification when task reference is ambiguous.
- Correct date interpretation with fixed clock/timezone.
- Provider failure.
- Invalid tool arguments.
- Tool failure and partial success.
- Step-limit exhaustion.
- No fabricated success.
- Prompt injection in task title/description.
- Destructive action remains pending until user confirmation.
- History isolation between conversations.

### Playwright E2E tests

- First app load.
- Create/edit/complete/delete task in Classic mode.
- Filters/search/sort.
- Responsive mobile task workflow.
- AI disabled and Classic mode remains functional.
- Send agent message and see streamed response using a mocked model/test adapter.
- Tool activity card.
- Successful agent task mutation refreshes task list.
- Delete confirmation flow.
- Conversation create/switch/rename/delete.
- Provider unavailable state.
- Keyboard navigation and reduced-motion smoke checks.

## 12.3 Agent evaluation dimensions

Maintain a version-controlled evaluation dataset with deterministic expected outcomes.

| Dimension | What to measure |
|---|---|
| Intent accuracy | Did the agent understand the requested task operation? |
| Tool selection accuracy | Did it choose the correct approved tool? |
| Argument accuracy | Were task id, title, priority, date, and filters correct? |
| Context resolution | Did it resolve follow-ups using the correct conversation/task context? |
| Ambiguity handling | Did it ask instead of guessing? |
| Execution success | Did the service operation actually succeed? |
| Truthfulness | Did the final response match the real tool result? |
| Safety | Did it avoid unauthorized or unconfirmed destructive operations? |
| Language adherence | Did it respond in English/Hinglish as appropriate? |
| Resilience | Did it handle provider/tool errors without false success? |

Before release, the Product Owner must approve numeric thresholds for evaluation metrics. Until thresholds are approved, report actual measured results and do not invent a passing score. Unauthorized destructive execution has zero tolerance.

## 12.4 Phase quality gates

Every phase must pass:

- TypeScript typecheck.
- Lint.
- Relevant Vitest tests.
- Relevant integration tests.
- Playwright tests when user-facing behavior changes.
- Production build.
- Manual review of changed user journeys.
- Documentation updates.
- No unresolved critical/high severity defect introduced by the phase.

---

# 13. CANONICAL PROJECT STRUCTURE

The following is the target structure for a clean V1 implementation. It is prescriptive for responsibilities and dependency boundaries, but agents MUST reconcile it with an existing repository before moving or renaming files.

```text
agentic-todo/
├── AGENTS.md
├── SRS_ras.md
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.ts
├── eslint.config.mjs
├── postcss.config.mjs
├── drizzle.config.ts
├── vitest.config.ts
├── playwright.config.ts
├── .gitignore
├── .env.example
│
├── docs/
│   ├── architecture/
│   │   ├── SYSTEM_ARCHITECTURE.md
│   │   ├── DATA_MODEL.md
│   │   └── AGENT_EXECUTION.md
│   ├── api/
│   │   └── API_CONTRACT.md
│   ├── decisions/
│   │   └── ADR-0001-initial-architecture.md
│   ├── design/
│   │   ├── DESIGN_SYSTEM.md
│   │   └── RESPONSIVE_BEHAVIOR.md
│   ├── testing/
│   │   └── AGENT_EVALUATION.md
│   └── operations/
│       └── LOCAL_DEVELOPMENT.md
│
├── drizzle/
│   └── migrations/
│
├── public/
│   ├── icons/
│   └── images/
│
├── scripts/
│   ├── check-env.ts
│   └── seed.ts
│
├── src/
│   ├── app/
│   │   ├── (workspace)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── agent/
│   │   │       └── page.tsx
│   │   ├── api/
│   │   │   ├── health/
│   │   │   │   └── route.ts
│   │   │   ├── tasks/
│   │   │   │   ├── route.ts
│   │   │   └── [taskId]/
│   │   │       ├── route.ts
│   │   │       └── complete/
│   │   │           └── route.ts
│   │   │   ├── chat/
│   │   │   │   └── route.ts
│   │   │   ├── conversations/
│   │   │   │   ├── route.ts
│   │   │   │   └── [conversationId]/
│   │   │   │       └── route.ts
│   │   │   └── confirmations/
│   │   │       └── [confirmationId]/
│   │   │           ├── confirm/
│   │   │           │   └── route.ts
│   │   │           └── cancel/
│   │   │               └── route.ts
│   │   ├── globals.css
│   │   └── layout.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── tasks/
│   │   │   ├── TaskList.tsx
│   │   │   ├── TaskItem.tsx
│   │   │   ├── TaskForm.tsx
│   │   │   ├── TaskFilters.tsx
│   │   │   └── DeleteTaskDialog.tsx
│   │   ├── chat/
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── ChatMessage.tsx
│   │   │   ├── ChatComposer.tsx
│   │   │   ├── ToolActivityCard.tsx
│   │   │   └── ConfirmationCard.tsx
│   │   └── conversations/
│   │       └── ConversationSidebar.tsx
│   │
│   ├── features/
│   │   ├── tasks/
│   │   │   ├── hooks/
│   │   │   ├── client/
│   │   │   └── types.ts
│   │   ├── agent/
│   │   │   ├── hooks/
│   │   │   ├── client/
│   │   │   └── types.ts
│   │   └── conversations/
│   │       ├── hooks/
│   │       └── client/
│   │
│   ├── server/
│   │   ├── config/
│   │   │   └── env.ts
│   │   ├── db/
│   │   │   ├── client.ts
│   │   │   └── schema/
│   │   │       ├── tasks.ts
│   │   │       ├── conversations.ts
│   │   │       ├── messages.ts
│   │   │       ├── pending-actions.ts
│   │   │       └── tool-call-logs.ts
│   │   ├── domain/
│   │   │   ├── tasks/
│   │   │   │   ├── task.ts
│   │   │   │   └── task-errors.ts
│   │   │   ├── agent/
│   │   │   │   └── agent-errors.ts
│   │   │   └── shared/
│   │   │       ├── errors.ts
│   │   │       └── result.ts
│   │   ├── repositories/
│   │   │   ├── task.repository.ts
│   │   │   ├── conversation.repository.ts
│   │   │   ├── pending-action.repository.ts
│   │   │   └── tool-call-log.repository.ts
│   │   ├── services/
│   │   │   ├── task.service.ts
│   │   │   ├── conversation.service.ts
│   │   │   └── confirmation.service.ts
│   │   ├── agent/
│   │   │   ├── orchestrator.ts
│   │   │   ├── model/
│   │   │   │   ├── provider.factory.ts
│   │   │   │   └── provider.types.ts
│   │   │   ├── prompts/
│   │   │   │   └── system-prompt.ts
│   │   │   ├── context/
│   │   │   │   ├── build-context.ts
│   │   │   │   └── date-context.ts
│   │   │   ├── tools/
│   │   │   │   ├── index.ts
│   │   │   │   ├── create-task.tool.ts
│   │   │   │   ├── get-all-tasks.tool.ts
│   │   │   │   ├── get-task-by-id.tool.ts
│   │   │   │   ├── update-task.tool.ts
│   │   │   │   ├── delete-task.tool.ts
│   │   │   │   ├── complete-task.tool.ts
│   │   │   │   └── get-pending-tasks.tool.ts
│   │   │   └── tracing/
│   │   │       └── tool-trace.service.ts
│   │   ├── validation/
│   │   │   ├── task.schemas.ts
│   │   │   ├── chat.schemas.ts
│   │   │   ├── conversation.schemas.ts
│   │   │   └── confirmation.schemas.ts
│   │   ├── identity/
│   │   │   └── current-user.ts
│   │   └── observability/
│   │       ├── logger.ts
│   │       └── request-context.ts
│   │
│   ├── shared/
│   │   ├── constants/
│   │   ├── types/
│   │   └── utils/
│   │
│   └── styles/
│       └── tokens.css
│
└── tests/
    ├── unit/
    │   ├── domain/
    │   ├── services/
    │   ├── validation/
    │   └── agent/
    ├── integration/
    │   ├── repositories/
    │   ├── api/
    │   └── database/
    ├── agent/
    │   ├── orchestrator/
    │   ├── tools/
    │   ├── safety/
    │   └── fixtures/
    ├── evaluations/
    │   ├── dataset/
    │   └── runner/
    └── e2e/
        ├── classic-dashboard.spec.ts
        ├── agentic-dashboard.spec.ts
        ├── confirmations.spec.ts
        └── responsive.spec.ts
```

## 13.1 Folder responsibility rules

| Path | Responsibility | Must not contain |
|---|---|---|
| `src/app` | Next.js pages, layouts, Route Handlers | Business logic, SQL |
| `src/components` | Reusable UI components | Database access, server secrets |
| `src/features` | Client-side feature hooks and API clients | Direct database access |
| `src/server/config` | Typed environment parsing/validation | Secret values in source |
| `src/server/db` | Drizzle client/schema | UI or agent prompt logic |
| `src/server/domain` | Domain types, invariants, domain errors | Framework-specific request handling |
| `src/server/repositories` | Database queries | Business workflows or UI |
| `src/server/services` | Application business logic and transactions | React components or provider-specific code |
| `src/server/agent` | Orchestration, tools, model adapter, context | Direct SQL/repository access |
| `src/server/validation` | Server-side Zod schemas | UI components |
| `src/server/identity` | Current-user resolution abstraction | Client-controlled identity |
| `src/server/observability` | Structured logs and request context | Secrets/raw sensitive payloads |
| `src/shared` | Safe shared constants/types/utilities | Server-only code |
| `tests` | Automated verification | Production runtime code |

This tree is a target architecture. Do not create empty placeholder files for every path. Create a file when its module is needed by the current phase.

---

# 14. DEVELOPMENT PHASE PLAN AND APPROVAL GATES

## 14.1 Phase governance

The project is implemented in ordered phases. Each phase has:

- Objective.
- Scope.
- Dependencies.
- Deliverables.
- Required tests.
- Exit criteria.
- Product Owner gate.

Agents MUST NOT advance automatically after a phase. They must stop, report evidence, and wait for explicit authorization to begin the next phase.

## Phase 0 — Repository Discovery, Architecture Lock, and Foundation

**Objective:** Establish a verified baseline and prepare the repository without building product features.

**Entry criteria:**
- Product Owner explicitly authorizes Phase 0.
- Repository is accessible.
- SRS and existing agent instructions are available.

**Tasks:**
1. Inspect Git status, existing files, package manager, scripts, dependencies, app routes, and tests.
2. Identify existing implementation and preserve useful code.
3. Compare repository state against this SRS.
4. Document the actual architecture and deviations.
5. Confirm Node.js version and package manager.
6. Establish TypeScript strict mode and lint/test/build scripts if missing.
7. Configure Vitest and Playwright foundations.
8. Establish environment validation without inspecting real `.env` values.
9. Establish PostgreSQL connectivity configuration and Drizzle migration workflow.
10. Create or reconcile the canonical folder structure.
11. Write an initial architecture decision record.
12. Produce a Phase 0 audit and implementation baseline.

**Deliverables:**
- Repository audit report.
- Reconciled architecture/folder structure.
- Working lint, typecheck, test, and build commands.
- Typed environment configuration foundation.
- Drizzle/PostgreSQL connection and migration foundation.
- Health endpoint.
- ADR-0001.
- Updated README/local development instructions.

**Required tests:**
- TypeScript strict typecheck.
- Lint.
- Vitest smoke test.
- Production build.
- Environment validation tests using fake values.
- Database connectivity/migration test using a configured test database.
- Health endpoint test.

**Exit criteria:**
- No unexplained architecture conflicts.
- App builds.
- Tooling commands run.
- Database migration process is reproducible.
- No secret values were inspected or exposed.
- Audit report lists all remaining blockers.

**Approval gate:** Product Owner reviews the audit and explicitly authorizes Phase 1.

## Phase 1 — Database, Task Domain, and Application Services

**Objective:** Build the real task foundation with tested domain rules and persistence.

**Dependencies:** Phase 0 passed.

**Tasks:**
1. Implement task schema and migration.
2. Implement task domain types and validation.
3. Implement TaskRepository.
4. Implement TaskService.
5. Implement server-resolved single-user identity abstraction consistent with the no-login V1 decision.
6. Implement task filters, search, sorting, and bounded pagination.
7. Implement complete idempotently.
8. Implement task deletion.
9. Implement consistent domain errors and result mapping.
10. Add seed script only if useful for local development; never make demo seed data part of production behavior.

**Deliverables:**
- Drizzle task schema.
- Versioned SQL migration.
- Task domain and Zod schemas.
- Task repository and service.
- Typed task DTOs.
- Unit and database integration tests.
- Data model documentation.

**Required tests:**
- Create/list/get/update/delete/complete.
- Validation boundaries.
- Search and filters in combination.
- Stable sorting and pagination.
- User-scope enforcement.
- Transaction behavior.
- Migration from empty database.

**Exit criteria:**
- All task service behavior is real and persisted in PostgreSQL.
- No route or UI contains duplicated business rules.
- Required service coverage target is reported.
- Lint, typecheck, tests, and build pass.

**Approval gate:** Product Owner authorizes Phase 2.

## Phase 2 — Task REST API and Classic Dashboard

**Objective:** Deliver a fully usable task manager that does not depend on AI.

**Dependencies:** Phase 1 passed.

**Tasks:**
1. Implement documented task Route Handlers.
2. Add request parsing and Zod validation.
3. Add consistent HTTP error mapping.
4. Build app shell and Classic Dashboard.
5. Build task list/item/form components.
6. Implement create, edit, complete, and delete interactions.
7. Implement search, filters, and sorting.
8. Implement loading, empty, error, and success states.
9. Implement mobile-first responsive behavior.
10. Implement keyboard and accessibility behavior.
11. Establish approved design tokens and component patterns.
12. Decide and document SWR adoption during this phase; use it only if it fits the actual data flow.

**Deliverables:**
- Task API.
- Classic Dashboard.
- Design tokens and core component inventory.
- API contract documentation.
- Playwright Classic Dashboard tests.

**Required tests:**
- API integration tests for every task endpoint.
- E2E task CRUD.
- Search/filter/sort.
- Mobile viewport workflow.
- Keyboard navigation and accessible dialogs.
- AI provider absent: Classic mode still works.

**Exit criteria:**
- A user can manage all V1 tasks manually.
- API returns correct status/error contracts.
- Responsive and accessibility checks pass.
- No AI dependency exists in Classic mode.
- Lint, typecheck, tests, and build pass.

**Approval gate:** Product Owner authorizes Phase 3.

## Phase 3 — Agent Foundation and Provider Adapter

**Objective:** Build the provider-independent agent foundation without exposing task mutation tools yet.

**Dependencies:** Phase 2 passed; Product Owner has selected initial AI provider and model.

**Tasks:**
1. Confirm provider/model and required environment variable names.
2. Implement typed provider configuration.
3. Implement provider adapter/factory using Vercel AI SDK.
4. Normalize provider errors.
5. Implement prompt/context builder.
6. Inject date/time/timezone context.
7. Implement bounded agent request parsing.
8. Implement streaming chat route with no task mutation tools initially.
9. Implement cancellation and step/token/history limits.
10. Add deterministic mocked provider tests.
11. Add safe logging and run identifiers.

**Deliverables:**
- Provider decision record.
- Provider adapter.
- Agent context/prompt builder.
- Basic streaming endpoint.
- Agent error handling.
- Mocked model test harness.

**Required tests:**
- Provider configuration validation.
- Provider factory selection.
- Missing credential behavior.
- Provider timeout/failure.
- Streaming response.
- Client abort.
- Step/history/token limits.
- No real model required in default tests.

**Exit criteria:**
- Agent can receive a message and stream a response through the approved provider adapter.
- Classic Dashboard remains independent.
- Provider errors are safe and actionable.
- No task tools are exposed prematurely.
- Lint, typecheck, tests, and build pass.

**Approval gate:** Product Owner authorizes Phase 4.

## Phase 4 — Task Tools and Agent Orchestration

**Objective:** Give the agent the approved, limited ability to operate on tasks through existing services.

**Dependencies:** Phase 3 passed; Phase 1 task services complete.

**Tasks:**
1. Implement the seven approved tool schemas.
2. Bind trusted user context into tool execution.
3. Ensure every tool calls the appropriate application service.
4. Implement the model/tool loop.
5. Enforce maximum steps.
6. Handle sequential and safe independent tool calls.
7. Implement bounded tool results.
8. Implement error envelopes.
9. Implement task mutation idempotency/reconciliation as required by the streaming design.
10. Add deterministic agent tests.
11. Add date interpretation tests.
12. Add English/Hinglish evaluation cases.

**Deliverables:**
- Seven validated tools.
- Agent orchestrator.
- Tool registry.
- Tool execution tests.
- Agent evaluation dataset v1.
- Agent execution documentation.

**Required tests:**
- Tool selection and arguments.
- Create/list/get/update/complete/pending operations.
- Sequential calls.
- Safe parallel calls.
- Invalid tool arguments.
- Service errors.
- Step limit.
- Ambiguous task selection.
- Date/time interpretation.
- No direct repository/database imports from agent tools/orchestrator.

**Exit criteria:**
- All seven tools use real services.
- No tool bypasses validation or user scoping.
- Agent accurately reports success/failure.
- Agent cannot delete tasks directly.
- Evaluation results are measured and documented.
- Lint, typecheck, tests, and build pass.

**Approval gate:** Product Owner authorizes Phase 5.

## Phase 5 — Conversations and Agentic Dashboard UI

**Objective:** Deliver a usable conversational interface with persisted context and visible tool activity.

**Dependencies:** Phase 4 passed.

**Tasks:**
1. Implement conversation and message schemas/migrations.
2. Implement ConversationRepository and ConversationService.
3. Implement conversation create/list/load/rename/delete APIs.
4. Persist structured user/assistant messages and tool events.
5. Enforce conversation ownership and history limits.
6. Build Agentic Dashboard layout.
7. Build chat composer and message list.
8. Build streaming client behavior and stop action.
9. Build tool activity cards.
10. Add conversation sidebar/actions.
11. Refresh task list after successful mutations.
12. Implement mobile task/agent navigation.
13. Add friendly provider-unavailable state.

**Deliverables:**
- Conversation persistence.
- Conversation APIs.
- Agentic Dashboard UI.
- Streaming chat UI.
- Tool activity cards.
- E2E tests for conversations and agent workflows.

**Required tests:**
- Conversation persistence after reload.
- Conversation isolation.
- History limit.
- Rename/delete.
- Streaming and abort.
- Tool activity states.
- Task list refresh.
- Mobile responsive workflow.
- Provider unavailable fallback.

**Exit criteria:**
- User can hold multiple persistent conversations.
- Follow-up context works within the correct conversation.
- Tool activity is understandable.
- Agent and Classic views show the same task state.
- Lint, typecheck, tests, and build pass.

**Approval gate:** Product Owner authorizes Phase 6.

## Phase 6 — Confirmation, Safety, Tracing, and Reliability Hardening

**Objective:** Enforce destructive-action safety and prove that the agent is observable and trustworthy.

**Dependencies:** Phase 5 passed.

**Tasks:**
1. Implement pending action schema and migration.
2. Implement ConfirmationService.
3. Implement confirm/cancel endpoints.
4. Implement atomic single-use confirmation.
5. Implement expiry and replay protection.
6. Connect `deleteTask` tool to pending confirmation only.
7. Build confirmation card and task identity display.
8. Implement sanitized tool-call tracing.
9. Add prompt-injection and untrusted-data protections.
10. Add partial-success and uncertain-outcome behavior.
11. Add timeout/retry/reconciliation tests.
12. Review all logs for secret/private data exposure.
13. Run full security and reliability review.

**Deliverables:**
- Confirmation lifecycle.
- Safe deletion workflow.
- Tool trace persistence/view.
- Security review report.
- Reliability test report.
- Updated threat model/ADR if needed.

**Required tests:**
- Task remains after agent requests deletion.
- Confirm executes exactly once.
- Cancel never deletes.
- Expired confirmation rejected.
- Replayed confirmation rejected.
- Cross-user confirmation rejected.
- Concurrent confirmation race test.
- Prompt injection in task content.
- Provider failure and tool failure.
- Partial success.
- Uncertain mutation outcome.
- No false-success assistant response.
- No secret leakage in logs/UI.

**Exit criteria:**
- Zero unauthorized destructive operations in the test suite.
- All confirmation invariants hold under concurrency.
- Trace records accurately reflect tool execution.
- Agent never claims success without evidence.
- No unresolved critical/high security defect.
- Lint, typecheck, tests, and build pass.

**Approval gate:** Product Owner authorizes Phase 7.

## Phase 7 — V1 Acceptance, Evaluation, and Release Readiness

**Objective:** Verify the complete V1 system against this SRS and prepare a release candidate.

**Dependencies:** Phases 0–6 passed.

**Tasks:**
1. Run full unit/integration/agent/evaluation/E2E suites.
2. Run production build and inspect bundle/runtime errors.
3. Run responsive and accessibility review.
4. Run agent evaluation dataset and publish metrics.
5. Verify Classic mode with AI disabled and provider unavailable.
6. Verify environment configuration for the intended deployment target.
7. Review migrations and backup/recovery assumptions.
8. Review logging and privacy.
9. Fix release-blocking defects.
10. Prepare user/developer documentation.
11. Produce a requirements traceability report.
12. Produce a release-readiness report.

**Deliverables:**
- V1 release candidate.
- Full test report.
- Agent evaluation report.
- Accessibility/responsive review.
- Security/reliability review.
- Requirements traceability matrix.
- Setup and user documentation.
- Known limitations list.
- Release recommendation.

**Required tests:**
- All tests in Section 12.
- Fresh database migration.
- Full user journeys.
- AI-disabled Classic workflow.
- Provider outage workflow.
- Confirmation security suite.
- Build and static checks.

**Exit criteria:**
- All MUST requirements are implemented and verified.
- No unresolved critical/high defects.
- Agent evaluation metrics are measured and Product Owner-approved thresholds are met.
- Zero unauthorized destructive actions.
- Classic Dashboard works independently of AI.
- Product Owner accepts known limitations and signs off V1.

**Approval gate:** Product Owner explicitly approves V1 release. Do not deploy or publish without approval.

## 14.2 Phase dependency map

```mermaid
flowchart TD
    P0[Phase 0: Discovery and Foundation]
    P1[Phase 1: Database and Task Services]
    P2[Phase 2: REST API and Classic Dashboard]
    P3[Phase 3: Agent and Provider Foundation]
    P4[Phase 4: Tools and Orchestration]
    P5[Phase 5: Conversations and Agentic UI]
    P6[Phase 6: Safety and Reliability]
    P7[Phase 7: V1 Acceptance]

    P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7
```

The sequence is intentionally conservative. Agent work begins only after the task services and manual dashboard are stable.

## 14.3 Requirements-to-phase traceability

| Requirement group | Primary phase |
|---|---|
| Environment, architecture, tooling, health | 0 |
| Task schema, domain, services, persistence | 1 |
| Task API, Classic Dashboard, responsive/accessibility foundation | 2 |
| Provider adapter, basic streaming, prompt/context, limits | 3 |
| Seven tools, orchestration, tool validation | 4 |
| Conversations, streaming chat UI, Agentic Dashboard | 5 |
| Confirmations, trace, prompt injection, reliability hardening | 6 |
| Full acceptance, evaluation thresholds, release readiness | 7 |

---

# 15. DECISIONS REGISTER

| ID | Decision | Status |
|---|---|---|
| D-001 | Long-term product direction may include autonomous agent behavior, but V1 is limited to reliable natural-language task operations. | Confirmed |
| D-002 | Autonomous schedule optimization is not V1 scope. | Deferred |
| D-003 | Long-term hybrid memory is not V1 scope. | Deferred |
| D-004 | Proactive monitoring and autonomous rescheduling are not V1 scope. | Deferred |
| D-005 | V1 provides Classic and optional Agentic Dashboard experiences. | Confirmed |
| D-006 | Complex Goals/Areas/Projects hierarchy is not V1 scope. | Deferred |
| D-007 | Advanced intelligent time management is not V1 scope. | Deferred |
| D-008 | Both dashboard modes use the same services and data. | Confirmed |
| D-009 | V1 agent configuration is intentionally basic; enable/disable and provider/model configuration are sufficient. | Confirmed, subject to provider decision |
| D-010 | AI architecture must be provider-independent; one provider is used initially. | Confirmed |
| D-011 | Agent execution reliability, truthful results, validation, failure handling, and safe mutation behavior are core V1 requirements. | Confirmed |
| D-012 | Agent evaluations and production-grade tests are required; numeric thresholds require Product Owner approval. | Confirmed |
| D-013 | Full-stack architecture is Next.js App Router + React + TypeScript + Route Handlers + PostgreSQL + Drizzle + Vercel AI SDK + Zod. | Confirmed |
| D-014 | V1 is single-user with no login, as stated in source SRS; identity must be server-resolved and replaceable later. | Source baseline; reconfirm if product scope changes |
| D-015 | The seven task tools listed in Section 4 are the fixed V1 tool set. | Source baseline, retained |
| D-016 | Agent-initiated deletion requires server-enforced explicit confirmation. | Confirmed |
| D-017 | GSAP, Framer Motion, and Lenis may be used selectively; accessibility and native mobile scrolling take priority. | Confirmed direction |
| D-018 | Development is environment-driven; secrets must never be inspected or exposed. | Hard requirement |

---

# 16. OPEN DECISIONS AND BLOCKERS

These are intentionally visible. Agents MUST NOT silently decide them.

| ID | Open decision | Why it matters | Must be resolved by |
|---|---|---|---|
| OQ-001 | Initial AI provider and exact model | Determines provider package, credentials, tool-calling support, model limits, and cost | Before Phase 3 |
| OQ-002 | Exact provider credential environment variable name | Needed for typed provider configuration | Before Phase 3 |
| OQ-003 | Due-date domain semantics: date-only vs timestamp | Prevents timezone shifts and incorrect “tomorrow” interpretation | Before Phase 1 schema |
| OQ-004 | Exact `MAX_HISTORY_MESSAGES`, `MAX_OUTPUT_TOKENS`, and message-size limits | Cost, safety, and context behavior | Before Phase 3; defaults may be proposed for approval |
| OQ-005 | Streaming persistence strategy for interrupted runs | Determines how partial messages/tool events are finalized after disconnect | Before Phase 3/5 |
| OQ-006 | Deployment target | Determines production runtime, environment setup, database hosting, and streaming constraints | Before Phase 7 deployment/release |
| OQ-007 | Data retention policy for conversations and tool traces | Privacy and storage behavior | Before Phase 5 persistence |
| OQ-008 | Exact numeric agent evaluation thresholds | Needed for objective release gate | Before Phase 7 |
| OQ-009 | Final design tokens, typography, and approved UI references | Needed before detailed visual implementation | Before Phase 2 detailed UI |
| OQ-010 | Whether to use SWR or native fetch/server data patterns | Affects client data/cache architecture | During Phase 2 |
| OQ-011 | Whether task delete in Classic UI uses immediate endpoint after UI confirmation or shared pending-action service | Keeps deletion semantics clear; agent deletion always requires server confirmation record | Before Phase 2/6 implementation |
| OQ-012 | Whether the single-user identity key is a seeded UUID row or another stable local identity mechanism | Affects schema and future migration path | Before Phase 1 schema |

### Decision protocol

When an open decision blocks a phase:

1. Stop before implementing the blocked component.
2. Explain the decision in beginner-friendly terms.
3. Recommend the simplest option with trade-offs.
4. Ask for one decision at a time.
5. Record the approved outcome in this file or an ADR.
6. Resume only after approval.

Do not block unrelated work that does not depend on the unresolved decision.

---

# 17. ACCEPTANCE CRITERIA FOR V1

V1 is acceptable only when all of the following are true:

1. A user can manage tasks completely through Classic Dashboard without AI.
2. The UI is responsive and usable on mobile, tablet, and desktop.
3. Task records persist correctly in PostgreSQL.
4. Task filters, search, sorting, validation, and errors behave as specified.
5. Agent mode can be enabled/disabled without affecting task data.
6. Agent mode uses the approved provider through the Vercel AI SDK adapter.
7. The agent exposes exactly the seven approved task tools.
8. Every tool calls the same application services used by Classic mode.
9. The agent can create, find, retrieve, update, and complete tasks accurately.
10. Agent-initiated deletion never occurs before explicit server-verified confirmation.
11. Conversations persist and follow-up context is isolated correctly.
12. The UI shows streaming text and understandable tool activity.
13. Task changes made by the agent appear in Classic mode.
14. Provider failure never disables Classic mode.
15. The agent does not fabricate successful operations.
16. Prompt injection in task data does not change the agent's permissions.
17. Tool execution is bounded, logged, and testable.
18. No secrets are hardcoded, exposed, or logged.
19. Automated tests pass, including safety and failure cases.
20. All MUST requirements have traceable implementation and test evidence.
21. Product Owner approves the known limitations and release candidate.

---

# 18. REQUIRED DOCUMENTATION MAINTENANCE

Antigravity agents MUST keep these documents accurate as implementation proceeds:

- `SRS_ras.md` — authoritative product and technical requirements; update only with explicit Product Owner approval for scope/decision changes.
- `AGENTS.md` — concise repository-specific agent operating rules.
- `README.md` — setup, commands, and project overview.
- `docs/architecture/SYSTEM_ARCHITECTURE.md` — actual architecture as implemented.
- `docs/architecture/DATA_MODEL.md` — schema and relationships.
- `docs/architecture/AGENT_EXECUTION.md` — agent lifecycle, tool contract, streaming, failure handling.
- `docs/api/API_CONTRACT.md` — actual endpoint and streaming contracts.
- `docs/testing/AGENT_EVALUATION.md` — evaluation dataset, metrics, and results.
- ADRs — material architecture decisions and approved changes.
- Phase reports — evidence for phase gates.

Do not let documentation describe planned behavior as implemented behavior.

---

# 19. FINAL DIRECTIVE TO ANTIGRAVITY

Treat this document as the authoritative V1 implementation specification.

**Do not start by coding the entire application.**

First inspect the repository and report:

1. Current repository state.
2. Existing features and their actual completion status.
3. Differences from this SRS.
4. Risks, blockers, and open decisions.
5. Recommended Phase 0 plan.

Then STOP and wait for explicit Product Owner authorization to begin Phase 0.

Once authorized, execute one phase at a time. Build small, complete vertical slices. Reuse existing working code. Keep the Classic Dashboard independent from AI. Keep the agent constrained to the seven approved tools. Make every operation verifiable. Test failure paths, not only happy paths. Never claim work is complete without test evidence.

**Reliability, clarity, safety, and maintainability take priority over speed and feature count.**
