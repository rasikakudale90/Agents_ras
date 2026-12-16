import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { conversations } from "@/server/db/schema/conversations";
import { toolCallLogs } from "@/server/db/schema/tool-call-logs";

export interface CreateToolCallLogInput {
  conversationId: string | null;
  messageId: string | null;
  toolName: string;
  arguments: Record<string, unknown>;
  resultSummary: Record<string, unknown>;
  status: string;
  durationMs: number;
}

export interface ToolCallLogDTO {
  id: string;
  conversationId: string | null;
  messageId: string | null;
  toolName: string;
  arguments: Record<string, unknown>;
  resultSummary: Record<string, unknown>;
  status: string;
  durationMs: number;
  createdAt: string;
}

export interface ToolCallLogRepository {
  insert(input: CreateToolCallLogInput): Promise<void>;
  listByConversation(
    userId: string,
    conversationId: string,
    limit: number,
  ): Promise<ToolCallLogDTO[]>;
}

export class DrizzleToolCallLogRepository implements ToolCallLogRepository {
  async insert(input: CreateToolCallLogInput): Promise<void> {
    const db = getDb();
    await db.insert(toolCallLogs).values({
      conversationId: input.conversationId,
      messageId: input.messageId,
      toolName: input.toolName,
      arguments: input.arguments,
      resultSummary: input.resultSummary,
      status: input.status,
      durationMs: Math.max(0, Math.round(input.durationMs)),
    });
  }

  async listByConversation(
    userId: string,
    conversationId: string,
    limit: number,
  ): Promise<ToolCallLogDTO[]> {
    const db = getDb();
    const rows = await db
      .select({
        id: toolCallLogs.id,
        conversationId: toolCallLogs.conversationId,
        messageId: toolCallLogs.messageId,
        toolName: toolCallLogs.toolName,
        arguments: toolCallLogs.arguments,
        resultSummary: toolCallLogs.resultSummary,
        status: toolCallLogs.status,
        durationMs: toolCallLogs.durationMs,
        createdAt: toolCallLogs.createdAt,
      })
      .from(toolCallLogs)
      .innerJoin(conversations, eq(toolCallLogs.conversationId, conversations.id))
      .where(and(eq(toolCallLogs.conversationId, conversationId), eq(conversations.userId, userId)))
      .orderBy(desc(toolCallLogs.createdAt))
      .limit(limit);

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}

export const toolCallLogRepository: ToolCallLogRepository = new DrizzleToolCallLogRepository();
