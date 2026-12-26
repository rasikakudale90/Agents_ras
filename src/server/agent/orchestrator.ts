import "server-only";
import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  type LanguageModel,
  type ModelMessage,
} from "ai";
import { buildDateContext } from "@/server/agent/context/date-context";
import { createConfiguredModel, normalizeProviderError } from "@/server/agent/model/provider.factory";
import { buildSystemPrompt } from "@/server/agent/prompts/system-prompt";
import { createTaskTools } from "@/server/agent/tools";
import type { DeletionRequestHandler } from "@/server/agent/tools/delete-task.tool";
import type { ToolTraceService } from "@/server/agent/tracing/tool-trace.service";
import type { ActionConfirmationHandler } from "@/server/services/confirmation.service";
import { getEnv, type AppEnv } from "@/server/config/env";
import type { MessageDTO } from "@/server/domain/conversations/conversation";
import { ValidationError } from "@/server/domain/shared/errors";
import type { UserContext } from "@/server/domain/tasks/task";
import { createRequestId, logger } from "@/server/observability/logger";
import type { ConversationService } from "@/server/services/conversation.service";
import type { TaskService } from "@/server/services/task.service";
import { createChatRequestSchema } from "@/server/validation/chat.schemas";

export const STEP_LIMIT_FALLBACK_MESSAGE =
  "I reached the maximum number of reasoning steps for this turn before finishing. Please review the completed actions above or send a follow-up message to continue.";

export interface RunAgentChatOptions {
  readonly rawBody: unknown;
  readonly userContext: UserContext;
  readonly historyMessages?: ModelMessage[];
  readonly abortSignal?: AbortSignal;
  readonly modelOverride?: LanguageModel;
  readonly taskServiceOverride?: TaskService;
  readonly deletionHandler?: DeletionRequestHandler;
  readonly confirmationHandler?: ActionConfirmationHandler;
  readonly conversationService?: ConversationService;
  readonly toolTraceService?: ToolTraceService;
  readonly envOverride?: AppEnv;
  readonly nowOverride?: Date;
  readonly onFinish?: (event: { text: string; finishReason: string; stepsCount: number }) => Promise<void> | void;
  readonly onAbort?: (event: { stepsCount: number }) => Promise<void> | void;
}

function toModelMessages(persisted: MessageDTO[]): ModelMessage[] {
  const result: ModelMessage[] = [];
  for (const msg of persisted) {
    if (msg.role !== "user" && msg.role !== "assistant") {
      continue;
    }
    const textParts = msg.parts
      .filter(
        (part): part is { type: "text"; text: string } =>
          Boolean(
            part &&
              typeof part === "object" &&
              (part as { type?: unknown }).type === "text" &&
              typeof (part as { text?: unknown }).text === "string",
          ),
      )
      .map((part) => part.text)
      .join("\n");

    if (textParts.trim().length > 0) {
      result.push({ role: msg.role, content: textParts });
    }
  }
  return result;
}

function deriveConversationTitle(message: string): string {
  const trimmed = message.trim().replace(/\s+/g, " ");
  return trimmed.length <= 80 ? trimmed : `${trimmed.slice(0, 77)}...`;
}

/**
 * Executes the bounded agent loop (model -> validated tool -> service -> model)
 * up to MAX_AGENT_STEPS (default 8), persists conversation messages & tool traces,
 * emits a clear fallback message if step limit is reached, and streams the response.
 */
