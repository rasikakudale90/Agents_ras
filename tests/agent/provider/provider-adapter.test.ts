import { describe, expect, it } from "vitest";
import { buildDateContext } from "@/server/agent/context/date-context";
import { createConfiguredModel, normalizeProviderError } from "@/server/agent/model/provider.factory";
import { buildSystemPrompt } from "@/server/agent/prompts/system-prompt";
import { parseEnv } from "@/server/config/env-schema";
import { ProviderUnavailableError } from "@/server/domain/agent/agent-errors";

describe("Provider Adapter & Prompt Context", () => {
  it("throws ProviderUnavailableError when AI credentials are missing", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://postgres:synthetic@localhost:5432/test",
      APP_TIMEZONE: "Asia/Kolkata",
    });

    expect(() => createConfiguredModel(env)).toThrow(ProviderUnavailableError);
  });

  it("creates google gemini-2.5-flash model when configured", () => {
    const env = parseEnv({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://postgres:synthetic@localhost:5432/test",
      APP_TIMEZONE: "Asia/Kolkata",
      AI_PROVIDER: "google",
      AI_MODEL: "gemini-2.5-flash",
      GEMINI_API_KEY: "synthetic-gemini-key",
    });

    const configured = createConfiguredModel(env);
    expect(configured.provider).toBe("google");
    expect(configured.modelId).toBe("gemini-2.5-flash");
    expect(configured.model).toBeDefined();
  });

  it("normalizes raw provider errors without leaking secrets", () => {
    const raw = new Error("Upstream failed with key AIzaSySecretValue123");
    const normalized = normalizeProviderError(raw);

    expect(normalized).toBeInstanceOf(ProviderUnavailableError);
    expect(normalized.statusCode).toBe(503);
    expect(normalized.message).not.toContain("AIzaSySecretValue123");
  });

  it("builds date context in configured timezone and system prompt without tools", () => {
    const fixedDate = new Date("2026-12-15T12:00:00.000Z");
    const dateContext = buildDateContext("Asia/Kolkata", fixedDate);

    expect(dateContext.timezone).toBe("Asia/Kolkata");
    expect(dateContext.localDate).toBe("2026-12-15");
    expect(dateContext.localTime).toBe("17:30:00");
    expect(dateContext.weekday).toBe("Tuesday");

    const prompt = buildSystemPrompt(dateContext, { toolsEnabled: false });
    expect(prompt).toContain("Asia/Kolkata");
    expect(prompt).toContain("2026-12-15");
    expect(prompt).toContain("Task tools are not enabled");
  });
});
