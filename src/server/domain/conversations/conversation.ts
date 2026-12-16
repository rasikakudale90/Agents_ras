export type MessageRole = "user" | "assistant" | "tool";
export type MessageStatus = "completed" | "interrupted";

export interface ConversationDTO {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  role: MessageRole;
  parts: unknown[];
  status: MessageStatus;
  createdAt: string;
}

export interface ConversationWithMessagesDTO {
  conversation: ConversationDTO;
  messages: MessageDTO[];
}
