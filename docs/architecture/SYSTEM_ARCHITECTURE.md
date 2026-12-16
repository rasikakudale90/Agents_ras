# System Architecture — Agentic To-Do (V1)

## Modular Monolith Structure
The application is a single Next.js App Router TypeScript (strict) modular monolith backed by PostgreSQL and Drizzle ORM.

## Dependency Direction
- **Classic Mode:** `UI / Route Handler → TaskService → TaskRepository → PostgreSQL`
- **Agent Mode:** `Chat Route → AgentOrchestrator → Validated Tool → TaskService / ConfirmationService → Repository → PostgreSQL`

### Key Invariants
1. Route Handlers (`src/app/api/**`) handle HTTP/stream transport, server-side user resolution (`getCurrentUser()`), and error mapping (`toErrorResponse`).
2. Services (`src/server/services/**`) own business rules, Zod validation, and database transactions.
3. Repositories (`src/server/repositories/**`) own Drizzle/SQL queries and DTO mapping.
4. Agent tools (`src/server/agent/tools/**`) never import repositories or `getDb()` directly.
5. `deleteTask` creates a single-use, 10-minute expiring `pending_actions` record; actual deletion happens only via atomic `POST /api/confirmations/:id/confirm`.
