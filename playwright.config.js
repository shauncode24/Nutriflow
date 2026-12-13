import { defineConfig } from "@playwright/test";
import { PORT } from "./e2e/global-setup.js";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.js",
  // Pages load icons and photos from other sites, which can be slow.
  timeout: 180000,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL || `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
});
