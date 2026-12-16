# API Contract — Agentic To-Do (V1)

All endpoints live under `/api`, resolve user identity strictly server-side (`getCurrentUser()`), validate inputs with Zod, and return JSON (unless streaming) with the standard error envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": {}
  }
}
```

## Implemented V1 Backend Endpoints

### Health
- `GET /api/health` → `200` `{ status: "ok", database: "connected", requestId }` | `503` `{ status: "degraded", database: "unavailable", requestId }`

### Tasks
- `GET /api/tasks` → `200` `TaskPage` (supports `status`, `priority`, `dueBefore`, `dueAfter`, `q`, `sortBy`, `sortOrder`, `limit`, `offset`)
- `POST /api/tasks` → `201` `TaskDTO`
- `GET /api/tasks/:taskId` → `200` `TaskDTO` | `404` `NOT_FOUND`
- `PATCH /api/tasks/:taskId` → `200` `TaskDTO` | `400` `VALIDATION_ERROR` | `404` `NOT_FOUND`
- `DELETE /api/tasks/:taskId` → `204` (Classic mode direct delete) | `404` `NOT_FOUND`
- `POST /api/tasks/:taskId/complete` → `200` `TaskDTO` (idempotent) | `404` `NOT_FOUND`

### Chat & Conversations
- `POST /api/chat` → `200` Vercel AI SDK UI Message Stream (`X-Request-Id`, `X-Conversation-Id`) | `400` `VALIDATION_ERROR` | `404` `NOT_FOUND` | `503` `PROVIDER_UNAVAILABLE`
- `GET /api/conversations` → `200` `{ items: ConversationDTO[] }`
- `POST /api/conversations` → `201` `ConversationDTO`
- `GET /api/conversations/:conversationId` → `200` `{ conversation, messages }` (bounded to `MAX_HISTORY_MESSAGES`) | `404` `NOT_FOUND`
- `PATCH /api/conversations/:conversationId` → `200` `ConversationDTO` | `404` `NOT_FOUND`
- `DELETE /api/conversations/:conversationId` → `204` | `404` `NOT_FOUND`
- `GET /api/conversations/:conversationId/traces` → `200` `{ items: ToolCallLogDTO[] }` (sanitized tool traces) | `400` `VALIDATION_ERROR`

### Confirmations (Agent Destructive Action Gate)
- `POST /api/confirmations/:confirmationId/confirm` → `200` `PendingActionDTO` (`EXECUTED`) | `404` `NOT_FOUND` | `409` `CONFLICT` | `410` `CONFIRMATION_EXPIRED`
- `POST /api/confirmations/:confirmationId/cancel` → `200` `PendingActionDTO` (`CANCELLED`) | `404` `NOT_FOUND` | `409` `CONFLICT`
