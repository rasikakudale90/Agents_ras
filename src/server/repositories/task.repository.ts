import "server-only";
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { tasks, type TaskRow } from "@/server/db/schema/tasks";
import type { TaskDTO, TaskPage } from "@/server/domain/tasks/task";
import type {
  ParsedCreateTaskInput,
  ParsedListTasksQuery,
  ParsedUpdateTaskInput,
} from "@/server/validation/task.schemas";

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

export function toTaskDTO(row: TaskRow): TaskDTO {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dueDate: row.dueDate ? row.dueDate.toISOString() : null,
    priority: row.priority,
    completed: row.completed,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export interface TaskRepository {
  create(userId: string, input: ParsedCreateTaskInput): Promise<TaskDTO>;
  list(userId: string, query: ParsedListTasksQuery): Promise<TaskPage>;
  getById(userId: string, id: string): Promise<TaskDTO | null>;
  update(userId: string, id: string, input: ParsedUpdateTaskInput): Promise<TaskDTO | null>;
  complete(userId: string, id: string): Promise<TaskDTO | null>;
  delete(userId: string, id: string): Promise<boolean>;
  getPending(userId: string, limit: number): Promise<TaskDTO[]>;
}

export class DrizzleTaskRepository implements TaskRepository {
  async create(userId: string, input: ParsedCreateTaskInput): Promise<TaskDTO> {
    const db = getDb();
    const now = new Date();
    const [created] = await db
      .insert(tasks)
      .values({
        userId,
        title: input.title,
        description: input.description,
        dueDate: input.dueDate,
        priority: input.priority,
        completed: false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to insert task record.");
    }
    return toTaskDTO(created);
  }

  async list(userId: string, query: ParsedListTasksQuery): Promise<TaskPage> {
    const db = getDb();
    const conditions: SQL[] = [eq(tasks.userId, userId)];

    if (query.status === "pending") {
      conditions.push(eq(tasks.completed, false));
    } else if (query.status === "completed") {
      conditions.push(eq(tasks.completed, true));
    }

    if (query.priority) {
      conditions.push(eq(tasks.priority, query.priority));
    }

    if (query.dueBefore) {
      conditions.push(lte(tasks.dueDate, query.dueBefore));
    }

    if (query.dueAfter) {
      conditions.push(gte(tasks.dueDate, query.dueAfter));
    }

    if (query.q) {
      const pattern = `%${escapeLikePattern(query.q)}%`;
      const searchCond = or(ilike(tasks.title, pattern), ilike(tasks.description, pattern));
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    const whereClause = and(...conditions);

    const priorityRank = sql<number>`CASE ${tasks.priority} WHEN 'HIGH' THEN 3 WHEN 'MEDIUM' THEN 2 ELSE 1 END`;
    const direction = query.sortOrder === "asc" ? asc : desc;

    const primaryOrder =
      query.sortBy === "dueDate"
        ? direction(tasks.dueDate)
        : query.sortBy === "priority"
          ? direction(priorityRank)
          : direction(tasks.createdAt);

    const [rows, countResult] = await Promise.all([
      db
        .select()
        .from(tasks)
        .where(whereClause)
        .orderBy(primaryOrder, asc(tasks.id))
        .limit(query.limit)
        .offset(query.offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(tasks)
        .where(whereClause),
    ]);

    const total = countResult[0]?.count ?? 0;
    const items = rows.map(toTaskDTO);

    return {
      items,
      total,
      limit: query.limit,
      offset: query.offset,
      hasMore: query.offset + items.length < total,
    };
  }

  async getById(userId: string, id: string): Promise<TaskDTO | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .limit(1);

    return row ? toTaskDTO(row) : null;
  }

  async update(
    userId: string,
    id: string,
    input: ParsedUpdateTaskInput,
  ): Promise<TaskDTO | null> {
    const db = getDb();
    const patch: Partial<typeof tasks.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.dueDate !== undefined) patch.dueDate = input.dueDate;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.completed !== undefined) patch.completed = input.completed;

    const [updated] = await db
      .update(tasks)
      .set(patch)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();

    return updated ? toTaskDTO(updated) : null;
  }

  async complete(userId: string, id: string): Promise<TaskDTO | null> {
    const db = getDb();
    const existing = await this.getById(userId, id);
    if (!existing) {
      return null;
    }
    if (existing.completed) {
      return existing;
    }

    const [updated] = await db
      .update(tasks)
      .set({ completed: true, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();

    return updated ? toTaskDTO(updated) : null;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning({ id: tasks.id });

    return deleted.length > 0;
  }

  async getPending(userId: string, limit: number): Promise<TaskDTO[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.completed, false)))
      .orderBy(desc(tasks.createdAt), asc(tasks.id))
      .limit(limit);

    return rows.map(toTaskDTO);
  }
}

export const taskRepository: TaskRepository = new DrizzleTaskRepository();
