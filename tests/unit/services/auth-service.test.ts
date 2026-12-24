import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSessionToken, verifySessionToken } from "@/server/auth/session";
import { AppError, ConflictError, ValidationError } from "@/server/domain/shared/errors";
import { userRepository } from "@/server/repositories/user.repository";
import { authService } from "@/server/services/auth.service";

const SAMPLE_USER = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  name: "Rasika",
  email: "rasika@example.com",
  passwordHash: "",
  createdAt: new Date("2026-12-24T00:00:00.000Z"),
  updatedAt: new Date("2026-12-24T00:00:00.000Z"),
};

describe("AuthService & Session Security", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.DATABASE_URL = "postgresql://postgres:test@localhost:5432/niyojan_test";
    process.env.APP_TIMEZONE = "Asia/Kolkata";
  });

  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("StrongPass123");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPassword("StrongPass123", hash)).toBe(true);
    expect(verifyPassword("WrongPass123", hash)).toBe(false);
  });

  it("creates and verifies signed session tokens, rejecting tampered tokens", () => {
    const token = createSessionToken({
      id: SAMPLE_USER.id,
      email: SAMPLE_USER.email,
      name: SAMPLE_USER.name,
    });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe(SAMPLE_USER.id);
    expect(verified?.email).toBe(SAMPLE_USER.email);

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("signs up a new user and rejects duplicate email", async () => {
    vi.spyOn(userRepository, "findByEmail").mockResolvedValueOnce(null);
    vi.spyOn(userRepository, "create").mockResolvedValueOnce({
      ...SAMPLE_USER,
      passwordHash: hashPassword("StrongPass123"),
    });

    const created = await authService.signUp({
      name: "Rasika",
      email: "Rasika@Example.com",
      password: "StrongPass123",
    });
    expect(created.email).toBe("rasika@example.com");

    vi.spyOn(userRepository, "findByEmail").mockResolvedValueOnce(SAMPLE_USER);
    await expect(
      authService.signUp({
        name: "Rasika",
        email: "rasika@example.com",
        password: "StrongPass123",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects invalid signup input and invalid login credentials", async () => {
    await expect(
      authService.signUp({ name: "", email: "bad", password: "short" }),
    ).rejects.toBeInstanceOf(ValidationError);

    vi.spyOn(userRepository, "findByEmail").mockResolvedValueOnce({
      ...SAMPLE_USER,
      passwordHash: hashPassword("StrongPass123"),
    });
    await expect(
      authService.signIn({ email: "rasika@example.com", password: "WrongPassword" }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
