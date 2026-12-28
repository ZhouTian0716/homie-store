import type {
  AdminProduct,
  Media,
  ProductCreateInput,
  ProductUpdateInput,
  VariantInput,
} from "@homie/shared/schemas/product";
import { expect, test } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { app } from "../src/app.js";
import { fakeTable, restoreTable } from "./fake-table.js";
import { invoke } from "./invoke.js";
import { createToken, trustTestTokens } from "./tokens.js";

const seed = buildSeed();
const slug = "vesper-oval-diamond-ring";
const ring = seed
  .filter((record) => record.entityType === "Product")
  .find((product) => product.slug === slug)!;
const { productId, categoryId } = ring;
const folder = `stores/jewellery/products/${productId}/`;
const front: Media = { type: "image", path: `${folder}front.jpg`, isCover: true };
const update: ProductUpdateInput = {
  productId,
  updatedAt: ring.updatedAt,
  name: "New name",
  nameZh: "",
  status: "archived",
  media: [front, { type: "video", path: `${folder}worn.mp4`, isCover: false }],
};
/** The ring comes in platinum and white gold, so yellow gold is free. */
const variant: VariantInput = {
  sku: "RNG-VESPER-YG-6",
  optionValues: { metal: "18k-yellow-gold", ringSize: "6" },
  basePrice: { amount: 100_000, currency: "AUD" },
  prices: [{ marketId: "CN", price: { amount: 450_000, currency: "CNY" } }],
  fulfilment: "stock",
  stock: 3,
  weightGrams: 4.2,
  media: [],
};
const newProduct: ProductCreateInput = {
  name: "Plain Band",
  nameZh: "素圈",
  slug: "plain-band",
  description: "A plain band.",
  descriptionZh: "",
  categoryId,
  markets: ["AU", "CN"],
  attributes: { metal: "platinum-950", diamondCarat: 0.5 },
  minOrderQty: 10,
  leadTimeDays: 20,
  variant: { ...variant, sku: "RNG-PLAIN-6", optionValues: { ringSize: "6" }, prices: [] },
};
const realFetch = globalThis.fetch;

test.beforeEach(() => {
  trustTestTokens();
  fakeTable(seed);
  globalThis.fetch = async () => Response.json({}); // the "still signed in" check
  process.env.PRODUCT_MEDIA_BUCKET = "test-products";
  process.env.AWS_ACCESS_KEY_ID = "test";
  process.env.AWS_SECRET_ACCESS_KEY = "test";
});
test.afterEach(() => {
  restoreTable();
  globalThis.fetch = realFetch;
});

const headers = (groups: string[]) => ({
  authorization: `Bearer ${createToken({ "cognito:groups": groups })}`,
});
async function call<T>(procedure: string, input: unknown, groups = ["admin"]) {
  const body = JSON.stringify(input);
  const res = await invoke(app, "POST", `/v1/trpc/admin.products.${procedure}`, {
    body,
    headers: {
      ...headers(groups),
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(body)),
    },
  });
  const { result, error } = res.json as { result?: { data: T }; error?: { message: string } };
  return { ...res, data: result?.data, message: error?.message };
}
async function load(id = productId) {
  const res = await invoke(app, "GET", "/v1/trpc/admin.products.list", {
    headers: headers(["admin"]),
  });
  const { data } = (res.json as { result: { data: AdminProduct[] } }).result;
  return data.find((product) => product.productId === id);
}

test.describe("product update", () => {
  test("saves the names, status and media, and keeps everything else", async () => {
    const before = await load();
    const { data } = await call<AdminProduct>("update", update);
    const after = await load();
    expect(after).toEqual({ ...before, ...update, updatedAt: after?.updatedAt });
    expect(data).toEqual(after);
    expect(after?.updatedAt).not.toBe(before?.updatedAt);
  });

  test("refuses to save over someone else's change", async () => {
    await call("update", update);
    const second = await call("update", { ...update, name: "Too late" });
    expect(second.statusCode).toBe(409);
    expect(second.message).toContain("Someone else changed this product");
    expect((await load())?.name).toBe("New name");
  });

  test("refuses files from outside the product's folder", async () => {
    const media = [{ ...front, path: "stores/jewellery/products/other/front.jpg" }];
    expect((await call("update", { ...update, media })).statusCode).toBe(400);
  });

  test("refuses a list without exactly one cover", async () => {
    const media = [{ ...front, isCover: false }];
    expect((await call("update", { ...update, media })).statusCode).toBe(400);
  });

  test("answers 404 for a product that does not exist", async () => {
    expect((await call("update", { ...update, productId: "unknown" })).statusCode).toBe(404);
  });

  test("is for admins only", async () => {
    expect((await call("update", update, [])).statusCode).toBe(403);
    expect((await call("create", newProduct, [])).statusCode).toBe(403);
    expect((await call("createVariant", { productId, variant }, [])).statusCode).toBe(403);
    const upload = { productId, contentType: "image/jpeg", bytes: 1 };
    expect((await call("createMediaUpload", upload, [])).statusCode).toBe(403);
  });
});

