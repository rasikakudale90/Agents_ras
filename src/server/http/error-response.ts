import { NextResponse } from "next/server";
import { AppError } from "@/server/domain/shared/errors";
import { createRequestId, logger } from "@/server/observability/logger";

export interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

/**
 * Parses a JSON request body safely, throwing a clean 400-mapped AppError on invalid JSON.
 */
export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", "Request body must be valid JSON.", 400);
  }
}

/**
 * Maps domain/application errors to the standard API error envelope without leaking internals.
 */
export function toErrorResponse(error: unknown): NextResponse<ErrorEnvelope> {
  const requestId = createRequestId();

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode },
    );
  }

  logger.error("Unhandled API error", {
    requestId,
    errorName: error instanceof Error ? error.name : "UnknownError",
  });

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected internal error occurred.",
        requestId,
      },
    },
    { status: 500 },
  );
}
