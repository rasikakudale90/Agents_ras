"use client";

import useSWR, { mutate as globalMutate } from "swr";
import { apiFetch } from "@/features/shared/api-client";
import type {
  ConversationSummaryDTO,
  ConversationWithMessagesDTO,
  ToolTraceDTO,
} from "./types";

export const CONVERSATIONS_API = "/api/conversations";

export async function invalidateConversations(): Promise<void> {
  await globalMutate(
    (key) => typeof key === "string" && key.startsWith(CONVERSATIONS_API),
    undefined,
    { revalidate: true },
  );
}

export function useConversations(enabled = true) {
  return useSWR<{ items: ConversationSummaryDTO[] }>(
    enabled ? CONVERSATIONS_API : null,
    (url: string) => apiFetch<{ items: ConversationSummaryDTO[] }>(url),
    { revalidateOnFocus: false },
  );
}

export function useConversationDetail(conversationId: string | null) {
  return useSWR<ConversationWithMessagesDTO>(
    conversationId ? `${CONVERSATIONS_API}/${conversationId}` : null,
    (url: string) => apiFetch<ConversationWithMessagesDTO>(url),
    { revalidateOnFocus: false },
  );
}

export function useConversationTraces(conversationId: string | null, enabled = false) {
  return useSWR<{ items: ToolTraceDTO[] }>(
    conversationId && enabled ? `${CONVERSATIONS_API}/${conversationId}/traces` : null,
    (url: string) => apiFetch<{ items: ToolTraceDTO[] }>(url),
    { revalidateOnFocus: false },
  );
}

export async function createConversationRequest(title?: string): Promise<ConversationSummaryDTO> {
  const created = await apiFetch<ConversationSummaryDTO>(CONVERSATIONS_API, {
    method: "POST",
    body: JSON.stringify(title ? { title } : {}),
  });
  await invalidateConversations();
  return created;
}

export async function renameConversationRequest(
  conversationId: string,
  title: string,
): Promise<ConversationSummaryDTO> {
  const updated = await apiFetch<ConversationSummaryDTO>(`${CONVERSATIONS_API}/${conversationId}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
  await invalidateConversations();
  return updated;
}

export async function deleteConversationRequest(conversationId: string): Promise<void> {
  await apiFetch<void>(`${CONVERSATIONS_API}/${conversationId}`, {
    method: "DELETE",
  });
  await invalidateConversations();
}
