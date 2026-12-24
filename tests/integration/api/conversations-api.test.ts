import { describe, expect, it, vi } from "vitest";
import { GET as listConversations, POST as createConversation } from "@/app/api/conversations/route";
import {
  DELETE as deleteConversation,
  GET as getConversation,
  PATCH as renameConversation,
} from "@/app/api/conversations/[conversationId]/route";
import { GET as getConversationTraces } from "@/app/api/conversations/[conversationId]/traces/route";
import type {
  ConversationDTO,
  ConversationWithMessagesDTO,
} from "@/server/domain/conversations/conversation";
import { conversationRepository } from "@/server/repositories/conversation.repository";
import { toolCallLogRepository } from "@/server/repositories/tool-call-log.repository";

vi.mock("@/server/identity/current-user", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/identity/current-user")>();
  return {
    ...actual,
    getCurrentUser: vi.fn(async () => ({ userId: actual.LOCAL_DEFAULT_USER_ID })),
  };
});

const CONV_ID = "22222222-2222-4000-8000-222222222222";

function makeConversation(overrides: Partial<ConversationDTO> = {}): ConversationDTO {
  return {
    id: CONV_ID,
    title: "Work tasks",
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    ...overrides,
  };
}

describe("Conversations REST API", () => {
  it("supports create, list, get, rename, and delete", async () => {
    const conv = makeConversation();
    const bundle: ConversationWithMessagesDTO = { conversation: conv, messages: [] };
    vi.spyOn(conversationRepository, "create").mockResolvedValueOnce(conv);
    vi.spyOn(conversationRepository, "list").mockResolvedValueOnce([conv]);
    vi.spyOn(conversationRepository, "getWithRecentMessages").mockResolvedValueOnce(bundle);
    vi.spyOn(conversationRepository, "rename").mockResolvedValueOnce(
      makeConversation({ title: "Personal" }),
    );
    vi.spyOn(conversationRepository, "delete").mockResolvedValueOnce(true);

    const createRes = await createConversation(
      new Request("http://localhost/api/conversations", {
        method: "POST",
        body: JSON.stringify({ title: "Work tasks" }),
      }),
    );
    expect(createRes.status).toBe(201);

    const listRes = await listConversations(new Request("http://localhost/api/conversations"));
    expect(listRes.status).toBe(200);

    process.env.DATABASE_URL = "postgresql://postgres:synthetic@localhost:5432/test";
    process.env.APP_TIMEZONE = "UTC";
    const getRes = await getConversation(
      new Request(`http://localhost/api/conversations/${CONV_ID}`),
      { params: Promise.resolve({ conversationId: CONV_ID }) },
    );
    expect(getRes.status).toBe(200);

    const patchRes = await renameConversation(
      new Request(`http://localhost/api/conversations/${CONV_ID}`, {
        method: "PATCH",
        body: JSON.stringify({ title: "Personal" }),
      }),
      { params: Promise.resolve({ conversationId: CONV_ID }) },
    );
    expect(patchRes.status).toBe(200);

    const delRes = await deleteConversation(
      new Request(`http://localhost/api/conversations/${CONV_ID}`, { method: "DELETE" }),
      { params: Promise.resolve({ conversationId: CONV_ID }) },
    );
    expect(delRes.status).toBe(204);

    vi.spyOn(toolCallLogRepository, "listByConversation").mockResolvedValueOnce([
      {
        id: "55555555-5555-4000-8000-555555555555",
        conversationId: CONV_ID,
        messageId: null,
        toolName: "getAllTasks",
        arguments: { status: "pending" },
        resultSummary: { ok: true },
        status: "succeeded",
        durationMs: 12,
        createdAt: "2026-12-15T12:00:00.000Z",
      },
    ]);

    const tracesRes = await getConversationTraces(
      new Request(`http://localhost/api/conversations/${CONV_ID}/traces`),
      { params: Promise.resolve({ conversationId: CONV_ID }) },
    );
    expect(tracesRes.status).toBe(200);
    const tracesBody = (await tracesRes.json()) as { items: Array<{ toolName: string }> };
    expect(tracesBody.items).toHaveLength(1);
    expect(tracesBody.items[0]?.toolName).toBe("getAllTasks");
  });
});
