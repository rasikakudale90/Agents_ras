import { resolve } from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 15000,
    include: [
      "tests/unit/**/*.test.ts",
      "tests/integration/**/*.test.ts",
      "tests/agent/**/*.test.ts",
      "tests/evaluations/**/*.test.ts",
    ],
    exclude: ["node_modules", ".next", "tests/e2e/**"],
    clearMocks: true,
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "server-only": resolve(__dirname, "./tests/helpers/server-only-stub.ts"),
    },
  },
});
