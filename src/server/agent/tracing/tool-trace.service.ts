import { ValidationError } from "@/server/domain/shared/errors";
import type { UserContext } from "@/server/domain/tasks/task";
import { logger } from "@/server/observability/logger";
import {
  toolCallLogRepository,
  type ToolCallLogDTO,
  type ToolCallLogRepository,
} from "@/server/repositories/tool-call-log.repository";
import { conversationIdSchema } from "@/server/validation/conversation.schemas";

const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "secret",
  "apikey",
  "api_key",
  "gemini_api_key",
  "authorization",
  "database_url",
]);

export function sanitizeTraceObject(value: unknown, depth = 0): Record<string, unknown> {
  if (depth > 3 || !value || typeof value !== "object" || Array.isArray(value)) {
    return { value: typeof value === "string" ? value.slice(0, 200) : String(value ?? null) };
  }

  const clean: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = "[REDACTED]";
    } else if (typeof raw === "string") {
      clean[key] = raw.length > 300 ? `${raw.slice(0, 300)}...` : raw;
    } else if (Array.isArray(raw)) {
      clean[key] = { count: raw.length };
    } else if (raw && typeof raw === "object") {
      clean[key] = sanitizeTraceObject(raw, depth + 1);
    } else {
      clean[key] = raw;
    }
  }
  return clean;
}

export interface RecordToolTraceInput {
  conversationId: string | null;
  messageId: string | null;
  toolName: string;
  arguments: unknown;
  result: unknown;
  durationMs: number;
}

export class ToolTraceService {
  constructor(private readonly repository: ToolCallLogRepository) {}

  async record(input: RecordToolTraceInput): Promise<void> {
    const resultObj =
      input.result && typeof input.result === "object"
        ? (input.result as Record<string, unknown>)
        : null;
    const ok = resultObj?.ok === true;
    const dataObj =
      resultObj?.data && typeof resultObj.data === "object"
        ? (resultObj.data as Record<string, unknown>)
        : null;
    const status =
      ok && dataObj?.status === "AWAITING_CONFIRMATION"
        ? "awaiting_confirmation"
        : ok
          ? "succeeded"
          : "failed";

    try {
      await this.repository.insert({
        conversationId: input.conversationId,
        messageId: input.messageId,
        toolName: input.toolName,
        arguments: sanitizeTraceObject(input.arguments),
        resultSummary: sanitizeTraceObject(input.result),
        status,
        durationMs: input.durationMs,
      });
    } catch (error) {
      logger.warn("Failed to persist tool call trace", {
        toolName: input.toolName,
        errorName: error instanceof Error ? error.name : "UnknownTraceError",
      });
    }
  }

  async listForConversation(
    conversationId: string,
    context: UserContext,
    limit = 50,
  ): Promise<ToolCallLogDTO[]> {
    const parsed = conversationIdSchema.safeParse(conversationId);
    if (!parsed.success) {
      throw new ValidationError("Invalid conversation id format.");
    }
    const boundedLimit = Math.max(1, Math.min(100, limit));
    return this.repository.listByConversation(context.userId, parsed.data, boundedLimit);
  }
}

export const toolTraceService = new ToolTraceService(toolCallLogRepository);
