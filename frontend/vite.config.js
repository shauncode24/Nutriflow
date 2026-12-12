import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const rootDir = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig(({ mode }) => {
  // PORT is only used here, to point the dev proxy at the API. It is not exposed to the browser.
  const apiPort = loadEnv(mode, rootDir, "PORT").PORT || 5000;

  return {
    envDir: rootDir,
    plugins: [react()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: { "/api": `http://localhost:${apiPort}` },
    },
    build: { outDir: "dist" },
  };
});
