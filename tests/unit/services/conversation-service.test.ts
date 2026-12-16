import { describe, expect, it, vi } from "vitest";
import type {
  ConversationDTO,
  ConversationWithMessagesDTO,
  MessageDTO,
} from "@/server/domain/conversations/conversation";
import { NotFoundError, ValidationError } from "@/server/domain/shared/errors";
import type { UserContext } from "@/server/domain/tasks/task";
import type { ConversationRepository } from "@/server/repositories/conversation.repository";
import { ConversationService } from "@/server/services/conversation.service";

const USER_A: UserContext = { userId: "00000000-0000-4000-8000-000000000001" };
const CONV_ID = "22222222-2222-4000-8000-222222222222";

function makeConversation(overrides: Partial<ConversationDTO> = {}): ConversationDTO {
  return {
    id: CONV_ID,
    title: "Daily tasks",
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    ...overrides,
  };
}

function createMockRepo(): ConversationRepository {
  return {
    create: vi.fn(),
    list: vi.fn(),
    getById: vi.fn(),
    getWithRecentMessages: vi.fn(),
    rename: vi.fn(),
    delete: vi.fn(),
    appendMessage: vi.fn(),
  };
}

describe("ConversationService", () => {
  it("creates, lists, renames, and deletes conversations within user scope", async () => {
    const repo = createMockRepo();
    const conv = makeConversation();
    vi.mocked(repo.create).mockResolvedValueOnce(conv);
    vi.mocked(repo.list).mockResolvedValueOnce([conv]);
    vi.mocked(repo.rename).mockResolvedValueOnce(makeConversation({ title: "Renamed" }));
    vi.mocked(repo.delete).mockResolvedValueOnce(true);

    const service = new ConversationService(repo);
    expect(await service.create({ title: "Daily tasks" }, USER_A)).toEqual(conv);
    expect(await service.list({}, USER_A)).toEqual([conv]);
    expect((await service.rename(CONV_ID, { title: "Renamed" }, USER_A)).title).toBe("Renamed");
    await expect(service.delete(CONV_ID, USER_A)).resolves.toBeUndefined();
  });

  it("throws ValidationError on bad UUID and NotFoundError when missing/unowned", async () => {
    const repo = createMockRepo();
    vi.mocked(repo.getWithRecentMessages).mockResolvedValueOnce(null);
    const service = new ConversationService(repo);

    await expect(service.getWithMessages("bad-id", USER_A)).rejects.toBeInstanceOf(ValidationError);
    await expect(service.getWithMessages(CONV_ID, USER_A)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("bounds message history limit and appends messages", async () => {
    const repo = createMockRepo();
    const bundle: ConversationWithMessagesDTO = {
      conversation: makeConversation(),
      messages: [],
    };
    const msg: MessageDTO = {
      id: "33333333-3333-4000-8000-333333333333",
      conversationId: CONV_ID,
      role: "user",
      parts: [{ type: "text", text: "Hi" }],
      status: "completed",
      createdAt: "2026-12-15T12:00:00.000Z",
    };
    vi.mocked(repo.getWithRecentMessages).mockResolvedValueOnce(bundle);
    vi.mocked(repo.appendMessage).mockResolvedValueOnce(msg);

    const service = new ConversationService(repo);
    await service.getWithMessages(CONV_ID, USER_A, 500);
    expect(repo.getWithRecentMessages).toHaveBeenCalledWith(USER_A.userId, CONV_ID, 100);

    const appended = await service.appendMessage(
      CONV_ID,
      "user",
      [{ type: "text", text: "Hi" }],
      USER_A,
    );
    expect(appended).toEqual(msg);
  });
});
