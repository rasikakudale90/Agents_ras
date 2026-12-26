import { ApiClientError, apiFetch } from "@/features/shared/api-client";
import { invalidateAllTaskCaches } from "@/features/tasks/use-tasks";
import {
  extractPendingConfirmation,
  extractToolOutputError,
  isMutatingTool,
  type ToolActivityItem,
} from "./tool-mapper";

export interface StreamChatCallbacks {
  onConversationId?: (conversationId: string) => void;
  onTextDelta?: (fullText: string, delta: string) => void;
  onToolUpdate?: (tools: ToolActivityItem[]) => void;
  onError?: (message: string) => void;
}

export interface StreamChatResult {
  conversationId: string | null;
  text: string;
  tools: ToolActivityItem[];
  aborted: boolean;
}

export async function streamAgentChat(
  params: {
    message: string;
    conversationId?: string | null;
    signal?: AbortSignal;
  },
  callbacks: StreamChatCallbacks,
): Promise<StreamChatResult> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: params.message,
      ...(params.conversationId ? { conversationId: params.conversationId } : {}),
    }),
    signal: params.signal,
  });

  const headerConversationId = response.headers.get("X-Conversation-Id");
  if (headerConversationId) {
    callbacks.onConversationId?.(headerConversationId);
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const err = (payload as { error?: { code?: string; message?: string; details?: Record<string, string[]> } } | null)
      ?.error;
    throw new ApiClientError(
      response.status,
      err?.code ?? "INTERNAL_ERROR",
      err?.message ?? `Chat request failed (${response.status}).`,
      err?.details,
    );
  }

  if (!response.body) {
    throw new Error("Streaming response body is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let fullText = "";
  const toolMap = new Map<string, ToolActivityItem>();
  let mutatedTasks = false;

  const emitTools = () => {
    callbacks.onToolUpdate?.(Array.from(toolMap.values()));
  };

  const handleChunk = (rawJson: string) => {
    if (!rawJson || rawJson === "[DONE]") return;
    let chunk: Record<string, unknown>;
    try {
      chunk = JSON.parse(rawJson) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = chunk.type;
    if (type === "text-delta" && typeof chunk.delta === "string") {
      fullText += chunk.delta;
      callbacks.onTextDelta?.(fullText, chunk.delta);
      return;
    }

    if (
      (type === "tool-input-start" || type === "tool-input-available") &&
      typeof chunk.toolCallId === "string" &&
      typeof chunk.toolName === "string"
    ) {
      const existing = toolMap.get(chunk.toolCallId);
      toolMap.set(chunk.toolCallId, {
        toolCallId: chunk.toolCallId,
        toolName: chunk.toolName,
        status: "running",
        input: chunk.input ?? existing?.input,
      });
      emitTools();
      return;
    }

    if (type === "tool-output-available" && typeof chunk.toolCallId === "string") {
      const existing = toolMap.get(chunk.toolCallId);
      const toolName = existing?.toolName ?? "taskTool";
      const outputError = extractToolOutputError(chunk.output);
      const confirmation = extractPendingConfirmation(chunk.output);
      const status = confirmation
        ? "awaiting_confirmation"
        : outputError
          ? "failed"
          : "succeeded";

      if (status === "succeeded" && isMutatingTool(toolName)) {
        mutatedTasks = true;
      }

      toolMap.set(chunk.toolCallId, {
        toolCallId: chunk.toolCallId,
        toolName,
        status,
        input: existing?.input,
        output: chunk.output,
        errorText: outputError,
        confirmation,
      });
      emitTools();
      return;
    }

    if (type === "tool-output-error" && typeof chunk.toolCallId === "string") {
      const existing = toolMap.get(chunk.toolCallId);
      toolMap.set(chunk.toolCallId, {
        toolCallId: chunk.toolCallId,
        toolName: existing?.toolName ?? "taskTool",
        status: "failed",
        input: existing?.input,
        errorText: typeof chunk.errorText === "string" ? chunk.errorText : "Tool execution failed.",
      });
      emitTools();
      return;
    }

    if (type === "error" && typeof chunk.errorText === "string") {
      callbacks.onError?.(chunk.errorText);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith("data:")) {
          handleChunk(trimmed.slice(5).trim());
        }
      }
    }

    if (buffer.trim().startsWith("data:")) {
      handleChunk(buffer.trim().slice(5).trim());
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      if (mutatedTasks) {
        await invalidateAllTaskCaches();
      }
      return {
        conversationId: headerConversationId,
        text: fullText,
        tools: Array.from(toolMap.values()),
        aborted: true,
      };
    }
    throw error;
  }

  if (mutatedTasks) {
    await invalidateAllTaskCaches();
  }

  return {
    conversationId: headerConversationId,
    text: fullText,
    tools: Array.from(toolMap.values()),
    aborted: false,
  };
}

export async function confirmActionRequest(confirmationId: string): Promise<void> {
  await apiFetch(`/api/confirmations/${confirmationId}/confirm`, {
    method: "POST",
  });
  await invalidateAllTaskCaches();
}

export async function cancelActionRequest(confirmationId: string): Promise<void> {
  await apiFetch(`/api/confirmations/${confirmationId}/cancel`, {
    method: "POST",
  });
}

export const confirmDeletionRequest = confirmActionRequest;
export const cancelDeletionRequest = cancelActionRequest;
