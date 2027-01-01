import { expect, test, type Page } from "@playwright/test";
import type { CartPreview, CartPreviewLine } from "../../packages/shared/src/schemas/cart.js";
import { fakeCognito, signIn } from "./fake-cognito.js";

type Cart = Record<string, number>;
const keyOf = (owner: string, market = "AU") => `homie-cart:${owner}:${market}`;

/** Fills a cart the way the site saves it. */
const save = (page: Page, key: string, cart: Cart) =>
  page.evaluate(([key, text]) => localStorage.setItem(key, text), [
    key,
    JSON.stringify({
      version: 1,
      lines: Object.entries(cart).map(([variantId, quantity]) => ({ variantId, quantity })),
    }),
  ] as const);
const cartLink = (page: Page) => page.getByRole("banner").getByRole("link", { name: /^Cart/ });

/** What the API says: everything costs $10. Some IDs stand for a problem. */
function previewCart({ lines }: { lines: { variantId: string; quantity: number }[] }): CartPreview {
  const previewed = lines.map(({ variantId, quantity }): CartPreviewLine => {
    const problems: Record<string, CartPreviewLine["problem"]> = {
      gone: "unavailable",
      sold: "soldOut",
      request: "noPrice",
      few: quantity > 2 ? "tooMany" : null,
    };
    const problem = problems[variantId] ?? null;
    const hasPrice = problem !== "unavailable" && problem !== "noPrice";
    return {
      variantId,
      quantity,
      product:
        problem === "unavailable"
          ? null
          : {
              slug: `ring-${variantId}`,
              name: `Ring ${variantId}`,
              options: "Gold",
              image: null,
              leadTimeDays: 25,
              availability: problem === "soldOut" ? "soldOut" : "inStock",
            },
      unitPrice: hasPrice ? { amount: 1000, currency: "AUD" } : null,
      lineTotal: problem ? null : { amount: 1000 * quantity, currency: "AUD" },
      problem,
      maxQuantity: problem === "tooMany" ? 2 : null,
    };
  });
  const amount = previewed.reduce((sum, { lineTotal }) => sum + (lineTotal?.amount ?? 0), 0);
  return { lines: previewed, subtotal: { amount, currency: "AUD" } };
}

/** In development React mounts a page twice, which sends the same call twice in one request. */
const previewUrl = /\/v1\/trpc\/cart\.preview[,?]/;
const fakePreview = (page: Page) =>
  page.route(previewUrl, (route) => {
    const input = new URL(route.request().url()).searchParams.get("input") ?? "{}";
    const calls = JSON.parse(input) as Record<string, Parameters<typeof previewCart>[0]>;
    return route.fulfill({
      headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
      json: Object.values(calls).map((call) => ({ result: { data: previewCart(call) } })),
    });
  });

/** Opens the cart page with these pieces in a guest's cart. */
async function openCart(page: Page, cart: Cart) {
  await page.goto("/en-au");
  await save(page, keyOf("guest"), cart);
  await page.goto("/en-au/cart");
  return {
    lines: page.getByRole("list", { name: "Your cart" }).getByRole("listitem"),
    total: page.getByRole("region", { name: "Cart total" }),
  };
}

test.beforeEach(async ({ page }) => {
  await fakeCognito(page);
  await fakePreview(page);
});

test("the header counts the pieces, also after a reload", async ({ page }) => {
  await page.goto("/en-au");
  await expect(cartLink(page)).toHaveAccessibleName("Cart");
  await save(page, keyOf("guest"), { a: 2, b: 1 });
  await page.reload();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (3)");
  await expect(cartLink(page).getByText("3", { exact: true })).toBeVisible();

  await cartLink(page).click();
  await expect(page).toHaveURL("/en-au/cart");
  await expect(page.getByRole("region", { name: "Cart total" })).toContainText("$30");
});

test("a broken saved cart is an empty cart", async ({ page }) => {
  await page.goto("/en-au");
  await page.evaluate((key) => localStorage.setItem(key, "{oops"), keyOf("guest"));
  await page.goto("/en-au/cart");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await page.getByRole("link", { name: "Browse all pieces" }).click();
  await expect(page).toHaveURL("/en-au/storefront");
});

test("follows changes in another tab", async ({ page, context }) => {
  await page.goto("/en-au");
  await expect(cartLink(page)).toBeVisible();
  const other = await context.newPage();
  await fakeCognito(other);
  await other.goto("/en-au");
  await save(other, keyOf("guest"), { a: 4 });
  await expect(cartLink(page)).toHaveAccessibleName("Cart (4)");
  await other.evaluate(() => localStorage.clear());
  await expect(cartLink(page)).toHaveAccessibleName("Cart");
});

test("each market has its own cart", async ({ page }) => {
  await page.goto("/en-au");
  await save(page, keyOf("guest"), { a: 2 });
  await page.reload();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (2)");
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("menuitem", { name: "中文" }).click();
  await expect(page.getByRole("link", { name: "购物车", exact: true })).toBeVisible();
  await page.goBack();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (2)");
});

