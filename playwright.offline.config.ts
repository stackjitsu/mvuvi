import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "offline.spec.ts",
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report/offline" }],
  ],
  outputDir: "test-results/offline",
  use: {
    baseURL: "http://127.0.0.1:3108",
    serviceWorkers: "allow",
    timezoneId: "Africa/Nairobi",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    { name: "offline-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "offline-mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node tests/browser/offline-server.mjs",
    url: "http://127.0.0.1:3108/offline",
    reuseExistingServer: false,
    timeout: 360_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 15_000 },
  },
});
