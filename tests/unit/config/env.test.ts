import { describe, expect, it } from "vitest";
import { EnvValidationError, isAgentConfigured, parseEnv } from "@/server/config/env-schema";

const VALID_BASE_ENV = {
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://postgres:synthetic_pass@localhost:5432/agentic_todo_test",
  APP_TIMEZONE: "Asia/Kolkata",
};

describe("parseEnv", () => {
  it("parses valid minimal configuration without AI credentials", () => {
    const env = parseEnv(VALID_BASE_ENV);

    expect(env.NODE_ENV).toBe("test");
    expect(env.APP_TIMEZONE).toBe("Asia/Kolkata");
    expect(env.MAX_AGENT_STEPS).toBe(8);
    expect(env.MAX_HISTORY_MESSAGES).toBe(20);
    expect(env.MAX_OUTPUT_TOKENS).toBe(1024);
    expect(env.MAX_USER_MESSAGE_LENGTH).toBe(2000);
    expect(isAgentConfigured(env)).toBe(false);
  });

  it("recognizes when AI provider configuration is complete", () => {
    const env = parseEnv({
      ...VALID_BASE_ENV,
      AI_PROVIDER: "google",
      AI_MODEL: "gemini-2.5-flash",
      GEMINI_API_KEY: "synthetic-test-key",
    });

    expect(isAgentConfigured(env)).toBe(true);
  });

  it("throws EnvValidationError when DATABASE_URL is missing or invalid", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "test",
        APP_TIMEZONE: "UTC",
      }),
    ).toThrow(EnvValidationError);

    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        DATABASE_URL: "http://not-postgres",
      }),
    ).toThrow(EnvValidationError);
  });

  it("throws EnvValidationError for invalid IANA timezone", () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        APP_TIMEZONE: "Invalid/Zone_Name",
      }),
    ).toThrow(EnvValidationError);
  });
});
