# Data Model — Agentic To-Do (V1)

All V1 backend tables are implemented in `src/server/db/schema/` with versioned Drizzle SQL migrations in `drizzle/migrations/`.

## Tables

### `tasks`
- `id` (`uuid`, PK), `user_id` (`uuid`, not null), `title` (`varchar(200)`, not null), `description` (`text`, nullable), `due_date` (`timestamptz`, nullable — UTC, displayed in `APP_TIMEZONE`), `priority` (`task_priority`: `'LOW' | 'MEDIUM' | 'HIGH'`, default `'MEDIUM'`), `completed` (`boolean`, default `false`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`).
- Indexes: `tasks_user_completed_idx (user_id, completed)`, `tasks_user_due_date_idx (user_id, due_date)`.

### `conversations`
- `id` (`uuid`, PK), `user_id` (`uuid`, not null), `title` (`varchar(200)`, not null), `created_at` (`timestamptz`), `updated_at` (`timestamptz`).
- Index: `conversations_user_updated_idx (user_id, updated_at)`.

### `messages`
- `id` (`uuid`, PK), `conversation_id` (`uuid`, FK → `conversations.id` `ON DELETE CASCADE`), `role` (`message_role`: `'user' | 'assistant' | 'tool'`), `parts` (`jsonb`), `status` (`message_status`: `'completed' | 'interrupted'`, default `'completed'`), `created_at` (`timestamptz`).
- Index: `messages_conversation_created_idx (conversation_id, created_at)`.

### `pending_actions`
- `id` (`uuid`, PK), `user_id` (`uuid`, not null), `action_type` (`varchar(64)`, `'DELETE_TASK'`), `resource_id` (`uuid`, target task ID), `status` (`pending_action_status`), `expires_at` (`timestamptz`), `consumed_at` (`timestamptz`, nullable), `created_at` (`timestamptz`).
- Indexes: `pending_actions_user_status_idx (user_id, status)`, `pending_actions_resource_idx (resource_id)`.

### `tool_call_logs`
- `id` (`uuid`, PK), `conversation_id` (`uuid`, FK → `conversations.id` `ON DELETE CASCADE`, nullable), `message_id` (`uuid`, nullable), `tool_name` (`varchar(100)`), `arguments` (`jsonb`, sanitized), `result_summary` (`jsonb`, sanitized & bounded), `status` (`varchar(32)`), `duration_ms` (`integer`), `created_at` (`timestamptz`).
- Index: `tool_call_logs_conversation_idx (conversation_id, created_at)`.
