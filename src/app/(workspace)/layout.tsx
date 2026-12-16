import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { WorkspaceProvider } from "@/components/layout/workspace-context";
import { getEnv } from "@/server/config/env";

export const dynamic = "force-dynamic";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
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
    <WorkspaceProvider appTimezone={appTimezone} agentAvailable={agentAvailable}>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}
