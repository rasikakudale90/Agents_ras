export interface ConversationSummaryDTO {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessagePartDTO {
  type: string;
  text?: string;
  toolCallId?: string;
  toolName?: string;
  output?: unknown;
  input?: unknown;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  parts: MessagePartDTO[];
  status: "completed" | "interrupted";
  createdAt: string;
}

export interface ConversationWithMessagesDTO {
  conversation: ConversationSummaryDTO;
  messages: MessageDTO[];
}

export interface ToolTraceDTO {
  id: string;
  conversationId: string;
  messageId: string | null;
  toolName: string;
  arguments: unknown;
  result: unknown;
  durationMs: number;
  createdAt: string;
}
