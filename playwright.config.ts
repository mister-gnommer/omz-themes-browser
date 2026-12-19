import { defineConfig } from "@playwright/test";

const mount = "/gallery/test/";
const baseURL = "http://127.0.0.1:4173" + mount;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "tmp/playwright",
  use: { baseURL, reducedMotion: "reduce" },
  webServer: {
    command: "node scripts/site-serve.ts",
    env: { PORT: "4173", SITE_MOUNT: mount },
    url: baseURL,
  },
});
