import "server-only";
import { randomUUID } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { pendingActions, type PendingActionRow } from "@/server/db/schema/pending-actions";
import { tasks } from "@/server/db/schema/tasks";
import type {
  AtomicConfirmOutcome,
  CancelOutcome,
  PendingActionDTO,
} from "@/server/domain/confirmations/confirmation";

export function toPendingActionDTO(row: PendingActionRow): PendingActionDTO {
  return {
    id: row.id,
    actionType: row.actionType,
    resourceId: row.resourceId,
    status: row.status,
    expiresAt: row.expiresAt.toISOString(),
    consumedAt: row.consumedAt ? row.consumedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export interface PendingActionRepository {
  createPendingDeletion(userId: string, taskId: string, expiresAt: Date): Promise<PendingActionDTO>;
  getById(userId: string, id: string): Promise<PendingActionDTO | null>;
  confirmAndDeleteAtomically(userId: string, id: string, now: Date): Promise<AtomicConfirmOutcome>;
  cancel(userId: string, id: string, now: Date): Promise<CancelOutcome>;
}

export class DrizzlePendingActionRepository implements PendingActionRepository {
  async createPendingDeletion(
    userId: string,
    taskId: string,
    expiresAt: Date,
  ): Promise<PendingActionDTO> {
    const db = getDb();
    const id = randomUUID();
    const [created] = await db
      .insert(pendingActions)
      .values({
        id,
        userId,
        actionType: "DELETE_TASK",
        resourceId: taskId,
        status: "AWAITING_CONFIRMATION",
        expiresAt,
        createdAt: new Date(),
      })
      .returning();

    if (!created) {
      throw new Error("Failed to create pending confirmation.");
    }
    return toPendingActionDTO(created);
  }

  async getById(userId: string, id: string): Promise<PendingActionDTO | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(pendingActions)
      .where(and(eq(pendingActions.id, id), eq(pendingActions.userId, userId)))
      .limit(1);

    return row ? toPendingActionDTO(row) : null;
  }

  async confirmAndDeleteAtomically(
    userId: string,
    id: string,
    now: Date,
  ): Promise<AtomicConfirmOutcome> {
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

      return { outcome: "EXECUTED", action: toPendingActionDTO(consumed) };
    });
  }

  async cancel(userId: string, id: string, now: Date): Promise<CancelOutcome> {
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
  }
}

export const pendingActionRepository: PendingActionRepository =
  new DrizzlePendingActionRepository();
