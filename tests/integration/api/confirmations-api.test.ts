import { describe, expect, it, vi } from "vitest";
import { POST as confirmAction } from "@/app/api/confirmations/[confirmationId]/confirm/route";
import { POST as cancelAction } from "@/app/api/confirmations/[confirmationId]/cancel/route";
import type { PendingActionDTO } from "@/server/domain/confirmations/confirmation";
import { pendingActionRepository } from "@/server/repositories/pending-action.repository";

vi.mock("@/server/identity/current-user", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/identity/current-user")>();
  return {
    ...actual,
    getCurrentUser: vi.fn(async () => ({ userId: actual.LOCAL_DEFAULT_USER_ID })),
  };
});

const CONF_ID = "44444444-4444-4000-8000-444444444444";
const TASK_ID = "11111111-1111-4000-8000-111111111111";

function makePendingDTO(status: PendingActionDTO["status"]): PendingActionDTO {
  return {
    id: CONF_ID,
    actionType: "DELETE_TASK",
    resourceId: TASK_ID,
    status,
    expiresAt: "2026-12-15T12:10:00.000Z",
    consumedAt: status === "AWAITING_CONFIRMATION" ? null : "2026-12-15T12:01:00.000Z",
    createdAt: "2026-12-15T12:00:00.000Z",
  };
}

describe("Confirmations REST API", () => {
  it("POST /confirm returns 200 EXECUTED and 409 on replay", async () => {
    vi.spyOn(pendingActionRepository, "confirmAndExecuteAtomically")
      .mockResolvedValueOnce({ outcome: "EXECUTED", action: makePendingDTO("EXECUTED") })
      .mockResolvedValueOnce({ outcome: "ALREADY_CONSUMED" });

    const okRes = await confirmAction(
      new Request(`http://localhost/api/confirmations/${CONF_ID}/confirm`, { method: "POST" }),
      { params: Promise.resolve({ confirmationId: CONF_ID }) },
    );
    expect(okRes.status).toBe(200);
    expect(((await okRes.json()) as PendingActionDTO).status).toBe("EXECUTED");

    const replayRes = await confirmAction(
      new Request(`http://localhost/api/confirmations/${CONF_ID}/confirm`, { method: "POST" }),
      { params: Promise.resolve({ confirmationId: CONF_ID }) },
    );
    expect(replayRes.status).toBe(409);
  });

  it("POST /cancel returns 200 CANCELLED", async () => {
    vi.spyOn(pendingActionRepository, "cancel").mockResolvedValueOnce({
      outcome: "CANCELLED",
      action: makePendingDTO("CANCELLED"),
    });

    const res = await cancelAction(
      new Request(`http://localhost/api/confirmations/${CONF_ID}/cancel`, { method: "POST" }),
      { params: Promise.resolve({ confirmationId: CONF_ID }) },
    );
    expect(res.status).toBe(200);
    expect(((await res.json()) as PendingActionDTO).status).toBe("CANCELLED");
  });
});
