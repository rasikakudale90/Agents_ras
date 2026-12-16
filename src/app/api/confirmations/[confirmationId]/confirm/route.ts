import { NextResponse } from "next/server";
import { toErrorResponse } from "@/server/http/error-response";
import { getCurrentUser } from "@/server/identity/current-user";
import { confirmationService } from "@/server/services/confirmation.service";

export const dynamic = "force-dynamic";

interface ConfirmationRouteContext {
  params: Promise<{ confirmationId: string }>;
}

export async function POST(_request: Request, context: ConfirmationRouteContext): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    const { confirmationId } = await context.params;
    const action = await confirmationService.confirm(confirmationId, user);
    return NextResponse.json(action, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
