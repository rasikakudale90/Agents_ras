import { isAgentConfigured, parseEnv } from "../src/server/config/env-schema";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch {
    // .env may not exist; parseEnv will report missing required variables.
  }
}

try {
  const env = parseEnv(process.env);
  const agentReady = isAgentConfigured(env);
  console.info(
    JSON.stringify({
      ok: true,
      nodeEnv: env.NODE_ENV,
      timezone: env.APP_TIMEZONE,
      databaseUrlConfigured: true,
      agentConfigured: agentReady,
    }),
  );
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown configuration error";
  console.error(JSON.stringify({ ok: false, error: message }));
  process.exit(1);
}
