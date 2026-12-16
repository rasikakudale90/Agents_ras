import { NextResponse } from "next/server";
import { toolTraceService } from "@/server/agent/tracing/tool-trace.service";
import { toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";

export const dynamic = "force-dynamic";

interface TraceRouteContext {
  params: Promise<{ conversationId: string }>;
}

export async function GET(request: Request, context: TraceRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { conversationId } = await context.params;
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Number(limitParam) : 50;
    const items = await toolTraceService.listForConversation(
      conversationId,
      user,
      Number.isFinite(limit) ? limit : 50,
    );
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
