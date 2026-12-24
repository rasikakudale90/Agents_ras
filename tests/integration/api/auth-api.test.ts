import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as loginHandler } from "@/app/api/auth/login/route";
import { POST as logoutHandler } from "@/app/api/auth/logout/route";
import { GET as meHandler } from "@/app/api/auth/me/route";
import { POST as signupHandler } from "@/app/api/auth/signup/route";
import { hashPassword } from "@/server/auth/password";
import { SESSION_COOKIE_NAME } from "@/server/auth/session";
import { userRepository } from "@/server/repositories/user.repository";

describe("Auth REST API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.DATABASE_URL = "postgresql://postgres:test@localhost:5432/niyojan_test";
    process.env.APP_TIMEZONE = "Asia/Kolkata";
  });

  it("POST /api/auth/signup creates user and sets HTTP-only session cookie", async () => {
    vi.spyOn(userRepository, "findByEmail").mockResolvedValueOnce(null);
    vi.spyOn(userRepository, "create").mockResolvedValueOnce({
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      name: "Rasika",
      email: "rasika@example.com",
      passwordHash: hashPassword("StrongPass123"),
      createdAt: new Date("2026-12-24T00:00:00.000Z"),
      updatedAt: new Date("2026-12-24T00:00:00.000Z"),
    });

    const req = new Request("http://localhost/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Rasika",
        email: "rasika@example.com",
        password: "StrongPass123",
      }),
    });

    const res = await signupHandler(req);
    expect(res.status).toBe(201);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie.toLowerCase()).toContain("httponly");
  });

  it("POST /api/auth/login returns 401 on wrong password and 200 on valid password", async () => {
    const userRow = {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      name: "Rasika",
      email: "rasika@example.com",
      passwordHash: hashPassword("StrongPass123"),
      createdAt: new Date("2026-12-24T00:00:00.000Z"),
      updatedAt: new Date("2026-12-24T00:00:00.000Z"),
    };

    vi.spyOn(userRepository, "findByEmail").mockResolvedValueOnce(userRow);
    const badRes = await loginHandler(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "rasika@example.com", password: "Wrong" }),
      }),
    );
    expect(badRes.status).toBe(401);

    vi.spyOn(userRepository, "findByEmail").mockResolvedValueOnce(userRow);
    const okRes = await loginHandler(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "rasika@example.com", password: "StrongPass123" }),
      }),
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("set-cookie") ?? "").toContain(`${SESSION_COOKIE_NAME}=`);
  });

  it("POST /api/auth/logout clears cookie and GET /api/auth/me returns 401 when unauthenticated", async () => {
    const logoutRes = await logoutHandler();
    expect(logoutRes.status).toBe(204);
    expect(logoutRes.headers.get("set-cookie") ?? "").toContain("Max-Age=0");

    const meRes = await meHandler();
    expect(meRes.status).toBe(401);
  });
});
