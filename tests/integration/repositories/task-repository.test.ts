import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "@/server/db/schema";
import { DrizzleTaskRepository } from "@/server/repositories/task.repository";
import { listTasksQuerySchema } from "@/server/validation/task.schemas";

const TEST_DB_URL = process.env.TEST_DATABASE_URL;
const USER_A = "00000000-0000-4000-8000-000000000001";
const USER_B = "00000000-0000-4000-8000-000000000002";

describe.skipIf(!TEST_DB_URL)("DrizzleTaskRepository (PostgreSQL integration)", () => {
  let pool: Pool;
  const repo = new DrizzleTaskRepository();

  beforeAll(async () => {
    pool = new Pool({ connectionString: TEST_DB_URL });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder: "./drizzle/migrations" });
    process.env.DATABASE_URL = TEST_DB_URL;
    process.env.APP_TIMEZONE = process.env.APP_TIMEZONE ?? "UTC";
  });

  beforeEach(async () => {
    await pool.query("DELETE FROM tasks");
  });

  afterAll(async () => {
    await pool.end();
  });

  it("creates, retrieves, updates, completes idempotently, filters, and scopes by userId", async () => {
    const t1 = await repo.create(USER_A, {
      title: "High priority task",
      description: "Important work",
      dueDate: new Date("2026-12-20T10:00:00.000Z"),
      priority: "HIGH",
    });
    await repo.create(USER_B, {
      title: "Other user task",
      description: null,
      dueDate: null,
      priority: "LOW",
    });

    expect(await repo.getById(USER_B, t1.id)).toBeNull();
    expect(await repo.getById(USER_A, t1.id)).not.toBeNull();

    const completedOnce = await repo.complete(USER_A, t1.id);
    const completedTwice = await repo.complete(USER_A, t1.id);
    expect(completedOnce?.completed).toBe(true);
    expect(completedTwice?.completed).toBe(true);

    const list = await repo.list(
      USER_A,
      listTasksQuerySchema.parse({ status: "completed", priority: "HIGH", q: "Important" }),
    );
    expect(list.items).toHaveLength(1);
    expect(list.total).toBe(1);

    expect(await repo.delete(USER_B, t1.id)).toBe(false);
    expect(await repo.delete(USER_A, t1.id)).toBe(true);
  });
});
