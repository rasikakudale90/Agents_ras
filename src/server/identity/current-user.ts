import "server-only";
import { getSessionFromCookies } from "@/server/auth/session";
import { AppError } from "@/server/domain/shared/errors";
import type { UserContext } from "@/server/domain/tasks/task";

/**
 * Legacy deterministic local UUID kept for test fixtures and backward references.
 */
export const LOCAL_DEFAULT_USER_ID = "00000000-0000-4000-8000-000000000001";

export interface AuthenticatedUserContext extends UserContext {
  email: string;
  name: string;
}

export async function getOptionalCurrentUser(): Promise<AuthenticatedUserContext | null> {
  const session = await getSessionFromCookies();
  if (!session) {
    return null;
  }
  return {
    userId: session.userId,
    email: session.email,
    name: session.name,
  };
}

export async function getCurrentUser(): Promise<UserContext> {
  const current = await getOptionalCurrentUser();
  if (!current) {
    throw new AppError("UNAUTHENTICATED", "Please sign in to continue.", 401);
  }
  return { userId: current.userId };
}
