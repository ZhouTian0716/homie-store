import { defineConfig, devices } from "@playwright/test";

const ci = Boolean(process.env.CI);

/** `pnpm test:e2e`: the real web app and API. Starts both, or reuses a running `pnpm dev`. */
export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results/e2e",
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // Vite compiles pages on first use, so the first load on a cold or busy machine is slow.
  expect: { timeout: 10_000 },
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "api", testDir: "e2e/api", use: { baseURL: "http://localhost:3000" } },
    {
      name: "web",
      testDir: "e2e/web",
      use: { ...devices["Desktop Chrome"], locale: "en-AU", baseURL: "http://localhost:5173" },
    },
  ],
  webServer: [
    {
      command: "node_modules/.bin/tsx src/local.ts",
      cwd: "apps/api",
      url: "http://localhost:3000/v1/health",
      reuseExistingServer: !ci,
    },
    {
      command: "node_modules/.bin/vite",
      cwd: "apps/web",
      url: "http://localhost:5173",
      reuseExistingServer: !ci,
    },
  ],
});
