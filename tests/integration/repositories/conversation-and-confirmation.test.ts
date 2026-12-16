import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "@/server/db/schema";
import { DrizzleConversationRepository } from "@/server/repositories/conversation.repository";
import { DrizzlePendingActionRepository } from "@/server/repositories/pending-action.repository";
import { DrizzleTaskRepository } from "@/server/repositories/task.repository";

const TEST_DB_URL = process.env.TEST_DATABASE_URL;
const USER_A = "00000000-0000-4000-8000-000000000001";
const USER_B = "00000000-0000-4000-8000-000000000002";

describe.skipIf(!TEST_DB_URL)(
  "DrizzleConversationRepository & DrizzlePendingActionRepository (PostgreSQL integration)",
  () => {
    let pool: Pool;
    const taskRepo = new DrizzleTaskRepository();
    const convRepo = new DrizzleConversationRepository();
    const pendingRepo = new DrizzlePendingActionRepository();

    beforeAll(async () => {
      pool = new Pool({ connectionString: TEST_DB_URL });
      const db = drizzle(pool, { schema });
      await migrate(db, { migrationsFolder: "./drizzle/migrations" });
      process.env.DATABASE_URL = TEST_DB_URL;
      process.env.APP_TIMEZONE = process.env.APP_TIMEZONE ?? "UTC";
    });

    beforeEach(async () => {
      await pool.query("DELETE FROM tool_call_logs");
      await pool.query("DELETE FROM messages");
      await pool.query("DELETE FROM conversations");
      await pool.query("DELETE FROM pending_actions");
      await pool.query("DELETE FROM tasks");
    });

    afterAll(async () => {
      await pool.end();
    });

    it("cascades message deletion when conversation is deleted", async () => {
      const conv = await convRepo.create(USER_A, "Cascade test");
      await convRepo.appendMessage(USER_A, {
        conversationId: conv.id,
        role: "user",
        parts: [{ type: "text", text: "Hello" }],
        status: "completed",
      });

      const beforeMsgs = await pool.query(
        "SELECT count(*)::int AS cnt FROM messages WHERE conversation_id = $1",
        [conv.id],
      );
      expect(beforeMsgs.rows[0].cnt).toBe(1);

      expect(await convRepo.delete(USER_B, conv.id)).toBe(false);
      expect(await convRepo.delete(USER_A, conv.id)).toBe(true);

      const afterMsgs = await pool.query(
        "SELECT count(*)::int AS cnt FROM messages WHERE conversation_id = $1",
        [conv.id],
      );
      expect(afterMsgs.rows[0].cnt).toBe(0);
    });

    it("enforces atomic single-use confirmation under concurrent confirm calls", async () => {
      const task = await taskRepo.create(USER_A, {
        title: "Race condition target",
        description: null,
        dueDate: null,
        priority: "MEDIUM",
      });
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      const pending = await pendingRepo.createPendingDeletion(USER_A, task.id, expiresAt);
      const now = new Date();

      const [r1, r2] = await Promise.all([
        pendingRepo.confirmAndDeleteAtomically(USER_A, pending.id, now),
        pendingRepo.confirmAndDeleteAtomically(USER_A, pending.id, now),
      ]);

      const outcomes = [r1.outcome, r2.outcome].sort();
      expect(outcomes).toEqual(["ALREADY_CONSUMED", "EXECUTED"]);
      expect(await taskRepo.getById(USER_A, task.id)).toBeNull();
    });
  },
);
