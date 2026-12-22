import { defineConfig } from "vitest/config";

export default defineConfig({
  // The test files share one database, and some count the rows in it.
  test: { globalSetup: ["./test/helpers/testDatabase.js"], fileParallelism: false, hookTimeout: 60000, testTimeout: 30000 },
});
