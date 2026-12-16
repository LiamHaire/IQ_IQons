import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (file: string) => fileURLToPath(new URL(`./packages/iqons/src/${file}`, import.meta.url));

export default defineConfig({
  esbuild: { jsx: "automatic" },
  // Tests run against the generated source, not a possibly stale packages/iqons/dist.
  resolve: {
    alias: [
      { find: /^@iq\/iqons\/animated$/, replacement: src("animated.ts") },
      { find: /^@iq\/iqons\/buttons$/, replacement: src("buttons.ts") },
      { find: /^@iq\/iqons$/, replacement: src("index.ts") },
    ],
  },
  test: {
    environment: "jsdom",
    include: ["packages/iqons/test/**/*.test.{ts,tsx}", "apps/browser/test/**/*.test.{ts,tsx}", "scripts/test/**/*.test.mjs"],
  },
});
