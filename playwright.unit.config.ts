import { defineConfig } from "@playwright/test";

/** `pnpm test:unit`: logic, API and CDK tests. No browser and no servers. */
export default defineConfig({
  testDir: ".",
  testMatch: ["packages/**/*.test.ts", "apps/**/*.test.ts", "infra/test/**/*.test.ts"],
  outputDir: "test-results/unit",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
});
