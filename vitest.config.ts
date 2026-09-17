import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["Source Code/*/test/**/*.test.ts", "Source Code/Web App/src/**/*.test.ts"],
    environment: "node",
    testTimeout: 30_000,
  },
});
