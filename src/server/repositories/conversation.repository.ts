import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { conversations, type ConversationRow } from "@/server/db/schema/conversations";
import { messages, type MessageRow } from "@/server/db/schema/messages";
import type {
  ConversationDTO,
  ConversationWithMessagesDTO,
  MessageDTO,
  MessageRole,
  MessageStatus,
} from "@/server/domain/conversations/conversation";

export function toConversationDTO(row: ConversationRow): ConversationDTO {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMessageDTO(row: MessageRow): MessageDTO {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    parts: row.parts,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export interface AppendMessageInput {
  conversationId: string;
  role: MessageRole;
  parts: unknown[];
  status?: MessageStatus;
}

export interface ConversationRepository {
  create(userId: string, title: string): Promise<ConversationDTO>;
  list(userId: string, limit: number, offset: number): Promise<ConversationDTO[]>;
  getById(userId: string, id: string): Promise<ConversationDTO | null>;
  getWithRecentMessages(
    userId: string,
    id: string,
    messageLimit: number,
  ): Promise<ConversationWithMessagesDTO | null>;
  rename(userId: string, id: string, title: string): Promise<ConversationDTO | null>;
  delete(userId: string, id: string): Promise<boolean>;
  appendMessage(userId: string, input: AppendMessageInput): Promise<MessageDTO | null>;
}

export class DrizzleConversationRepository implements ConversationRepository {
  async create(userId: string, title: string): Promise<ConversationDTO> {
    const db = getDb();
    const now = new Date();
    const [created] = await db
      .insert(conversations)
      .values({ userId, title, createdAt: now, updatedAt: now })
      .returning();

    if (!created) {
      throw new Error("Failed to insert conversation.");
    }
    return toConversationDTO(created);
  }

  async list(userId: string, limit: number, offset: number): Promise<ConversationDTO[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt), asc(conversations.id))
      .limit(limit)
      .offset(offset);

    return rows.map(toConversationDTO);
  }

  async getById(userId: string, id: string): Promise<ConversationDTO | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .limit(1);

    return row ? toConversationDTO(row) : null;
  }

  async getWithRecentMessages(
    userId: string,
    id: string,
    messageLimit: number,
  ): Promise<ConversationWithMessagesDTO | null> {
    const conversation = await this.getById(userId, id);
    if (!conversation) {
      return null;
    }

    const db = getDb();
    // Fetch most recent N messages, then reverse into chronological order.
    const recentDesc = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(messageLimit);

    return {
      conversation,
      messages: recentDesc.reverse().map(toMessageDTO),
    };
  }

  async rename(userId: string, id: string, title: string): Promise<ConversationDTO | null> {
    const db = getDb();
    const [updated] = await db
      .update(conversations)
      .set({ title, updatedAt: new Date() })
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .returning();

    return updated ? toConversationDTO(updated) : null;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const db = getDb();
    const deleted = await db
      .delete(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
      .returning({ id: conversations.id });

    return deleted.length > 0;
  }

  async appendMessage(userId: string, input: AppendMessageInput): Promise<MessageDTO | null> {
    const db = getDb();
    return db.transaction(async (tx) => {
      const [owner] = await tx
        .select({ id: conversations.id })
        .from(conversations)
        .where(and(eq(conversations.id, input.conversationId), eq(conversations.userId, userId)))
        .limit(1);

      if (!owner) {
        return null;
      }

      const now = new Date();
      const [inserted] = await tx
        .insert(messages)
        .values({
          conversationId: input.conversationId,
          role: input.role,
          parts: input.parts,
          status: input.status ?? "completed",
          createdAt: now,
        })
        .returning();

      await tx
        .update(conversations)
        .set({ updatedAt: now })
        .where(eq(conversations.id, input.conversationId));

      return inserted ? toMessageDTO(inserted) : null;
    });
  }
}

export const conversationRepository: ConversationRepository = new DrizzleConversationRepository();
