import { readFileSync } from "fs";
import { spawnSync } from "child_process";
import { resolve } from "path";
import { Pool } from "pg";

function readDatabaseUrlFromEnv() {
  const envPath = resolve(process.cwd(), ".env");
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (key === "DATABASE_URL") {
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      return val;
    }
  }
  throw new Error("DATABASE_URL not found in .env");
}

async function main() {
  const baseUrl = new URL(readDatabaseUrlFromEnv());
  const testDbName = "agentic_todo_test";

  const adminUrl = new URL(baseUrl.toString());
  adminUrl.pathname = "/postgres";

  const pool = new Pool({ connectionString: adminUrl.toString() });
  try {
    const res = await pool.query("SELECT 1 FROM pg_database WHERE datname = $1", [testDbName]);
    if (res.rowCount === 0) {
      await pool.query(`CREATE DATABASE ${testDbName}`);
      console.log(`Created test database: ${testDbName}`);
    } else {
      console.log(`Using existing test database: ${testDbName}`);
    }
  } finally {
    await pool.end();
  }

  const testUrl = new URL(baseUrl.toString());
  testUrl.pathname = `/${testDbName}`;

  const result = spawnSync(
    process.execPath,
    [
      resolve(process.cwd(), "node_modules/vitest/vitest.mjs"),
      "run",
      "--no-file-parallelism",
      "tests/integration/repositories/",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        TEST_DATABASE_URL: testUrl.toString(),
      },
    },
  );

  process.exit(result.status ?? 1);
}

main().catch((err) => {
  console.error("Failed to run DB integration tests:", err instanceof Error ? err.message : "Error");
  process.exit(1);
});
