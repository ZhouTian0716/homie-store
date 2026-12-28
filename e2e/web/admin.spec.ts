import { expect, test } from "@playwright/test";
import { fakeCognito, signIn } from "./fake-cognito.js";

const admin = { isAdmin: true };

test.beforeEach(async ({ page }) => {
  await fakeCognito(page, { ...admin });
});

test("opens products from the sidebar and searches them", async ({ page }) => {
  await page.goto("/admin-portal");
  await signIn(page, admin);
  await expect(page.getByRole("heading", { level: 1, name: "Admin portal" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Products" })
    .click();
  await expect(page).toHaveURL("/admin-portal/products");
  await expect(page.getByText("1-3 of 3")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search products" }).fill("necklace");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
});

test("shows a product's variants, and finds products by SKU", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  const ring = page.getByRole("row", { name: /Test Solitaire Ring/ });
  await expect(ring).toContainText("$1,299");
  await expect(ring).toContainText("¥6,009");

  await ring.getByRole("button", { name: "Expand" }).click();
  const variants = page.getByRole("table", { name: "Variants of Test Solitaire Ring" });
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-7/ })).toContainText("Ready stock");
  await page.getByRole("searchbox", { name: "Search variants" }).fill("RNG-TEST-PT-7");
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-6/ })).toHaveCount(0);
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-7/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search products" }).fill("BRC-TEST-SS");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
  await expect(page.getByRole("row", { name: /Test Cuff/ })).toContainText("On request");
});

test("filters products by several categories", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await page.getByRole("button", { name: "Show/Hide filters" }).click();
  await page.getByRole("columnheader", { name: "Category" }).getByRole("combobox").click();
  await page.getByRole("option", { name: "Rings" }).click();
  await page.getByRole("option", { name: "Bracelets" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("cell", { name: "Rings", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Bracelets", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Necklaces", exact: true })).toHaveCount(0);
});

test("lists users with their picture and type", async ({ page }) => {
  // Any image will do as Jam's picture.
  await page.route("**/users/user-1/profile/picture.jpg", async (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
    })
  );
  await page.goto("/admin-portal/users");
  await signIn(page, admin);

  const jam = page.getByRole("row", { name: /jam@example.com/ });
  await expect(jam.getByRole("img", { name: "Jam Lee" })).toBeVisible();
  await expect(jam.getByText("Admin", { exact: true })).toBeVisible();
  const sam = page.getByRole("row", { name: /sam@example.com/ });
  await expect(sam.getByText("S", { exact: true })).toBeVisible();
  await expect(sam.getByText("Customer", { exact: true })).toBeVisible();
  await expect(jam.getByText(/27 Dec 2026/)).toBeVisible(); // last active

  await page.getByRole("searchbox", { name: "Search users" }).fill("customer");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
});

test("refresh loads the latest rows and keeps the search", async ({ page }) => {
  await page.goto("/admin-portal/users");
  await signIn(page, admin);
  await page.getByRole("searchbox", { name: "Search users" }).fill("example.com");
  await expect(page.getByText("1-2 of 2")).toBeVisible();

  // Meanwhile, both users are deleted.
  await page.route("**/v1/trpc/admin.users.list*", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: [{ result: { data: [] } }],
    })
  );
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("jam@example.com")).toHaveCount(0);
  await expect(page.getByRole("searchbox", { name: "Search users" })).toHaveValue("example.com");
});

test("log out ends the session", async ({ page }) => {
  await page.goto("/admin-portal/users");
  await signIn(page, admin);
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/en-au");
  await page.goto("/admin-portal");
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});

test("the sidebar opens from the menu button on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/admin-portal");
  await signIn(page, admin);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Users" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Admin" })).toBeHidden();
});
