# Agent Execution Architecture — Agentic To-Do (V1)

## Dependency Flow
`POST /api/chat` → `runAgentChat` (`src/server/agent/orchestrator.ts`) → Validated Tools (`src/server/agent/tools/*`) → `TaskService` / `ConfirmationService` → Repositories → PostgreSQL

Agent tools and the orchestrator **never** import repositories or the database client directly.

## Approved V1 Tool Set
1. `createTask` → `TaskService.create`
2. `getAllTasks` → `TaskService.list`
3. `getTaskById` → `TaskService.getById`
4. `updateTask` → `TaskService.update`
5. `deleteTask` → `ConfirmationService` / pending confirmation (never deletes directly)
6. `completeTask` → `TaskService.complete`
7. `getPendingTasks` → `TaskService.getPending`

## Execution Limits & Safety
- `MAX_AGENT_STEPS`: `8` (`stopWhen: stepCountIs(env.MAX_AGENT_STEPS)`)
- `MAX_OUTPUT_TOKENS`: `1024`
- `MAX_USER_MESSAGE_LENGTH`: `2000`
- `MAX_HISTORY_MESSAGES`: `20`
- `userId` is injected strictly from server-side `getCurrentUser()` and is never present in any tool input schema.
- Every tool returns `{ ok: true, data }` or `{ ok: false, error: { code, message, retryable?, details? } }`.
