"use client";

import type { PendingConfirmationData } from "@/features/agent/tool-mapper";
import { ActionConfirmationCard } from "./action-confirmation-card";

export function DeleteConfirmationCard({
  confirmation,
}: {
  confirmation: PendingConfirmationData;
}) {
  return <ActionConfirmationCard confirmation={confirmation} />;
}
