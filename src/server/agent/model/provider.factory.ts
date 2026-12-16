import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getEnv, isAgentConfigured, type AppEnv } from "@/server/config/env";
import { ProviderUnavailableError } from "@/server/domain/agent/agent-errors";
import type { ConfiguredModel } from "./provider.types";

/**
 * Creates the configured Vercel AI SDK LanguageModel using validated env config.
 * Throws ProviderUnavailableError when AI configuration is missing or unsupported.
 */
export function createConfiguredModel(envOverride?: AppEnv): ConfiguredModel {
  const env = envOverride ?? getEnv();

  if (!isAgentConfigured(env) || !env.AI_PROVIDER || !env.AI_MODEL || !env.GEMINI_API_KEY) {
    throw new ProviderUnavailableError(
      "AI assistant is not configured. Add AI_PROVIDER, AI_MODEL, and GEMINI_API_KEY to enable Agent mode; Classic mode remains usable.",
    );
  }

  if (env.AI_PROVIDER === "google") {
    const google = createGoogleGenerativeAI({
      apiKey: env.GEMINI_API_KEY,
    });

    return {
      provider: "google",
      modelId: env.AI_MODEL,
      model: google(env.AI_MODEL),
    };
  }

  throw new ProviderUnavailableError("Unsupported AI provider configured.");
}

/**
 * Normalizes provider/model runtime errors into safe application errors without leaking secrets.
 */
export function normalizeProviderError(error: unknown): ProviderUnavailableError {
  if (error instanceof ProviderUnavailableError) {
    return error;
  }
  return new ProviderUnavailableError(
    "The AI provider could not process this request right now. Please try again, or use Classic mode.",
  );
}
