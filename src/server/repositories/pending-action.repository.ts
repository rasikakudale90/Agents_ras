import "server-only";
import { randomUUID } from "crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { pendingActions, type PendingActionRow } from "@/server/db/schema/pending-actions";
import { tasks } from "@/server/db/schema/tasks";
import type {
  AtomicConfirmOutcome,
  CancelOutcome,
  PendingActionDTO,
  PendingActionType,
} from "@/server/domain/confirmations/confirmation";
import type { TaskPriority } from "@/server/domain/tasks/task";

export function toPendingActionDTO(row: PendingActionRow): PendingActionDTO {
  return {
    id: row.id,
    actionType: row.actionType,
    resourceId: row.resourceId,
    payload: row.payload ?? null,
    status: row.status,
    expiresAt: row.expiresAt.toISOString(),
    consumedAt: row.consumedAt ? row.consumedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function isUndefinedColumnError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; cause?: { code?: unknown } };
  return err.code === "42703" || err.cause?.code === "42703";
}

async function ensurePayloadColumn(): Promise<void> {
  const db = getDb();
  await db.execute(
    sql`ALTER TABLE "pending_actions" ADD COLUMN IF NOT EXISTS "payload" jsonb`,
  );
}

async function withPayloadColumn<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isUndefinedColumnError(error)) {
      throw error;
    }
    await ensurePayloadColumn();
    return operation();
  }
}

export interface PendingActionRepository {
  createPendingDeletion(userId: string, taskId: string, expiresAt: Date): Promise<PendingActionDTO>;
  createPendingAction(
    userId: string,
    actionType: PendingActionType,
    taskId: string,
    expiresAt: Date,
    payload?: Record<string, unknown> | null,
  ): Promise<PendingActionDTO>;
  getById(userId: string, id: string): Promise<PendingActionDTO | null>;
  confirmAndDeleteAtomically(userId: string, id: string, now: Date): Promise<AtomicConfirmOutcome>;
  confirmAndExecuteAtomically(userId: string, id: string, now: Date): Promise<AtomicConfirmOutcome>;
  cancel(userId: string, id: string, now: Date): Promise<CancelOutcome>;
}

interface StoredUpdatePatch {
  title?: string;
  description?: string | null;
  dueDate?: string | null;
  priority?: TaskPriority;
  completed?: boolean;
}

export class DrizzlePendingActionRepository implements PendingActionRepository {
  async createPendingDeletion(
    userId: string,
    taskId: string,
    expiresAt: Date,
  ): Promise<PendingActionDTO> {
    return this.createPendingAction(userId, "DELETE_TASK", taskId, expiresAt, null);
  }

  async createPendingAction(
    userId: string,
    actionType: PendingActionType,
    taskId: string,
    expiresAt: Date,
    payload: Record<string, unknown> | null = null,
  ): Promise<PendingActionDTO> {
    return withPayloadColumn(async () => {
      const db = getDb();
      const id = randomUUID();
      const [created] = await db
        .insert(pendingActions)
        .values({
          id,
          userId,
          actionType,
          resourceId: taskId,
          payload,
          status: "AWAITING_CONFIRMATION",
          expiresAt,
          createdAt: new Date(),
        })
        .returning();

      if (!created) {
        throw new Error("Failed to create pending confirmation.");
      }
      return toPendingActionDTO(created);
    });
  }

  async getById(userId: string, id: string): Promise<PendingActionDTO | null> {
    return withPayloadColumn(async () => {
      const db = getDb();
      const [row] = await db
        .select()
        .from(pendingActions)
        .where(and(eq(pendingActions.id, id), eq(pendingActions.userId, userId)))
        .limit(1);

      return row ? toPendingActionDTO(row) : null;
    });
  }

  async confirmAndDeleteAtomically(
    userId: string,
    id: string,
    now: Date,
  ): Promise<AtomicConfirmOutcome> {
    return this.confirmAndExecuteAtomically(userId, id, now);
  }

