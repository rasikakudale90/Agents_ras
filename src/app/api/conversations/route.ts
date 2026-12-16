import { NextResponse } from "next/server";
import { parseJsonBody, toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";
import { conversationService } from "@/server/services/conversation.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(request.url);
    const rawQuery: Record<string, string> = {};
    for (const [key, value] of searchParams.entries()) {
      rawQuery[key] = value;
    }
    const items = await conversationService.list(rawQuery as never, user);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const body = await parseJsonBody(request);
    const created = await conversationService.create((body ?? {}) as never, user);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
