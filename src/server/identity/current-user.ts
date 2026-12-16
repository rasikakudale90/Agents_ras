import "server-only";
import type { UserContext } from "@/server/domain/tasks/task";

/**
 * Deterministic local single-user UUID for V1 (OQ-012).
 * Resolved strictly server-side so auth can replace this implementation later
 * without changing services, tools, or API contracts.
 */
export const LOCAL_DEFAULT_USER_ID = "00000000-0000-4000-8000-000000000001";

export async function getCurrentUser(): Promise<UserContext> {
  return { userId: LOCAL_DEFAULT_USER_ID };
}
