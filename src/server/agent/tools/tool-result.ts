import { AppError } from "@/server/domain/shared/errors";

export type ToolSuccess<T> = {
  ok: true;
  data: T;
};

export type ToolFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
    retryable?: boolean;
    details?: unknown;
  };
};

export type ToolResult<T> = ToolSuccess<T> | ToolFailure;

export function toolOk<T>(data: T): ToolSuccess<T> {
  return { ok: true, data };
}

/**
 * Maps service/validation errors into sanitized ToolFailure envelopes.
 * Never leaks stack traces, SQL, or secrets.
 */
export function toToolFailure(error: unknown): ToolFailure {
  if (error instanceof AppError) {
    return {
      ok: false,
      error: {
        code: error.code,
        message: error.message,
        retryable: error.statusCode >= 500,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    };
  }

  return {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "The operation could not be completed due to an unexpected error.",
      retryable: false,
    },
  };
}
