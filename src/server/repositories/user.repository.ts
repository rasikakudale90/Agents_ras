import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { users, type UserRow } from "@/server/db/schema";

export interface PublicUserDTO {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export function toPublicUserDTO(row: UserRow): PublicUserDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
  };
}

function isUndefinedTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; cause?: { code?: unknown } };
  return err.code === "42P01" || err.cause?.code === "42P01";
}

async function ensureUsersTable(): Promise<void> {
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "users" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "name" varchar(100) NOT NULL,
      "email" varchar(255) NOT NULL,
      "password_hash" text NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "users_email_unique" UNIQUE("email")
    )
  `);
}

async function withUsersTable<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (isUndefinedTableError(error)) {
      await ensureUsersTable();
      return await operation();
    }
    throw error;
  }
}

export const userRepository = {
  async findByEmail(email: string): Promise<UserRow | null> {
    return withUsersTable(async () => {
      const db = getDb();
      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      return rows[0] ?? null;
    });
  },

  async findById(id: string): Promise<UserRow | null> {
    return withUsersTable(async () => {
      const db = getDb();
      const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
      return rows[0] ?? null;
    });
  },

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRow> {
    return withUsersTable(async () => {
      const db = getDb();
      const [created] = await db
        .insert(users)
        .values({
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
        })
        .returning();
      if (!created) {
        throw new Error("Failed to insert user record.");
      }
      return created;
    });
  },
};
