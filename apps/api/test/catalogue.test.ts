import type { CategoryNode } from "@homie/shared/schemas/catalogue";
import type {
  AdminProduct,
  Media,
  ProductList,
  ProductListInput,
} from "@homie/shared/schemas/product";
import { expect } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { app } from "../src/app.js";
import type { Entity, Product, Variant } from "../src/db/entities.js";
import { test } from "./console.js";
import { fakeTable, restoreTable } from "./fake-table.js";
import { invoke } from "./invoke.js";
import { createToken, trustTestTokens } from "./tokens.js";

const seed = buildSeed();
const products = seed.filter((record) => record.entityType === "Product");
const china = { "x-market": "CN", "accept-language": "zh-CN" };
const supplierId = "01J00000000000000000000000";

test.beforeEach(() => {
  fakeTable(seed);
});
test.afterEach(restoreTable);

async function call<T>(procedure: string, input?: unknown, headers = {}) {
  const query = input ? `input=${encodeURIComponent(JSON.stringify(input))}` : "";
  const res = await invoke(app, "GET", `/v1/trpc/${procedure}`, { headers, query });
  return { ...res, data: (res.json as { result?: { data: T } }).result?.data as T };
}
const list = (input?: Partial<ProductListInput>, headers = {}) =>
  call<ProductList>("products.list", input, headers);

/** Changes the seeded records of one product. */
function change(slug: string, edit: (record: Product | Variant) => Partial<Product | Variant>) {
  const id = products.find((product) => product.slug === slug)?.productId;
  return seed.map((record) =>
    (record.entityType === "Product" || record.entityType === "Variant") && record.productId === id
      ? ({ ...record, ...edit(record) } as Entity)
      : record
  );
}

test.describe("store, markets and categories", () => {
  test("describes the store in the visitor's language", async () => {
    const { data } = await call("stores.get", undefined, china);
    expect(data).toMatchObject({
      storeId: "jewellery",
      name: "Homie 珠宝",
      markets: ["AU", "CN"],
      buyingOptions: { cart: true, quote: true, customDesign: true },
      demoMode: true,
    });
    expect(data).not.toHaveProperty("business.owners");
  });

  test("does not serve planned stores, or markets it does not know", async () => {
    expect((await call("stores.get", undefined, { "x-store-id": "pets" })).statusCode).toBe(404);
    expect((await call("stores.get", undefined, { "x-market": "US" })).statusCode).toBe(404);
  });

  test("lists markets without the exchange rate", async () => {
    const { data, body } = await call<unknown[]>("markets.list");
    expect(data).toHaveLength(2);
    expect(data[1]).toMatchObject({ marketId: "CN", name: "China", currency: "CNY" });
    expect(body).not.toContain("4.62");
  });

  test("nests the four categories under one parent, in order", async () => {
    const { data } = await call<CategoryNode[]>("categories.tree");
    expect(data.map(({ name }) => name)).toEqual(["All jewellery"]);
    expect(data[0]?.children.map(({ name }) => name)).toEqual([
      "Necklaces",
      "Rings",
      "Bracelets",
      "Earrings",
    ]);
  });
});

