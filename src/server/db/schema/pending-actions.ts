import { index, jsonb, pgEnum, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const pendingActionStatusEnum = pgEnum("pending_action_status", [
  "REQUESTED",
  "AWAITING_CONFIRMATION",
  "CONFIRMED",
  "EXECUTED",
  "CANCELLED",
  "EXPIRED",
  "FAILED",
]);

export const pendingActions = pgTable(
  "pending_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    actionType: varchar("action_type", { length: 64 }).notNull(),
    resourceId: uuid("resource_id").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown> | null>(),
    status: pendingActionStatusEnum("status").notNull().default("AWAITING_CONFIRMATION"),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("pending_actions_user_status_idx").on(table.userId, table.status),
    index("pending_actions_resource_idx").on(table.resourceId),
  ],
);

export type PendingActionRow = typeof pendingActions.$inferSelect;
export type NewPendingActionRow = typeof pendingActions.$inferInsert;
