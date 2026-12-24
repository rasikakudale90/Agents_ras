import { z } from "zod";

function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function isPostgresUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "postgresql:" || parsed.protocol === "postgres:") &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string({ required_error: "DATABASE_URL is required." })
    .min(1, "DATABASE_URL is required.")
    .refine(isPostgresUrl, "DATABASE_URL must be a valid postgresql:// or postgres:// URL."),
  APP_TIMEZONE: z
    .string({ required_error: "APP_TIMEZONE is required." })
    .min(1, "APP_TIMEZONE is required.")
    .refine(isValidTimeZone, "APP_TIMEZONE must be a valid IANA timezone identifier."),
  AI_PROVIDER: z.enum(["google"]).optional(),
  AI_MODEL: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(16).optional(),
  MAX_AGENT_STEPS: z.coerce.number().int().min(1).max(20).default(8),
  MAX_HISTORY_MESSAGES: z.coerce.number().int().min(1).max(100).default(20),
  MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(8192).default(1024),
  MAX_USER_MESSAGE_LENGTH: z.coerce.number().int().min(1).max(10000).default(2000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type AppEnv = z.infer<typeof envSchema>;

export class EnvValidationError extends Error {
  public readonly issues: ReadonlyArray<{ path: string; message: string }>;

  constructor(issues: ReadonlyArray<{ path: string; message: string }>) {
    const summary = issues.map((i) => `${i.path}: ${i.message}`).join("; ");
    super(`Invalid environment configuration: ${summary}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

/**
 * Parses and validates environment variables without exposing raw secret values.
 */
export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const normalized: Record<string, string | undefined> = { ...rawEnv };
  for (const optionalKey of ["AI_PROVIDER", "AI_MODEL", "GEMINI_API_KEY", "AUTH_SECRET"] as const) {
    if (normalized[optionalKey]?.trim() === "") {
      normalized[optionalKey] = undefined;
    }
  }

  const parsed = envSchema.safeParse(normalized);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      path: issue.path.join(".") || "env",
      message: issue.message,
    }));
    throw new EnvValidationError(issues);
  }

  return parsed.data;
}

/**
 * Checks whether AI agent configuration is complete without throwing or leaking secrets.
 */
export function isAgentConfigured(env: AppEnv): boolean {
  return Boolean(env.AI_PROVIDER && env.AI_MODEL && env.GEMINI_API_KEY);
}