  async confirmAndExecuteAtomically(
    userId: string,
    id: string,
    now: Date,
  ): Promise<AtomicConfirmOutcome> {
    return withPayloadColumn(async () => {
      const db = getDb();
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(pendingActions)
          .where(and(eq(pendingActions.id, id), eq(pendingActions.userId, userId)))
          .limit(1);

        if (!existing) {
          return { outcome: "NOT_FOUND" };
        }

        if (existing.status !== "AWAITING_CONFIRMATION" || existing.consumedAt !== null) {
          return { outcome: "ALREADY_CONSUMED" };
        }

        if (existing.expiresAt.getTime() <= now.getTime()) {
          await tx
            .update(pendingActions)
            .set({ status: "EXPIRED" })
            .where(
              and(
                eq(pendingActions.id, id),
                eq(pendingActions.userId, userId),
                eq(pendingActions.status, "AWAITING_CONFIRMATION"),
              ),
            );
          return { outcome: "EXPIRED" };
        }

        const [consumed] = await tx
          .update(pendingActions)
          .set({ status: "EXECUTED", consumedAt: now })
          .where(
            and(
              eq(pendingActions.id, id),
              eq(pendingActions.userId, userId),
              eq(pendingActions.status, "AWAITING_CONFIRMATION"),
              isNull(pendingActions.consumedAt),
            ),
          )
          .returning();

        if (!consumed) {
          return { outcome: "ALREADY_CONSUMED" };
        }

        if (existing.actionType === "DELETE_TASK") {
          const deletedTask = await tx
            .delete(tasks)
            .where(and(eq(tasks.id, existing.resourceId), eq(tasks.userId, userId)))
            .returning({ id: tasks.id });

          if (deletedTask.length === 0) {
            await tx
              .update(pendingActions)
              .set({ status: "FAILED" })
              .where(eq(pendingActions.id, id));
            return { outcome: "TASK_NOT_FOUND" };
          }
        } else if (existing.actionType === "COMPLETE_TASK") {
          const completedTask = await tx
            .update(tasks)
            .set({
              completed: true,
              updatedAt: now,
            })
            .where(and(eq(tasks.id, existing.resourceId), eq(tasks.userId, userId)))
            .returning({ id: tasks.id });

          if (completedTask.length === 0) {
            await tx
              .update(pendingActions)
              .set({ status: "FAILED" })
              .where(eq(pendingActions.id, id));
            return { outcome: "TASK_NOT_FOUND" };
          }
        } else if (existing.actionType === "UPDATE_TASK") {
          const rawPatch =
            existing.payload && typeof existing.payload.patch === "object" && existing.payload.patch !== null
              ? (existing.payload.patch as StoredUpdatePatch)
              : {};

          const updateValues: Partial<typeof tasks.$inferInsert> = {
            updatedAt: now,
          };
          if (rawPatch.title !== undefined) updateValues.title = rawPatch.title;
          if (rawPatch.description !== undefined) updateValues.description = rawPatch.description;
          if (rawPatch.dueDate !== undefined) {
            updateValues.dueDate = rawPatch.dueDate ? new Date(rawPatch.dueDate) : null;
          }
          if (rawPatch.priority !== undefined) updateValues.priority = rawPatch.priority;
          if (rawPatch.completed !== undefined) {
            updateValues.completed = rawPatch.completed;
          }

          const updatedTask = await tx
            .update(tasks)
            .set(updateValues)
            .where(and(eq(tasks.id, existing.resourceId), eq(tasks.userId, userId)))
            .returning({ id: tasks.id });

          if (updatedTask.length === 0) {
            await tx
              .update(pendingActions)
              .set({ status: "FAILED" })
              .where(eq(pendingActions.id, id));
            return { outcome: "TASK_NOT_FOUND" };
          }
        }

        return { outcome: "EXECUTED", action: toPendingActionDTO(consumed) };
      });
    });
  }

  async cancel(userId: string, id: string, now: Date): Promise<CancelOutcome> {
    return withPayloadColumn(async () => {
      const db = getDb();
      const existing = await this.getById(userId, id);
      if (!existing) {
        return { outcome: "NOT_FOUND" };
      }
      if (existing.status !== "AWAITING_CONFIRMATION" || existing.consumedAt !== null) {
        return { outcome: "ALREADY_CONSUMED" };
      }

      const [updated] = await db
        .update(pendingActions)
        .set({ status: "CANCELLED", consumedAt: now })
        .where(
          and(
            eq(pendingActions.id, id),
            eq(pendingActions.userId, userId),
            eq(pendingActions.status, "AWAITING_CONFIRMATION"),
            isNull(pendingActions.consumedAt),
          ),
        )
        .returning();

      if (!updated) {
        return { outcome: "ALREADY_CONSUMED" };
      }
      return { outcome: "CANCELLED", action: toPendingActionDTO(updated) };
    });
  }
}

export const pendingActionRepository: PendingActionRepository =
  new DrizzlePendingActionRepository();
