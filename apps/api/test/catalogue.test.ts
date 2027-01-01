import { fewLeftAt } from "@homie/shared/cart";
import type { CategoryNode } from "@homie/shared/schemas/catalogue";
import type {
  AdminProduct,
  Media,
  ProductDetail,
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

test.describe("product page", () => {
  const slug = "vesper-oval-diamond-ring";
  const open = (headers = {}, input = { slug }) =>
    call<ProductDetail>("products.bySlug", input, headers);
  const idOf = (productSlug: string) =>
    products.find((product) => product.slug === productSlug)!.productId;
  /** A published text, as the edit page saves it. */
  const published = (language: "en" | "zh-CN", text?: string): Entity => ({
    entityType: "PublishedProductContent",
    storeId: "jewellery",
    productId: idOf(slug),
    language,
    content: JSON.stringify({
      type: "doc",
      content: [{ type: "paragraph", ...(text && { content: [{ type: "text", text }] }) }],
    }),
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  });

  test("has every variant, and only the choices that exist", async () => {
    const { data } = await open();
    expect(data.options.map(({ label, choices }) => [label, choices.length])).toEqual([
      ["Metal", 2],
      ["Ring size", 4],
    ]);
    expect(data.variants).toHaveLength(8);
    for (const { options } of data.variants) {
      for (const { id, choices } of data.options) {
        expect(choices.map(({ value }) => value)).toContain(options[id]);
      }
    }
  });

  test("is in the language and currency of the market", async () => {
    const english = (await open()).data;
    const chinese = (await open(china)).data;
    expect(english.variants[0]?.price?.currency).toBe("AUD");
    expect(chinese.variants[0]?.price?.currency).toBe("CNY");
    expect(chinese.name).not.toBe(english.name);
    expect(chinese.options[0]?.label).toBe("金属");
  });

  test("says whether a variant is in stock, but never how many there are", async () => {
    const openWith = async (edit: Partial<Variant>) => {
      restoreTable();
      fakeTable(change(slug, ({ entityType }) => (entityType === "Variant" ? edit : {})));
      const { data, body } = await open();
      expect(body).not.toMatch(/"stock"/);
      return data.variants[0]?.availability;
    };
    expect(await openWith({ fulfilment: "stock", stock: 0 })).toBe("soldOut");
    expect(await openWith({ fulfilment: "stock", stock: fewLeftAt })).toBe("fewLeft");
    expect(await openWith({ fulfilment: "stock", stock: fewLeftAt + 1 })).toBe("inStock");
    expect(await openWith({ fulfilment: "madeToOrder", stock: undefined })).toBe("madeToOrder");
  });

  test("can have no price", async () => {
    fakeTable(change(slug, () => ({ basePrice: undefined })));
    expect((await open()).data.variants[0]).toMatchObject({ price: null });
  });

  test("does not exist for drafts, other markets and unknown addresses", async () => {
    expect((await open({}, { slug: "unknown" })).statusCode).toBe(404);
    fakeTable(change(slug, () => ({ markets: ["CN"] })));
    expect((await open()).statusCode).toBe(404);
    expect((await open(china)).statusCode).toBe(200);
    restoreTable();
    fakeTable(change(slug, () => ({ status: "draft" })));
    expect((await open(china)).statusCode).toBe(404);
  });

  test("has the published text, in English if there is no translation", async () => {
    expect((await open()).data.content).toBeNull();
    fakeTable([...seed, published("en", "By hand")]);
    expect(JSON.stringify((await open(china)).data.content)).toContain("By hand");
    fakeTable([...seed, published("en", "By hand"), published("zh-CN")]);
    expect(JSON.stringify((await open(china)).data.content)).toContain("By hand");
    fakeTable([...seed, published("en", "By hand"), published("zh-CN", "手工")]);
    expect(JSON.stringify((await open(china)).data.content)).toContain("手工");
    expect(JSON.stringify((await open()).data.content)).toContain("By hand");
  });

  test("never sends the supplier, tags or an unpublished text", async () => {
    const draft = {
      ...published("en", "Secret draft"),
      entityType: "ProductContentDraft",
      publishedAt: null,
    } as Entity;
    const records = change(slug, ({ entityType }) =>
      entityType === "Product" ? { supplierId, tags: ["A"] } : {}
    );
    fakeTable([...records, draft]);
    const { body, statusCode } = await open();
    expect(statusCode).toBe(200);
    expect(body).not.toMatch(/supplier|tags|Secret draft/i);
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
