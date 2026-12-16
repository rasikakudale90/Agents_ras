import { NotFoundError, ValidationError } from "@/server/domain/shared/errors";
import type {
  ConversationDTO,
  ConversationWithMessagesDTO,
  MessageDTO,
  MessageRole,
  MessageStatus,
} from "@/server/domain/conversations/conversation";
import type { UserContext } from "@/server/domain/tasks/task";
import {
  conversationRepository,
  type ConversationRepository,
} from "@/server/repositories/conversation.repository";
import {
  conversationIdSchema,
  createConversationSchema,
  listConversationsQuerySchema,
  renameConversationSchema,
  type CreateConversationInput,
  type ListConversationsQueryInput,
  type RenameConversationInput,
} from "@/server/validation/conversation.schemas";
import type { ZodError } from "zod";

function formatZodDetails(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!details[key]) details[key] = [];
    details[key].push(issue.message);
  }
  return details;
}

function parseOrThrow<T>(
  result: { success: true; data: T } | { success: false; error: ZodError },
): T {
  if (!result.success) {
    throw new ValidationError("The request contains invalid fields.", formatZodDetails(result.error));
  }
  return result.data;
}

export class ConversationService {
  constructor(private readonly repository: ConversationRepository) {}

  async create(input: CreateConversationInput, context: UserContext): Promise<ConversationDTO> {
    const parsed = parseOrThrow(createConversationSchema.safeParse(input));
    return this.repository.create(context.userId, parsed.title);
  }

  async list(input: ListConversationsQueryInput, context: UserContext): Promise<ConversationDTO[]> {
    const parsed = parseOrThrow(listConversationsQuerySchema.safeParse(input));
    return this.repository.list(context.userId, parsed.limit, parsed.offset);
  }

  async getWithMessages(
    id: string,
    context: UserContext,
    messageLimit = 20,
  ): Promise<ConversationWithMessagesDTO> {
    const parsedId = parseOrThrow(conversationIdSchema.safeParse(id));
    const boundedLimit = Math.max(1, Math.min(100, messageLimit));
    const result = await this.repository.getWithRecentMessages(
      context.userId,
      parsedId,
      boundedLimit,
    );
    if (!result) {
      throw new NotFoundError("Conversation not found.");
    }
    return result;
  }

  async rename(
    id: string,
    input: RenameConversationInput,
    context: UserContext,
  ): Promise<ConversationDTO> {
    const parsedId = parseOrThrow(conversationIdSchema.safeParse(id));
    const parsedInput = parseOrThrow(renameConversationSchema.safeParse(input));
    const updated = await this.repository.rename(context.userId, parsedId, parsedInput.title);
    if (!updated) {
      throw new NotFoundError("Conversation not found.");
    }
    return updated;
  }

  async delete(id: string, context: UserContext): Promise<void> {
    const parsedId = parseOrThrow(conversationIdSchema.safeParse(id));
    const deleted = await this.repository.delete(context.userId, parsedId);
    if (!deleted) {
      throw new NotFoundError("Conversation not found.");
    }
  }

  async appendMessage(
    conversationId: string,
    role: MessageRole,
    parts: unknown[],
    context: UserContext,
    status: MessageStatus = "completed",
  ): Promise<MessageDTO> {
    const parsedId = parseOrThrow(conversationIdSchema.safeParse(conversationId));
    const message = await this.repository.appendMessage(context.userId, {
      conversationId: parsedId,
      role,
      parts,
      status,
    });
    if (!message) {
      throw new NotFoundError("Conversation not found.");
    }
    return message;
  }
}

export const conversationService = new ConversationService(conversationRepository);
