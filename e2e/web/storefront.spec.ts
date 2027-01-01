import { expect, test, type Page } from "@playwright/test";
import type { CartPreview, CartPreviewLine } from "../../packages/shared/src/schemas/cart.js";
import type { CategoryNode } from "../../packages/shared/src/schemas/catalogue.js";
import {
  defaultPageSize,
  type ProductDetail,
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

const variant = (
  metal: string,
  ringSize: string,
  changes: Partial<ProductDetail["variants"][number]>
): ProductDetail["variants"][number] => ({
  variantId: `${metal}-${ringSize}`,
  sku: `RING-${metal}-${ringSize}`.toUpperCase(),
  options: { metal, ringSize },
  price: { amount: 1999, currency: "AUD" },
  availability: "fewLeft",
  weightGrams: 2.5,
  media: [],
  ...changes,
});

/** Platinum only comes in size 7. */
const productDetail: ProductDetail = {
  productId: "product-1",
  slug: "ring-1",
  name: "Ring 1",
  description: "A simple ring",
  category: { slug: "rings", name: "Rings" },
  attributes: [{ id: "style", label: "Style", value: "Band" }],
  media: [
    { type: "image", path: "side/front.jpg", description: "Side view", isCover: false },
    { type: "image", path: "front.jpg", description: "Front view", isCover: true },
    { type: "video", path: "worn.mp4", description: "Worn", isCover: false },
  ],
  options: [
    {
      id: "metal",
      label: "Metal",
      choices: [
        { value: "gold", label: "Gold" },
        { value: "platinum", label: "Platinum" },
      ],
    },
    {
      id: "ringSize",
      label: "Ring size",
      choices: [
        { value: "6", label: "US 6" },
        { value: "7", label: "US 7" },
      ],
    },
  ],
  variants: [
    variant("gold", "6", { availability: "soldOut" }),
    variant("gold", "7", {}),
    variant("platinum", "7", {
      price: null,
      availability: "madeToOrder",
      media: [
        { type: "image", path: "platinum/front.jpg", description: "In platinum", isCover: true },
      ],
    }),
  ],
  minOrderQty: 30,
  customOptions: ["logo", "engraving"],
  leadTimeDays: 25,
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Made by hand in Panyu" }] }],
  },
};

/** The same product, but platinum has a price. */
const allPriced: ProductDetail = {
  ...productDetail,
  variants: productDetail.variants.map((item) => ({
    ...item,
    price: item.price ?? { amount: 1000, currency: "AUD" },
  })),
};

/** What the API says about a cart. There are only 2 left of gold in size 7. */
function previewCart({ lines }: { lines: { variantId: string; quantity: number }[] }): CartPreview {
  const previewed = lines.map(({ variantId, quantity }): CartPreviewLine => {
    const price = allPriced.variants.find((item) => item.variantId === variantId)?.price;
    const tooMany = variantId === "gold-7" && quantity > 2;
    return {
      variantId,
      quantity,
      product: {
        slug: productDetail.slug,
        name: productDetail.name,
        options: variantId === "gold-7" ? "Gold · US 7" : "Platinum · US 7",
        image: null,
        leadTimeDays: 25,
        availability: "fewLeft",
      },
      unitPrice: price ?? null,
      lineTotal: price && !tooMany ? { ...price, amount: price.amount * quantity } : null,
      problem: tooMany ? "tooMany" : null,
      maxQuantity: tooMany ? 2 : null,
    };
  });
  const amount = previewed.reduce((sum, { lineTotal }) => sum + (lineTotal?.amount ?? 0), 0);
  return { lines: previewed, subtotal: { amount, currency: "AUD" } };
}