export async function runAgentChat(options: RunAgentChatOptions): Promise<Response> {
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
  const dateContext = buildDateContext(env.APP_TIMEZONE, options.nowOverride);
  const system = buildSystemPrompt(dateContext, { toolsEnabled: true });

  let conversationId: string | null = parsed.data.conversationId ?? null;
  let loadedHistory: ModelMessage[] = options.historyMessages ?? [];

  if (options.conversationService) {
    if (conversationId) {
      const existing = await options.conversationService.getWithMessages(
        conversationId,
        options.userContext,
        env.MAX_HISTORY_MESSAGES,
      );
      loadedHistory = toModelMessages(existing.messages);
    } else {
      const created = await options.conversationService.create(
        { title: deriveConversationTitle(parsed.data.message) },
        options.userContext,
      );
      conversationId = created.id;
    }

    await options.conversationService.appendMessage(
      conversationId,
      "user",
      [{ type: "text", text: parsed.data.message }],
      options.userContext,
      "completed",
    );
  }

  const toolDurations = new Map<string, number>();
  const tools = createTaskTools({
    context: options.userContext,
    taskService: options.taskServiceOverride,
    deletionHandler: options.deletionHandler,
    confirmationHandler: options.confirmationHandler,
    onToolDuration: (toolCallId, durationMs) => {
      toolDurations.set(toolCallId, durationMs);
    },
  });

  const messages: ModelMessage[] = [
    ...loadedHistory,
    { role: "user", content: parsed.data.message },
  ];

  try {
    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        const result = streamText({
          model,
          system,
          messages,
          tools,
          stopWhen: stepCountIs(env.MAX_AGENT_STEPS),
          maxOutputTokens: env.MAX_OUTPUT_TOKENS,
          abortSignal: options.abortSignal,
          onFinish: async (event) => {
            const hitStepLimitWithoutText =
              event.steps.length >= env.MAX_AGENT_STEPS && event.text.trim().length === 0;
            const finalText = hitStepLimitWithoutText
              ? STEP_LIMIT_FALLBACK_MESSAGE
              : event.text;

            if (hitStepLimitWithoutText) {
              const fallbackId = `step-limit-${requestId}`;
              writer.write({ type: "text-start", id: fallbackId });
              writer.write({ type: "text-delta", id: fallbackId, delta: STEP_LIMIT_FALLBACK_MESSAGE });
              writer.write({ type: "text-end", id: fallbackId });
            }

            if (options.conversationService && conversationId) {
              const toolParts = event.steps.flatMap((step) =>
                step.toolResults.map((tr) => ({
                  type: "tool-result",
                  toolCallId: tr.toolCallId,
                  toolName: tr.toolName,
                  output: tr.output,
                })),
              );
              const assistantParts: unknown[] = [
                ...toolParts,
                ...(finalText ? [{ type: "text", text: finalText }] : []),
              ];
              const savedAssistant = await options.conversationService.appendMessage(
                conversationId,
                "assistant",
                assistantParts,
                options.userContext,
                "completed",
              );

              if (options.toolTraceService) {
                for (const step of event.steps) {
                  for (const tr of step.toolResults) {
                    await options.toolTraceService.record({
                      conversationId,
                      messageId: savedAssistant.id,
                      toolName: tr.toolName,
                      arguments: tr.input,
                      result: tr.output,
                      durationMs: toolDurations.get(tr.toolCallId) ?? 0,
                    });
                  }
                }
              }
            }

            if (options.onFinish) {
              await options.onFinish({
                text: finalText,
                finishReason: event.finishReason,
                stepsCount: event.steps.length,
              });
            }
          },
          onAbort: async (event) => {
            if (options.conversationService && conversationId) {
              const completedToolParts = event.steps.flatMap((step) =>
                step.toolResults.map((tr) => ({
                  type: "tool-result",
                  toolCallId: tr.toolCallId,
                  toolName: tr.toolName,
                  output: tr.output,
                })),
              );
              await options.conversationService.appendMessage(
                conversationId,
                "assistant",
                completedToolParts,
                options.userContext,
                "interrupted",
              );
            }

            if (options.onAbort) {
              await options.onAbort({
                stepsCount: event.steps.length,
              });
            }
          },
          onError: ({ error }) => {
            logger.error("Agent orchestrator stream error", {
              requestId,
              errorName: error instanceof Error ? error.name : "UnknownStreamError",
            });
          },
        });

        writer.merge(
          result.toUIMessageStream({
            onError: () =>
              "The AI provider could not process this request right now. Please try again, or use Classic mode.",
          }),
        );
      },
      onError: () =>
        "The AI provider could not process this request right now. Please try again, or use Classic mode.",
    });

    return createUIMessageStreamResponse({
      stream,
      headers: {
        "X-Request-Id": requestId,
        ...(conversationId ? { "X-Conversation-Id": conversationId } : {}),
      },
    });
  } catch (error) {
    throw normalizeProviderError(error);
  }
}
