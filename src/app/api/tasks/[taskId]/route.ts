import { NextResponse } from "next/server";
import { parseJsonBody, toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";
import { taskService } from "@/server/services/task.service";

export const dynamic = "force-dynamic";

interface TaskRouteContext {
  params: Promise<{ taskId: string }>;
}

export async function GET(_request: Request, context: TaskRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { taskId } = await context.params;
    const task = await taskService.getById(taskId, user);
    return NextResponse.json(task, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: TaskRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { taskId } = await context.params;
    const body = await parseJsonBody(request);
    const updated = await taskService.update(taskId, body as never, user);
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: TaskRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { taskId } = await context.params;
    await taskService.delete(taskId, user);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
