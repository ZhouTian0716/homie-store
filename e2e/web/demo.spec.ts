import { expect, test } from "@playwright/test";

test("loads data over tRPC and axios", async ({ page }) => {
  await page.goto("/en-au/demo");
  await expect(page.getByText("demo-data: 123")).toHaveCount(2);
  await expect(page.getByRole("note")).toContainText("Preview site");
});

test("only sends input that passes the shared schema", async ({ page }) => {
  const quoteRequests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("demo.quote")) {
      quoteRequests.push(request.url());
    }
  });
  await page.goto("/en-au/demo");

  await page.getByLabel("Quantity").fill("0");
  await page.getByRole("button", { name: "Get quote" }).click();
  await expect(page.getByText("Enter a whole number from 1 to 100")).toBeVisible();
  expect(quoteRequests).toHaveLength(0);

  await page.getByLabel("Quantity").fill("2");
  await page.getByRole("button", { name: "Get quote" }).click();
  await expect(page.getByText("2 items cost 246")).toBeVisible();
  expect(quoteRequests).toHaveLength(1);
});

test("tells the user when the API fails", async ({ page }) => {
  await page.route("**/v1/trpc/demo.quote*", (route) => route.abort());
  await page.goto("/en-au/demo");
  await page.getByRole("button", { name: "Get quote" }).click();
  await expect(page.getByText("Could not get a quote. Please try again.")).toBeVisible();
});

test("the demo page and notice are hidden on sites that turn them off", async ({ page }) => {
  await page.route("**/config.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'window.homieConfig = { apiUrl: "https://api.example", demoPage: false, demoNotice: false };',
    })
  );
  await page.goto("/en-au/demo");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("note")).toHaveCount(0);
});
