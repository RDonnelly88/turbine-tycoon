import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Unit tests cover the company, its markets and the practice questions in lib/.
export default defineConfig({
  resolve: {
    // The same `@/` root the app uses, so a test imports a module by the path
    // its callers use rather than by counting directories back out of tests/.
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
