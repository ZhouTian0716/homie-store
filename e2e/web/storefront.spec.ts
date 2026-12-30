import { expect, test, type Page } from "@playwright/test";
import type { CategoryNode } from "../../packages/shared/src/schemas/catalogue.js";
import {
  defaultPageSize,
  type ProductList,
  type ProductListInput,
} from "../../packages/shared/src/schemas/product.js";

/** One full page and 5 more. */
const total = defaultPageSize + 5;
const productMediaUrl = "https://product-media.example.com";

const categories: CategoryNode[] = [
  {
    categoryId: "all",
    slug: "all-jewellery",
    name: "All jewellery",
    children: [{ categoryId: "rings", slug: "rings", name: "Rings", children: [] }],
  },
];

/** The first product has a picture, the second one's fails to load, and the rest have none. */
const items = Array.from({ length: total }, (_, index): ProductList["items"][number] => ({
  productId: `product-${index + 1}`,
  slug: `ring-${index + 1}`,
  name: `Ring ${index + 1}`,
  category: { slug: "rings", name: "Rings" },
  image: index < 2 ? { path: ["front.jpg", "broken.jpg"][index]!, description: null } : null,
  attributes: [],
  price:
    index === 2
      ? null
      : { from: { amount: 1999, currency: "AUD" }, source: "base", hasRange: index === 0 },
  variantCount: 1,
  readyStock: index === 0,
  minOrderQty: 1,
  leadTimeDays: 30,
  createdAt: "2026-12-01T00:00:00.000Z",
}));

/** The same products at the Chinese market's price. */
const chineseItems = items.map((item): ProductList["items"][number] => ({
  ...item,
  price: item.price && {
    ...item.price,
    from: { amount: 3303900, currency: "CNY" },
    source: "converted",
  },
}));

/** Stands in for the public API. Returns what the page asked for, with the language and market. */
async function fakeCatalogue(page: Page) {
  const requests: { input: ProductListInput; language?: string; market?: string }[] = [];
  await page.route("**/config.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.homieConfig = ${JSON.stringify({ apiUrl: "http://localhost:3000", productMediaUrl })};`,
    })
  );
  await page.route(`${productMediaUrl}/**`, (route) =>
    route.request().url().endsWith("front.jpg")
      ? route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
        })
      : route.fulfill({ status: 403 })
  );
  await page.route("**/v1/trpc/**", (route) => {
    const url = new URL(route.request().url());
    const inputs = JSON.parse(url.searchParams.get("input") ?? "{}") as Record<string, unknown>;
    // Calls made at the same time arrive as one request: /categories.tree,products.list
    const names = url.pathname.split("/").at(-1)?.split(",") ?? [];
    const json = names.map((name, index) => {
      if (name === "categories.tree") return { result: { data: categories } };
      const input = inputs[index] as ProductListInput;
      const { "accept-language": language, "x-market": market } = route.request().headers();
      requests.push({ input, language, market });
      const onSale = market === "CN" ? chineseItems : items;
      const found = input.filters.metal ? onSale.slice(0, 2) : onSale;
      const data: ProductList = {
        items: found.slice(input.cursor, input.cursor + input.limit),
        total: found.length,
        nextCursor: null,
        facets: [
          { id: "metal", label: "Metal", options: [{ value: "gold", label: "Gold", count: 2 }] },
        ],
      };
      return { result: { data } };
    });
    return route.fulfill({ headers: { "access-control-allow-origin": "*" }, json });
  });
  return requests;
}

test("a visitor opens the storefront from the home page, without signing in", async ({ page }) => {
  await fakeCatalogue(page);
  await page.goto("/en-au");
  await page.getByRole("link", { name: "Explore the storefront" }).click();
  await expect(page).toHaveURL("/en-au/storefront");
  await expect(page.getByRole("article")).toHaveCount(defaultPageSize);
  await expect(page.getByText(`Showing 1–${defaultPageSize} of ${total}`)).toBeVisible();

  const [first, second, third] = [0, 1, 2].map((index) => page.getByRole("article").nth(index));
  await expect(first!).toContainText("From $19.99");
  await expect(first!).toContainText("Ready stock");
  await expect(first!.getByRole("img")).toHaveAttribute("src", `${productMediaUrl}/front.jpg`);
  await expect(second!.getByRole("img")).toHaveAttribute("src", "/product-placeholder.svg");
  await expect(third!).toContainText("Price on request");
  await expect(third!.getByRole("img")).toHaveAttribute("src", "/product-placeholder.svg");
});

test("pages, filters and sorting are kept in the address", async ({ page }) => {
  const requests = await fakeCatalogue(page);
  await page.goto("/en-au/storefront");
  await page.getByRole("button", { name: "Go to page 2" }).click();
  await expect(page.getByRole("article")).toHaveCount(5);
  await expect(page.getByText(`Showing ${defaultPageSize + 1}–${total} of ${total}`)).toBeVisible();

  // A filter goes back to page 1.
  await page.getByRole("checkbox", { name: "Gold (2)" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByRole("navigation", { name: "Pages" })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Price: low to high" }).click();
  await expect(page).toHaveURL("/en-au/storefront?filter=metal%3Agold&sort=priceAsc");

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Gold (2)" })).toBeChecked();
  expect(requests.at(-1)?.input).toMatchObject({
    filters: { metal: ["gold"] },
    sort: "priceAsc",
    cursor: 0,
    limit: defaultPageSize,
  });

  // Another category clears the filters.
  await page.getByRole("button", { name: "Rings" }).click();
  await expect(page).toHaveURL("/en-au/storefront?sort=priceAsc&category=rings");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL("/en-au/storefront?sort=priceAsc");
});

test("switching to Chinese shows prices in yuan", async ({ page }) => {
  const requests = await fakeCatalogue(page);
  await page.goto("/en-au/storefront");
  await expect(page.getByRole("article")).toHaveCount(defaultPageSize);
  await expect(page.getByRole("article").first()).toContainText("$19.99");
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("menuitem", { name: "中文" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "全部商品" })).toBeVisible();
  await expect(page.getByRole("article").first()).toContainText("¥33,039");
  // In development, React mounts twice, so the first request can be sent twice.
  await expect
    .poll(() => [...new Set(requests.map(({ language, market }) => `${language} ${market}`))])
    .toEqual(["en-AU AU", "zh-CN CN"]);
});

test("filters open from a button on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeCatalogue(page);
  await page.goto("/en-au/storefront");
  await expect(page.getByRole("article")).toHaveCount(defaultPageSize);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByRole("checkbox", { name: "Gold (2)" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
});
