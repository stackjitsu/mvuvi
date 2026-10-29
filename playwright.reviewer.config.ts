import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "reviewer.spec.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  outputDir: "test-results/reviewer",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:3110",
    serviceWorkers: "block",
    timezoneId: "Africa/Nairobi",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/browser/reviewer-server.mjs",
    url: "http://127.0.0.1:3110/__review_fixture__",
    reuseExistingServer: false,
    timeout: 120_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
  },
});