test.describe("product create", () => {
  test("adds a draft with its first variant", async () => {
    const { data } = await call<AdminProduct>("create", newProduct);
    expect(data).toMatchObject({
      name: "Plain Band",
      status: "draft",
      category: "Rings",
      metals: ["Platinum 950"],
      variants: [
        {
          sku: "RNG-PLAIN-6",
          options: "US 6 (AU L½)",
          prices: [
            { marketId: "AU", source: "base" },
            { marketId: "CN", source: "converted" },
          ],
        },
      ],
    });
    expect(await load(data?.productId)).toEqual(data);
  });

  test("refuses a web address or SKU that is taken, and saves nothing", async () => {
    const sameSlug = await call("create", { ...newProduct, slug });
    expect([sameSlug.statusCode, sameSlug.message]).toEqual([
      409,
      "Another product already uses this web address.",
    ]);
    const { sku } = (await load())!.variants[0]!;
    const sameSku = await call("create", {
      ...newProduct,
      variant: { ...newProduct.variant, sku },
    });
    expect([sameSku.statusCode, sameSku.message]).toEqual([
      409,
      "Another variant already uses this SKU.",
    ]);
    expect((await call("create", newProduct)).statusCode).toBe(200);
  });

  test("refuses values the category does not offer", async () => {
    const wrong = [
      { categoryId: "unknown" },
      { attributes: { metal: "wood" } },
      { attributes: { chainLength: "40" } },
      { attributes: { ringSize: "6" } }, // the variant sets it already
      { variant: { ...newProduct.variant, optionValues: { ringSize: "99" } } },
    ];
    for (const change of wrong) {
      expect((await call("create", { ...newProduct, ...change })).statusCode).toBe(400);
    }
  });
});

test.describe("variants", () => {
  test("adds one to a product", async () => {
    const { data } = await call<AdminProduct>("createVariant", { productId, variant });
    expect(data?.variants).toHaveLength(9);
    expect(data?.variants.at(-1)).toMatchObject({
      ...variant,
      options: "18K yellow gold · US 6 (AU L½)",
      prices: [
        { marketId: "AU", source: "base" },
        { marketId: "CN", source: "manual", price: { amount: 450_000 } },
      ],
    });
    expect((await load())?.variants).toHaveLength(9);
  });

  test("changes one, unless someone else did first", async () => {
    const before = (await load())!;
    const { variantId, updatedAt, optionValues, sku } = before.variants[0]!;
    const input = {
      productId,
      variantId,
      updatedAt,
      variant: { ...variant, sku, optionValues, basePrice: null, prices: [] },
    };
    const { data } = await call<AdminProduct>("updateVariant", input);
    const saved = data?.variants.find((item) => item.variantId === variantId);
    expect(saved).toMatchObject({ stock: 3, prices: [{ price: null }, { price: null }] });
    expect(data?.variants).toHaveLength(8);
    const again = await call("updateVariant", input);
    expect(again.statusCode).toBe(409);
    expect(again.message).toContain("Someone else changed this variant");
  });

  test("refuses options that are taken, missing or not offered", async () => {
    const [first, second] = (await load())!.variants;
    const add = (optionValues: Record<string, string>) =>
      call("createVariant", { productId, variant: { ...variant, optionValues } });
    expect((await add(first!.optionValues)).message).toContain("already has these options");
    expect((await add({ metal: "18k-yellow-gold" })).statusCode).toBe(400);
    expect((await add({ metal: "wood", ringSize: "6" })).statusCode).toBe(400);
    const taken = await call("updateVariant", {
      productId,
      variantId: first!.variantId,
      updatedAt: first!.updatedAt,
      variant: { ...variant, optionValues: second!.optionValues },
    });
    expect(taken.statusCode).toBe(409);
  });

  test("refuses the wrong currency, and stock that does not fit", async () => {
    const wrong = [
      { prices: [{ marketId: "CN", price: { amount: 1, currency: "AUD" } }] },
      { stock: null },
      { fulfilment: "madeToOrder" },
    ];
    for (const change of wrong) {
      const res = await call("createVariant", { productId, variant: { ...variant, ...change } });
      expect(res.statusCode).toBe(400);
    }
  });
});

test.describe("product media upload", () => {
  const upload = (contentType: string, bytes: number) =>
    call<{ url: string; path: string }>("createMediaUpload", { productId, contentType, bytes });

  test("the link is for a new file in the product's folder", async () => {
    const [first, second] = [await upload("video/mp4", 1234), await upload("video/mp4", 1234)];
    expect(first.data?.path).toMatch(new RegExp(`^${folder}[0-9a-f-]{36}\\.mp4$`));
    expect(second.data?.path).not.toBe(first.data?.path);
    const { host, pathname } = new URL(first.data?.url ?? "");
    expect(host).toBe("test-products.s3.ap-southeast-2.amazonaws.com");
    expect(pathname).toBe(`/${first.data?.path}`);
  });

  test("refuses other file types, and files that are too big", async () => {
    expect((await upload("image/svg+xml", 1)).statusCode).toBe(400);
    expect((await upload("image/jpeg", 5_000_001)).statusCode).toBe(400);
    expect((await upload("video/mp4", 100_000_001)).statusCode).toBe(400);
  });
});
