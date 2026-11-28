import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the Docker Compose stack (`docker compose up`), not a dev
 * server started here: the meeting needs the real backend, Postgres and its NOTIFY fan-out.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // Keep a trace only when a test fails: the brief asks for one failure artifact.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
