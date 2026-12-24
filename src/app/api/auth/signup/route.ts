import { NextResponse } from "next/server";
import { attachSessionCookie } from "@/server/auth/session";
import { parseJsonBody, toErrorResponse } from "@/server/http/error-response";
import { authService } from "@/server/services/auth.service";

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const user = await authService.signUp(body);
    const response = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(response, user);
    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
