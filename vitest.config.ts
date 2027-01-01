import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Unit tests are of the rules and the marking in lib/, and of the year of puzzles.
// No DOM needed; these are plain functions.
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
