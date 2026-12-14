import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    include: ["packages/iqons/test/**/*.test.{ts,tsx}", "apps/browser/test/**/*.test.{ts,tsx}", "scripts/test/**/*.test.mjs"],
  },
});
