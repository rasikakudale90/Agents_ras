import "server-only";
import { streamText, type LanguageModel } from "ai";
import { buildDateContext } from "@/server/agent/context/date-context";
import { createConfiguredModel, normalizeProviderError } from "@/server/agent/model/provider.factory";
import { buildSystemPrompt } from "@/server/agent/prompts/system-prompt";
import { getEnv, type AppEnv } from "@/server/config/env";
import { ValidationError } from "@/server/domain/shared/errors";
import { createRequestId, logger } from "@/server/observability/logger";
import { createChatRequestSchema } from "@/server/validation/chat.schemas";

export interface StreamChatFoundationOptions {
  readonly rawBody: unknown;
  readonly abortSignal?: AbortSignal;
  readonly modelOverride?: LanguageModel;
  readonly envOverride?: AppEnv;
}

/**
 * Phase 3 streaming chat foundation (no task tools exposed yet).
 */
export async function streamChatFoundation(options: StreamChatFoundationOptions): Promise<Response> {
  const requestId = createRequestId();
  const env = options.envOverride ?? getEnv();

  const schema = createChatRequestSchema(env.MAX_USER_MESSAGE_LENGTH);
  const parsed = schema.safeParse(options.rawBody);
  if (!parsed.success) {
    const details: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_root";
      if (!details[key]) details[key] = [];
      details[key].push(issue.message);
    }
    throw new ValidationError("The chat request contains invalid fields.", details);
  }

  const model = options.modelOverride ?? createConfiguredModel(env).model;
  const dateContext = buildDateContext(env.APP_TIMEZONE);
  const system = buildSystemPrompt(dateContext, { toolsEnabled: false });

  try {
    const result = streamText({
      model,
      system,
      prompt: parsed.data.message,
      maxOutputTokens: env.MAX_OUTPUT_TOKENS,
      abortSignal: options.abortSignal,
      onError: ({ error }) => {
        logger.error("Agent stream error", {
          requestId,
          errorName: error instanceof Error ? error.name : "UnknownStreamError",
        });
      },
    });

    return result.toUIMessageStreamResponse({
      headers: {
        "X-Request-Id": requestId,
      },
    });
  } catch (error) {
    throw normalizeProviderError(error);
  }
}
