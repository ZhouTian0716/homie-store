import { expect, test } from "@playwright/test";

const englishTitle = "Jewellery from Guangdong's finest workshops";
const chineseTitle = "源自广东顶尖工坊的珠宝";

test("shows the English home page at /en-au", async ({ page }) => {
  await page.goto("/en-au");
  await expect(page.getByRole("heading", { level: 1, name: englishTitle })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en-AU");
});

test("shows the Chinese home page at /zh-cn", async ({ page }) => {
  await page.goto("/zh-cn");
  await expect(page.getByRole("heading", { level: 1, name: chineseTitle })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
});

test("redirects / to English for an English browser", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/en-au");
});

test.describe("with a Chinese browser", () => {
  test.use({ locale: "zh-CN" });

  test("redirects / to Chinese", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/zh-cn");
  });
});

test("keeps the page path when the language is missing", async ({ page }) => {
  await page.goto("/rings");
  await expect(page).toHaveURL("/en-au/rings");
});

test("shows a not-found page for unknown paths", async ({ page }) => {
  await page.goto("/en-au/no-such-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("switching language keeps the page and is remembered", async ({ page }) => {
  await page.goto("/en-au/demo");
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("menuitem", { name: "中文" }).click();
  await expect(page).toHaveURL("/zh-cn/demo");
  await expect(page.getByRole("heading", { level: 1, name: "API 演示" })).toBeVisible();

  await page.goto("/");
  await expect(page).toHaveURL("/zh-cn");
});
