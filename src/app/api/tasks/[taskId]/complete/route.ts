import { NextResponse } from "next/server";
import { toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";
import { taskService } from "@/server/services/task.service";

export const dynamic = "force-dynamic";

interface CompleteRouteContext {
  params: Promise<{ taskId: string }>;
}

export async function POST(_request: Request, context: CompleteRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { taskId } = await context.params;
    const completed = await taskService.complete(taskId, user);
    return NextResponse.json(completed, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
