import { defineConfig, devices } from "@playwright/test";
import { DEMO_STEP_MS } from "./e2e/timing";

const PORT = 3000;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command: "npm run build && npm run start:standalone",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      DEMO_MODE: "true",
      // Fast demo clock and poll interval; NEXT_PUBLIC_* is inlined at build, so it must be set
      // in this env (inherited by the build command) as well.
      DEMO_STEP_MS: String(DEMO_STEP_MS),
      NEXT_PUBLIC_SEARCH_POLL_MS: "250",
      PORT: String(PORT),
      BIND_HOST: "0.0.0.0",
    },
  },
});
