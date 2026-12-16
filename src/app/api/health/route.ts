import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/db/client";
import { createRequestId, logger } from "@/server/observability/logger";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const requestId = createRequestId();
  const dbHealthy = await checkDatabaseHealth();

  if (!dbHealthy) {
    logger.warn("Health check failed: database unavailable", { requestId });
    return NextResponse.json(
      {
        status: "degraded",
        database: "unavailable",
        requestId,
      },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      status: "ok",
      database: "connected",
      requestId,
    },
    { status: 200 },
  );
}