test("a guest's cart moves to the account, and stays there after logging out", async ({ page }) => {
  await page.goto("/en-au/account");
  await save(page, keyOf("guest"), { a: 2 });
  await save(page, keyOf("user-1"), { a: 1, b: 3 });
  await save(page, keyOf("someone-else"), { c: 9 });
  await page.reload();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (2)");

  await signIn(page);
  await expect(cartLink(page)).toHaveAccessibleName("Cart (5)");
  await page.reload();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (5)");

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(cartLink(page)).toHaveAccessibleName("Cart");
  await signIn(page);
  await expect(cartLink(page)).toHaveAccessibleName("Cart (5)");
});

test.describe("the cart page", () => {
  test("changes, removes and brings back a line", async ({ page }) => {
    const { lines, total } = await openCart(page, { a: 1, b: 2, c: 1 });
    await expect(total.getByRole("status")).toHaveText("$40");
    await page
      .getByRole("group", { name: "Quantity of Ring a, Gold" })
      .getByRole("button", { name: "One more" })
      .click();
    await expect(total.getByRole("status")).toHaveText("$50");

    await page.getByRole("button", { name: "Remove Ring b, Gold" }).click();
    await expect(lines).toHaveCount(2);
    await expect(total.getByRole("status")).toHaveText("$30");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(lines).toHaveCount(3);
    await expect(lines.nth(1)).toContainText("Ring b");
    await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
    await page.reload();
    await expect(lines.nth(1)).toContainText("Ring b");
    await expect(total.getByRole("status")).toHaveText("$50");
  });

  test("the last line can be brought back too", async ({ page }) => {
    const { lines } = await openCart(page, { a: 1 });
    await page.getByRole("button", { name: "Remove Ring a, Gold" }).click();
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(lines).toHaveCount(1);
  });

  test("explains every problem, and checkout waits until they are solved", async ({ page }) => {
    const cart = { a: 1, few: 5, sold: 1, gone: 1, request: 1 };
    const { lines, total } = await openCart(page, cart);
    await expect(lines.nth(1)).toContainText("You can buy up to 2");
    await expect(lines.nth(2)).toContainText("Sold out");
    await expect(lines.nth(3)).toContainText("No longer available");
    await expect(lines.nth(4)).toContainText("Price on request");
    await expect(total.getByRole("status")).toHaveText("$10");
    await expect(total.getByRole("button", { name: "Checkout" })).toBeDisabled();
    await expect(total).toContainText("Change or remove the pieces marked in red first.");

    await page.getByRole("button", { name: "Change to 2" }).click();
    for (const name of ["Ring sold, Gold", "No longer available", "Ring request, Gold"]) {
      await page.getByRole("button", { name: `Remove ${name}` }).click();
    }
    await expect(total.getByRole("status")).toHaveText("$30");
    await expect(total.getByRole("link", { name: "Sign in to check out" })).toBeVisible();
  });

  test("keeps the cart if the prices cannot be loaded, and can try again", async ({ page }) => {
    await page.route(previewUrl, (route) => route.abort());
    const { lines } = await openCart(page, { a: 2 });
    await expect(page.getByText("Your cart is still saved.")).toBeVisible({ timeout: 12_000 });
    await expect(cartLink(page)).toHaveAccessibleName("Cart (2)");
    await fakePreview(page);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(lines).toHaveCount(1);
  });

  test("a guest signs in and comes back to the same cart", async ({ page }) => {
    const { lines, total } = await openCart(page, { a: 2 });
    await total.getByRole("link", { name: "Sign in to check out" }).click();
    await signIn(page);
    await expect(page).toHaveURL("/en-au/cart");
    await expect(lines).toHaveCount(1);
    await expect(total.getByRole("button", { name: "Checkout" })).toBeDisabled();
    await expect(total).toContainText("Checkout is not open yet.");
  });

  test("an empty cart points to the cart of another market", async ({ page }) => {
    await page.goto("/en-au");
    await save(page, keyOf("guest", "CN"), { a: 2 });
    await page.goto("/en-au/cart");
    await page.getByRole("link", { name: "Pieces in your China cart: 2" }).click();
    await expect(page).toHaveURL("/zh-cn/cart");
    await expect(page.getByRole("list", { name: "购物车" })).toBeVisible();
  });
});

test("admins have no cart, and a guest's cart is left alone", async ({ page }) => {
  await fakeCognito(page, { isAdmin: true });
  await page.goto("/en-au/account");
  await save(page, keyOf("guest"), { a: 2 });
  await page.reload();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (2)");
  await signIn(page);
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await expect(cartLink(page)).toHaveCount(0);

  await page.goto("/en-au/cart");
  await expect(page.getByText("Admin accounts cannot buy.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Your cart" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Cart total" })).toHaveCount(0);

  await page.goto("/en-au/account");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(cartLink(page)).toHaveAccessibleName("Cart (2)");
});
