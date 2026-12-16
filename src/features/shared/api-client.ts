export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[]>;

  constructor(status: number, code: string, message: string, details?: Record<string, string[]>) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const err = (payload as ApiErrorEnvelope | null)?.error;
    throw new ApiClientError(
      response.status,
      err?.code ?? "INTERNAL_ERROR",
      err?.message ?? `Request failed (${response.status}).`,
      err?.details,
    );
  }

  return payload as T;
}

export function formatFriendlyApiError(error: unknown): string {
  if (error instanceof ApiClientError) {
    switch (error.code) {
      case "PROVIDER_UNAVAILABLE":
        return "The AI assistant is currently unavailable. Classic task management remains fully usable.";
      case "CONFIRMATION_EXPIRED":
        return "This delete confirmation has expired. Ask the assistant again if you still want to delete the task.";
      case "CONFIRMATION_REQUIRED":
        return "Explicit confirmation is required before deleting this task.";
      case "NOT_FOUND":
        return "That item could not be found—it may have already been deleted.";
      case "CONFLICT":
        return error.message || "This action conflicted with the current state.";
      default:
        return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
