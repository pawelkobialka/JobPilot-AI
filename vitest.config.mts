import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` rzuca błąd poza środowiskiem React Server — w testach zastępujemy go pustym modułem.
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    testTimeout: 20_000,
    env: {
      DATABASE_URL: "file:./prisma/test.db",
      BETTER_AUTH_SECRET: "test-secret-only-for-automated-tests-0123456789",
      BETTER_AUTH_URL: "http://localhost:3000",
      GEMINI_API_KEY: "",
    },
  },
});
