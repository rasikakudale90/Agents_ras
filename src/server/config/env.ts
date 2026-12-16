import "server-only";
import { EnvValidationError, isAgentConfigured, parseEnv, type AppEnv } from "./env-schema";

let cachedEnv: AppEnv | null = null;

/**
 * Returns validated server environment configuration.
 * Caches after first successful parse in production/development.
 */
export function getEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv;
  }
  const env = parseEnv(process.env);
  cachedEnv = env;
  return env;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}

export { EnvValidationError, isAgentConfigured, parseEnv, type AppEnv };
