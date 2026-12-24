import "server-only";
import { eq } from "drizzle-orm";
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

export const userRepository = {
  async findByEmail(email: string): Promise<UserRow | null> {
    const db = getDb();
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return rows[0] ?? null;
  },

  async findById(id: string): Promise<UserRow | null> {
    const db = getDb();
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  },

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRow> {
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
  },
};
