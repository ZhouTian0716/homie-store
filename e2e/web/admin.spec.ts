import { expect, test } from "@playwright/test";

test("opens stock items from the sidebar and searches them", async ({ page }) => {
  await page.goto("/admin-portal");
  await expect(page.getByRole("heading", { level: 1, name: "Admin portal" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Stock items" })
    .click();
  await expect(page).toHaveURL("/admin-portal/stock-items");
  await expect(page.getByText("1-25 of 300")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search stock items" }).fill("-0300");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
});

test("filters stock items by several materials", async ({ page }) => {
  await page.goto("/admin-portal/stock-items");
  await page.getByRole("button", { name: "Show/Hide filters" }).click();
  await page.getByRole("columnheader", { name: "Material" }).getByRole("combobox").click();
  await page.getByRole("option", { name: "Platinum" }).click();
  await page.getByRole("option", { name: "925 sterling silver" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("cell", { name: "Platinum" }).first()).toBeVisible();
  await expect(page.getByRole("cell", { name: "925 sterling silver" }).first()).toBeVisible();
  await expect(page.getByRole("cell", { name: "18K gold", exact: true })).toHaveCount(0);
});

test("log out returns to the shop", async ({ page }) => {
  await page.goto("/admin-portal/users");
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await page.getByRole("link", { name: "Log out" }).click();
  await expect(page).toHaveURL("/en-au");
});

test("the sidebar opens from the menu button on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/admin-portal");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Users" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Admin" })).toBeHidden();
});

test("the admin portal is hidden on sites that turn demo pages off", async ({ page }) => {
  await page.route("**/config.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'window.homieConfig = { apiUrl: "https://api.example", demoPage: false };',
    })
  );
  await page.goto("/admin-portal");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