/** Stands in for the public API. Returns what the page asked for, with the language and market. */
async function fakeCatalogue(page: Page, { hasCart = true, product = productDetail } = {}) {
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
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2000"/>',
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
      if (name === "stores.get") {
        return { result: { data: { buyingOptions: { cart: hasCart } } } };
      }
      if (name === "cart.preview") {
        return {
          result: { data: previewCart(inputs[index] as Parameters<typeof previewCart>[0]) },
        };
      }
      if (name === "products.bySlug") {
        const { slug } = inputs[index] as { slug: string };
        if (slug === product.slug) return { result: { data: product } };
        const data = { code: "NOT_FOUND", httpStatus: 404 };
        return { error: { message: "Unknown product", code: -32004, data } };
      }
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

test.describe("product page", () => {
  test("opens from its card, and shows one picture at a time from the cover", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/en-au/storefront");
    await page.getByRole("link", { name: "Ring 1", exact: true }).click();
    await expect(page).toHaveURL("/en-au/storefront/ring-1");
    await expect(page.getByRole("heading", { level: 1, name: "Ring 1" })).toBeVisible();

    const gallery = page.getByRole("region", { name: "Pictures and videos" });
    await expect(gallery.getByRole("img", { name: "Front view" })).toBeVisible();
    await expect(gallery.getByText("2 / 4")).toBeVisible();
    await gallery.getByRole("button", { name: "Next picture" }).click();
    await expect(gallery.getByLabel("Worn")).toBeVisible();
    await gallery.getByRole("button", { name: "Next picture" }).click();
    await expect(gallery.getByRole("img", { name: "In platinum" })).toBeVisible();
    await gallery.getByRole("button", { name: "Next picture" }).click();
    await expect(gallery.getByRole("img", { name: "Side view" })).toBeVisible();
    await gallery.getByRole("button", { name: "Previous picture" }).click();
    await expect(gallery.getByText("4 / 4")).toBeVisible();
    await gallery.getByRole("button", { name: "Show picture 2" }).click();
    await expect(gallery.getByRole("img", { name: "Front view" })).toBeVisible();

    await expect(page.getByText("Made by hand in Panyu")).toBeVisible();
    await page.getByRole("link", { name: "Rings", exact: true }).click();
    await expect(page).toHaveURL("/en-au/storefront?category=rings");
  });

  test("the large picture zooms in on hover", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/en-au/storefront/ring-1");
    const gallery = page.getByRole("region", { name: "Pictures and videos" });
    const zoomed = gallery.locator(".iiz__zoom-img--visible");
    const frame = (await gallery.getByRole("img", { name: "Front view" }).boundingBox())!;
    await page.mouse.move(frame.x + 100, frame.y + 100);
    await expect(zoomed).toBeVisible();
    expect((await zoomed.boundingBox())!.width).toBeCloseTo(frame.width * 2.5, -1);

    // The arrows still work, and leaving the picture zooms out.
    await gallery.getByRole("button", { name: "Previous picture" }).click();
    await expect(gallery.getByRole("img", { name: "Side view" })).toBeVisible();
    await expect(zoomed).toHaveCount(0);
  });

  test.describe("on a phone", () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

    test("a tap zooms in full screen, and the close button goes back", async ({ page }) => {
      await fakeCatalogue(page);
      await page.goto("/en-au/storefront/ring-1");
      const picture = page.getByRole("img", { name: "Front view" });
      await expect(picture).toBeVisible();
      const { x, y } = (await picture.boundingBox())!;
      await page.touchscreen.tap(x + 150, y + 150);
      const zoomed = page.locator(".iiz__zoom-portal .iiz__zoom-img--visible");
      await expect(zoomed).toBeVisible();
      expect((await zoomed.boundingBox())!.height).toBeGreaterThanOrEqual(844);
      await page.getByRole("button", { name: "Zoom Out" }).tap();
      await expect(zoomed).toHaveCount(0);
      await expect(picture).toBeVisible();
    });
  });

  test("choosing a variant shows its picture, but not the other way round", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/en-au/storefront/ring-1");
    const gallery = page.getByRole("region", { name: "Pictures and videos" });
    const position = gallery.getByRole("status");
    const gold = page.getByRole("button", { name: "Gold", exact: true });
    await expect(position).toHaveText("2 / 4"); // gold has no picture, so the product's cover

    await gallery.getByRole("button", { name: "Show picture 4" }).click();
    await expect(position).toHaveText("4 / 4 – Platinum · US 7");
    await expect(gold).toHaveAttribute("aria-pressed", "true");

    await gallery.getByRole("button", { name: "Show picture 1" }).click();
    await page.getByRole("button", { name: "Platinum", exact: true }).click();
    await expect(position).toHaveText("4 / 4 – Platinum · US 7");
    await gold.click();
    await expect(position).toHaveText("2 / 4");
  });

  test("the price follows the variant and quantity, up to the limit", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/en-au/storefront/ring-1");
    const summary = page.getByRole("region", { name: "Price summary" });
    const quantity = page.getByRole("textbox", { name: "Quantity" });
    const more = page.getByRole("button", { name: "One more" });

    // Opens with the first variant that can be bought.
    await expect(page.getByRole("button", { name: "US 7" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(summary).toContainText("Gold · US 7");
    await more.click();
    await expect(summary.getByRole("status")).toHaveText("$39.98");
    await quantity.fill("50");
    await expect(quantity).toHaveValue("10");
    await expect(more).toBeDisabled();
    await expect(summary.getByRole("status")).toHaveText("$199.90");
    await quantity.fill("");
    await quantity.blur();
    await expect(quantity).toHaveValue("10");

    await page.getByRole("button", { name: "US 6 (Sold out)" }).click();
    await expect(summary.getByRole("status")).toHaveText("Sold out");
    await expect(quantity).toHaveCount(0);

    // There is no platinum in size 6, so the size changes too.
    await page.getByRole("button", { name: "Platinum", exact: true }).click();
    await expect(summary).toContainText("Platinum · US 7");
    await expect(summary.getByRole("status")).toHaveText("Price on request");
    await expect(page.getByRole("img", { name: "In platinum" })).toBeVisible();
    await quantity.fill("50");
    await expect(quantity).toHaveValue("10");
    await expect(summary.getByRole("button", { name: "Add to cart" })).toBeDisabled();

    const table = page.getByRole("table", { name: "All options" });
    await expect(table.getByRole("row", { name: "Gold · US 7" })).toContainText("Only a few left");
    await expect(table.getByRole("row", { name: "Platinum" })).toContainText("about 25 days");
  });

  test("several variants can be chosen, each with its own quantity", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/en-au/storefront/ring-1");
    const summary = page.getByRole("region", { name: "Price summary" });
    const lines = summary.getByRole("listitem");
    const total = summary.getByRole("status");
    const quantity = page.getByRole("textbox", { name: "Quantity" });
    const addAnother = page.getByRole("button", { name: "Add another option" });
    await expect(summary).toContainText("Taxes, including any GST");
    await expect(summary).toContainText("Not included, shown before you pay");

    await quantity.fill("2");
    await addAnother.click();
    await expect(lines).toHaveCount(2);
    await expect(lines.nth(0)).toContainText("$19.99 × 2");
    await expect(lines.nth(1)).toContainText("Platinum · US 7");
    await expect(quantity).toHaveValue("1");
    await expect(total).toHaveText("$39.98 + price on request");
    await expect(addAnother).toBeDisabled(); // the only one left is sold out

    // Passing a chosen variant on the way to another one does not lose it.
    await page.getByRole("button", { name: "Gold", exact: true }).click();
    await expect(lines).toHaveCount(1);
    await page.getByRole("button", { name: "US 6 (Sold out)" }).click();
    await expect(lines).toHaveCount(2);
    await expect(total).toHaveText("$39.98");
    await page.getByRole("button", { name: "Platinum", exact: true }).click();
    await expect(lines).toHaveCount(2);

    await summary.getByRole("button", { name: "Change Gold · US 7" }).click();
    await expect(quantity).toHaveValue("2");
    await quantity.fill("3");
    await expect(total).toHaveText("$59.97 + price on request");
    await summary.getByRole("button", { name: "Remove Gold · US 7" }).click();
    await expect(lines).toHaveCount(1);
    await expect(total).toHaveText("Price on request");
    await expect(page.getByRole("button", { name: "Platinum", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  test.describe("adding to the cart", () => {
    const openRing = async (page: Page, options?: Parameters<typeof fakeCatalogue>[1]) => {
      await fakeCatalogue(page, options);
      await page.goto("/en-au/storefront/ring-1");
      return {
        add: page.getByRole("button", { name: "Add to cart" }),
        panel: page.getByRole("dialog"),
        cart: page.getByRole("banner").getByRole("link", { name: /^Cart/ }),
        quantity: page.getByRole("textbox", { name: "Quantity" }),
      };
    };

    test("adds every chosen variant and shows them beside the page", async ({ page }) => {
      const { add, panel, cart, quantity } = await openRing(page, {
        product: allPriced,
      });
      await quantity.fill("2");
      await page.getByRole("button", { name: "Add another option" }).click();
      await add.click();
      await expect(panel.getByRole("heading", { name: "Added to your cart" })).toBeVisible();
      await expect(panel).toContainText("Gold · US 7");
      await expect(panel).toContainText("$19.99 × 2");
      await expect(panel).toContainText("Platinum · US 7");
      await expect(panel.getByRole("status")).toHaveText("$49.98");

      await panel.getByRole("button", { name: "Keep shopping" }).click();
      await expect(panel).toHaveCount(0);
      await expect(page).toHaveURL("/en-au/storefront/ring-1");
      await expect(cart).toHaveAccessibleName("Cart (3)");
      await page.reload();
      await expect(cart).toHaveAccessibleName("Cart (3)");

      await add.click();
      await panel.getByRole("link", { name: "View cart" }).click();
      await expect(page).toHaveURL("/en-au/cart");
    });

    test("says if there are not enough, and can lower the quantity", async ({ page }) => {
      const { add, panel, cart, quantity } = await openRing(page);
      await quantity.fill("5");
      await add.click();
      await expect(panel).toContainText("You can buy up to 2");
      await expect(panel.getByRole("status")).toHaveText("$0");
      await panel.getByRole("button", { name: "Change to 2" }).click();
      await expect(panel.getByRole("status")).toHaveText("$39.98");
      await expect(panel).not.toContainText("You can buy up to");
      await panel.getByRole("button", { name: "Close" }).click();
      await expect(cart).toHaveAccessibleName("Cart (2)");
    });

    test("says if the limit keeps something out", async ({ page }) => {
      const { add, panel, cart, quantity } = await openRing(page);
      await quantity.fill("6");
      await add.click();
      await panel.getByRole("button", { name: "Keep shopping" }).click();
      await add.click();
      await expect(panel).toContainText("you can buy up to 10 of one piece");
      await panel.getByRole("button", { name: "Keep shopping" }).click();
      await expect(cart).toHaveAccessibleName("Cart (10)");
    });

    test("leaves out what has no price, and says so", async ({ page }) => {
      const { add } = await openRing(page);
      await expect(add).toBeEnabled();
      await page.getByRole("button", { name: "Platinum", exact: true }).click();
      await expect(add).toBeDisabled();
      await expect(page.getByText("Pieces without a price cannot be added")).toBeVisible();
      await page.getByRole("button", { name: "US 6 (Sold out)" }).click();
      await expect(add).toBeDisabled();
    });

    test("is hidden in a market without a cart", async ({ page }) => {
      const { add } = await openRing(page, { hasCart: false });
      await expect(page.getByRole("region", { name: "Price summary" })).toBeVisible();
      await expect(add).toHaveCount(0);
    });
  });

  test("tax and delivery notes are for Australia only", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/zh-cn/storefront/ring-1");
    await expect(page.getByRole("region", { name: "价格汇总" })).toBeVisible();
    await expect(page.getByText("GST")).toHaveCount(0);
  });

  test("says so if there is no such product", async ({ page }) => {
    await fakeCatalogue(page);
    await page.goto("/en-au/storefront/unknown");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
