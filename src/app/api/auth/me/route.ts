import { NextResponse } from "next/server";
import { getOptionalCurrentUser } from "@/server/identity/current-user";
import { toErrorResponse } from "@/server/http/error-response";

export async function GET() {
  try {
    const current = await getOptionalCurrentUser();
    if (!current) {
      return NextResponse.json(
        {
          error: {
            code: "UNAUTHENTICATED",
            message: "Please sign in to continue.",
          },
        },
        { status: 401 },
      );
    }

    return NextResponse.json({
      user: {
        id: current.userId,
        name: current.name,
        email: current.email,
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
