import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { streamChatFoundation } from "@/server/agent/chat-foundation";
import { parseEnv } from "@/server/config/env-schema";
import { ProviderUnavailableError } from "@/server/domain/agent/agent-errors";
import { ValidationError } from "@/server/domain/shared/errors";

const BASE_TEST_ENV = parseEnv({
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://postgres:synthetic@localhost:5432/test",
  APP_TIMEZONE: "Asia/Kolkata",
  MAX_USER_MESSAGE_LENGTH: "50",
  MAX_OUTPUT_TOKENS: "256",
});

describe("streamChatFoundation (Phase 3)", () => {
  it("streams response using a mocked LanguageModel without network access", async () => {
    const mockModel = new MockLanguageModelV4({
      doStream: async () => ({
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "text-1" },
            { type: "text-delta", id: "text-1", delta: "Hello " },
            { type: "text-delta", id: "text-1", delta: "from Gemini mock!" },
            { type: "text-end", id: "text-1" },
            {
              type: "finish",
              finishReason: { unified: "stop", raw: "stop" },
              usage: {
                inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
                outputTokens: { total: 5, text: 5, reasoning: 0 },
              },
            },
          ],
        }),
      }),
    });

    const response = await streamChatFoundation({
      rawBody: { message: "Hi there" },
      modelOverride: mockModel,
      envOverride: BASE_TEST_ENV,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Request-Id")).toBeTruthy();

    const text = await response.text();
    expect(text).toContain("Hello ");
    expect(text).toContain("from Gemini mock!");
  });

  it("rejects empty or oversized messages with ValidationError", async () => {
    await expect(
      streamChatFoundation({
        rawBody: { message: "   " },
        envOverride: BASE_TEST_ENV,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      streamChatFoundation({
        rawBody: { message: "x".repeat(51) },
        envOverride: BASE_TEST_ENV,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("throws ProviderUnavailableError when provider credentials are missing", async () => {
    await expect(
      streamChatFoundation({
        rawBody: { message: "Hello" },
        envOverride: BASE_TEST_ENV,
      }),
    ).rejects.toBeInstanceOf(ProviderUnavailableError);
  });
});
