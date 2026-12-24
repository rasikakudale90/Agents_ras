import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { WorkspaceProvider } from "@/components/layout/workspace-context";
import { getEnv } from "@/server/config/env";
import { getOptionalCurrentUser } from "@/server/identity/current-user";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const currentUser = await getOptionalCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  let appTimezone = "UTC";
  let agentAvailable = false;

  try {
    const env = getEnv();
    appTimezone = env.APP_TIMEZONE;
    agentAvailable = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0);
  } catch {
    appTimezone = "UTC";
    agentAvailable = false;
  }

  return (
    <WorkspaceProvider
      appTimezone={appTimezone}
      agentAvailable={agentAvailable}
      currentUser={{
        id: currentUser.userId,
        name: currentUser.name,
        email: currentUser.email,
      }}
    >
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}
