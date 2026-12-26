import { NextResponse } from "next/server";
import { runAgentChat } from "@/server/agent/orchestrator";
import { toolTraceService } from "@/server/agent/tracing/tool-trace.service";
import { parseJsonBody, toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";
import { confirmationService } from "@/server/services/confirmation.service";
import { conversationService } from "@/server/services/conversation.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response | NextResponse> {
  try {
    const userContext = await getCurrentUser();
    const body = await parseJsonBody(request);
    return await runAgentChat({
      rawBody: body,
      userContext,
      abortSignal: request.signal,
      deletionHandler: confirmationService,
      confirmationHandler: confirmationService,
      conversationService,
      toolTraceService,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
