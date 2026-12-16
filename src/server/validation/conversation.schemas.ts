import { z } from "zod";

export const DEFAULT_CONVERSATION_LIMIT = 20;
export const MAX_CONVERSATION_LIMIT = 50;

export const conversationIdSchema = z.string().uuid("Invalid conversation id format.");

export const createConversationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty.")
      .max(200, "Title must be 200 characters or fewer.")
      .default("New conversation"),
  })
  .strict();

export const renameConversationSchema = z
  .object({
    title: z
      .string({ required_error: "Title is required." })
      .trim()
      .min(1, "Title cannot be empty.")
      .max(200, "Title must be 200 characters or fewer."),
  })
  .strict();

export const listConversationsQuerySchema = z
  .object({
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_CONVERSATION_LIMIT)
      .default(DEFAULT_CONVERSATION_LIMIT),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export type CreateConversationInput = z.input<typeof createConversationSchema>;
export type RenameConversationInput = z.input<typeof renameConversationSchema>;
export type ListConversationsQueryInput = z.input<typeof listConversationsQuerySchema>;
