import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import * as dbClient from "@/server/db/client";

describe("GET /api/health", () => {
  it("returns 200 when database connectivity succeeds", async () => {
    vi.spyOn(dbClient, "checkDatabaseHealth").mockResolvedValueOnce(true);

    const response = await GET();
    const body = (await response.json()) as { status: string; database: string; requestId: string };

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.database).toBe("connected");
    expect(typeof body.requestId).toBe("string");
  });

  it("returns 503 when database connectivity fails", async () => {
    vi.spyOn(dbClient, "checkDatabaseHealth").mockResolvedValueOnce(false);

    const response = await GET();
    const body = (await response.json()) as { status: string; database: string; requestId: string };

    expect(response.status).toBe(503);
    expect(body.status).toBe("degraded");
    expect(body.database).toBe("unavailable");
    expect(typeof body.requestId).toBe("string");
  });
});
