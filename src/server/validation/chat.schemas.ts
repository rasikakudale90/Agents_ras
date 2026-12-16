import { z } from "zod";

export function createChatRequestSchema(maxMessageLength: number) {
  return z
    .object({
      conversationId: z.string().uuid("Invalid conversationId format.").nullable().optional(),
      message: z
        .string({ required_error: "Message is required." })
        .trim()
        .min(1, "Message cannot be empty.")
        .max(maxMessageLength, `Message must be ${maxMessageLength} characters or fewer.`),
    })
    .strict();
}
