import { NextResponse } from "next/server";
import { getEnv } from "@/server/config/env";
import { parseJsonBody, toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";
import { conversationService } from "@/server/services/conversation.service";

export const dynamic = "force-dynamic";

interface ConversationRouteContext {
  params: Promise<{ conversationId: string }>;
}

export async function GET(_request: Request, context: ConversationRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { conversationId } = await context.params;
    const maxHistory = getEnv().MAX_HISTORY_MESSAGES;
    const data = await conversationService.getWithMessages(conversationId, user, maxHistory);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: ConversationRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { conversationId } = await context.params;
    const body = await parseJsonBody(request);
    const updated = await conversationService.rename(conversationId, body as never, user);
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: ConversationRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { conversationId } = await context.params;
    await conversationService.delete(conversationId, user);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