test.describe("product list", () => {
  test("shows only published products sold in the market, newest first", async () => {
    const { data } = await list({ limit: 60 });
    const expected = products.filter(
      ({ status, markets }) => status === "published" && markets.includes("AU")
    );
    expect(data.total).toBe(expected.length);
    expect(data.items.map(({ slug }) => slug).sort()).toEqual(
      expected.map(({ slug }) => slug).sort()
    );
    const dates = data.items.map(({ createdAt }) => createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test("pages through every product once", async () => {
    const seen: string[] = [];
    let cursor: number | null = 0;
    while (cursor !== null) {
      const { data }: { data: ProductList } = await list({ cursor, limit: 7 });
      seen.push(...data.items.map(({ slug }) => slug));
      cursor = data.nextCursor;
    }
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toHaveLength((await list()).data.total);
  });

  test("a parent category includes its subcategories", async () => {
    expect((await list({ category: "all-jewellery" })).data.total).toBe((await list()).data.total);
    const rings = (await list({ category: "rings", limit: 60 })).data;
    expect(new Set(rings.items.map(({ category }) => category.slug))).toEqual(new Set(["rings"]));
    expect((await list({ category: "hats" })).statusCode).toBe(404);
  });

  test("one variant must match all filters", async () => {
    const slug = "clara-round-solitaire-ring";
    // Rose gold is no longer made in size 7, but platinum still is.
    const records = change(slug, () => ({})).filter(
      (record) => record.entityType !== "Variant" || record.sku !== "RNG-CLARA-RG-7"
    );
    fakeTable(records);
    const find = async (metal: string, size: string) =>
      (await list({ filters: { metal: [metal], ringSize: [size] }, limit: 60 })).data.items.some(
        (item) => item.slug === slug
      );
    expect(await find("18k-rose-gold", "6")).toBe(true);
    expect(await find("platinum-950", "7")).toBe(true);
    expect(await find("18k-rose-gold", "7")).toBe(false);
  });

  test("a facet's count is what choosing it returns", async () => {
    const filters = { gemstone: ["natural-diamond"] };
    const { facets } = (await list({ category: "rings", filters })).data;
    const metals = facets.find(({ id }) => id === "metal")?.options ?? [];
    expect(metals.length).toBeGreaterThan(2);
    for (const { value, count } of metals) {
      const chosen = await list({ category: "rings", filters: { ...filters, metal: [value] } });
      expect(chosen.data.total).toBe(count);
    }
  });

  test("filters and sorts by the market's own price", async () => {
    const { data } = await list(
      { minPrice: 1_000_000, maxPrice: 3_000_000, sort: "priceAsc", limit: 60 },
      china
    );
    const amounts = data.items.map(({ price }) => price?.from.amount ?? 0);
    expect(amounts.length).toBeGreaterThan(3);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
    expect(amounts.every((amount) => amount >= 1_000_000 && amount <= 3_000_000)).toBe(true);
    expect(data.items[0]?.price?.from.currency).toBe("CNY");
  });

  test("shows products without a price as on request, after the others", async () => {
    fakeTable(change("gumleaf-pendant", () => ({ basePrice: undefined })));
    for (const sort of ["priceAsc", "priceDesc"] as const) {
      const { items } = (await list({ sort, limit: 60 })).data;
      expect(items.at(-1)).toMatchObject({ slug: "gumleaf-pendant", price: null });
    }
  });

  test("shows the cover, or the first picture if the cover is a video", async () => {
    const slug = "gumleaf-pendant";
    const imageWith = async (media: Media[], headers = {}) => {
      fakeTable(change(slug, ({ entityType }) => (entityType === "Product" ? { media } : {})));
      const { items } = (await list({ limit: 60 }, headers)).data;
      return items.find((item) => item.slug === slug)?.image;
    };
    const video: Media = { type: "video", path: "worn.mp4", isCover: true };
    const side: Media = { type: "image", path: "side.jpg", isCover: false };
    const description = { en: "Front view", "zh-CN": "正面" };
    const front: Media = { type: "image", path: "front.jpg", description, isCover: true };
    expect(await imageWith([side, front])).toEqual({
      path: "front.jpg",
      description: "Front view",
    });
    expect(await imageWith([side, front], china)).toMatchObject({ description: "正面" });
    expect(await imageWith([video, side])).toEqual({ path: "side.jpg", description: null });
    expect(await imageWith([video])).toBeNull();
    expect(await imageWith([])).toBeNull();
  });

  test("never sends the supplier to shoppers", async () => {
    fakeTable(change("gumleaf-pendant", () => ({ supplierId })));
    const { body } = await list({ limit: 60 });
    expect(body).toContain("gumleaf-pendant");
    expect(body).not.toMatch(/supplier/i);
    expect(body).not.toContain(supplierId);
  });

  test("reads the table once for many requests", async () => {
    const { reads } = fakeTable(seed);
    await Promise.all([list(), list({ sort: "priceAsc" })]);
    const count = reads.length;
    await list();
    expect(reads).toHaveLength(count);
  });
});

test.describe("admin product list", () => {
  const admin = (groups: string[]) =>
    call<AdminProduct[]>("admin.products.list", undefined, {
      authorization: `Bearer ${createToken({ "cognito:groups": groups })}`,
    });
  const realFetch = globalThis.fetch;

  test.beforeEach(() => {
    trustTestTokens();
    globalThis.fetch = async () => Response.json({}); // the "still signed in" check
  });
  test.afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test("includes tags, which shoppers never see", async () => {
    const slug = "vesper-oval-diamond-ring";
    fakeTable(
      change(slug, ({ entityType }) => (entityType === "Product" ? { tags: ["A", "C"] } : {}))
    );
    const { data } = await admin(["admin"]);
    expect(data.find((product) => product.slug === slug)?.tags).toEqual(["A", "C"]);
    expect(data.filter(({ tags }) => tags)).toHaveLength(1);
    const { items } = (await list({ limit: 60 })).data;
    expect(items.find((product) => product.slug === slug)).toBeDefined();
    expect(items.filter((product) => "tags" in product)).toEqual([]);
  });

  test("includes the pictures and videos of products and variants, in order", async () => {
    const slug = "vesper-oval-diamond-ring";
    const productMedia: Media[] = [
      {
        type: "image",
        path: "front.jpg",
        description: { en: "Front view", "zh-CN": "正面" },
        isCover: true,
      },
      { type: "video", path: "worn.mp4", isCover: false },
    ];
    const variantMedia: Media[] = [{ type: "image", path: "white-gold.jpg", isCover: true }];
    fakeTable(
      change(slug, ({ entityType }) => ({
        media: entityType === "Product" ? productMedia : variantMedia,
      }))
    );
    const { data } = await admin(["admin"]);
    const ring = data.find((product) => product.slug === slug);
    expect(ring?.media).toEqual(productMedia);
    expect(ring?.variants[0]?.media).toEqual(variantMedia);
  });

  test("includes drafts, with every variant and its price per market", async () => {
    const { data } = await admin(["admin"]);
    expect(data).toHaveLength(50);
    expect(data.filter(({ status }) => status === "draft")).toHaveLength(4);
    const ring = data.find(({ slug }) => slug === "vesper-oval-diamond-ring");
    expect(ring?.metals).toEqual(["Platinum 950", "18K white gold"]);
    expect(ring?.variants).toHaveLength(8);
    expect(ring?.variants[0]).toMatchObject({
      prices: [
        { marketId: "AU", source: "base" },
        { marketId: "CN", source: "manual" },
      ],
      fulfilment: "madeToOrder",
      stock: null,
    });
  });

  test("is for admins only", async () => {
    expect((await admin([])).statusCode).toBe(403);
  });
});
