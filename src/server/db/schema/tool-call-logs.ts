import { index, integer, jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { conversations } from "./conversations";

export const toolCallLogs = pgTable(
  "tool_call_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id").references(() => conversations.id, {
      onDelete: "cascade",
    }),
    messageId: uuid("message_id"),
    toolName: varchar("tool_name", { length: 100 }).notNull(),
    arguments: jsonb("arguments").$type<Record<string, unknown>>().notNull(),
    resultSummary: jsonb("result_summary").$type<Record<string, unknown>>().notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    durationMs: integer("duration_ms").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("tool_call_logs_conversation_idx").on(table.conversationId, table.createdAt)],
);

export type ToolCallLogRow = typeof toolCallLogs.$inferSelect;
export type NewToolCallLogRow = typeof toolCallLogs.$inferInsert;
