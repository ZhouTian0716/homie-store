import type {
  AdminProduct,
  Media,
  AdminProductDetail,
  ProductContentInput,
  ProductCreateInput,
  ProductUpdateInput,
  VariantInput,
} from "@homie/shared/schemas/product";
import { emptyRichText, type RichText } from "@homie/shared/schemas/rich-text";
import { expect, test } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { app } from "../src/app.js";
import type { PublishedProductContent } from "../src/db/entities.js";
import { getItem } from "../src/db/table.js";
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
const textOf = (text: string): RichText => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});
const update: ProductUpdateInput = {
  productId,
  updatedAt: ring.updatedAt,
  name: "New name",
  nameZh: "",
  description: "New description",
  descriptionZh: "新描述",
  status: "archived",
  media: [front, { type: "video", path: `${folder}worn.mp4`, isCover: false }],
  content: {
    en: { text: textOf("Made by hand"), publish: false },
    "zh-CN": { text: emptyRichText, publish: false },
  },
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
    const { name, nameZh, status, media } = update;
    expect(after).toEqual({ ...before, name, nameZh, status, media, updatedAt: after?.updatedAt });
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

  test.describe("content", () => {
    const open = async (id = productId, groups = ["admin"]) => {
      const res = await invoke(app, "GET", "/v1/trpc/admin.products.get", {
        query: `input=${encodeURIComponent(JSON.stringify({ productId: id }))}`,
        headers: headers(groups),
      });
      const { result } = res.json as { result?: { data: AdminProductDetail } };
      return { ...res, data: result?.data };
    };
    /** Saves over the latest version. */
    const save = async (content: ProductContentInput) => {
      const updatedAt = (await open()).data!.product.updatedAt;
      await new Promise((resolve) => setTimeout(resolve, 2)); // so each save has its own time
      return call<AdminProduct>("update", { ...update, updatedAt, content });
    };
    const published = async (language: string) => {
      const item = await getItem({ PK: `PRODUCT#${productId}#CONTENT`, SK: language });
      return (item as PublishedProductContent | undefined)?.content;
    };
    const none = { text: emptyRichText, updatedAt: null, publishedAt: null };
    const unchanged = { text: emptyRichText, publish: false };

    test("is saved per language, and only the edit page gets it", async () => {
      expect((await open()).data?.content).toEqual({ en: none, "zh-CN": none });
      const { data } = await save(update.content);
      expect((await open()).data).toEqual({
        product: data,
        description: "New description",
        descriptionZh: "新描述",
        content: {
          en: { text: textOf("Made by hand"), updatedAt: data?.updatedAt, publishedAt: null },
          "zh-CN": none,
        },
      });
      expect(await load()).not.toHaveProperty("content");
      expect((await open("unknown")).statusCode).toBe(404);
      expect((await open(productId, [])).statusCode).toBe(403);
    });

    test("a draft stays hidden until its language is published", async () => {
      const [one, two] = [textOf("One"), textOf("Two")];
      const zh = textOf("手工制作");
      await save({ en: { text: one, publish: true }, "zh-CN": { text: zh, publish: false } });
      expect(await published("en")).toBe(JSON.stringify(one));
      expect(await published("zh-CN")).toBeUndefined();

      const draft = { text: two, publish: false };
      await save({ en: draft, "zh-CN": { text: zh, publish: false } });
      expect(await published("en")).toBe(JSON.stringify(one));
      const { en } = (await open()).data!.content;
      expect(en.text).toEqual(two);
      expect(en.publishedAt! < en.updatedAt!).toBe(true);

      // Publishing without another change replaces the old text.
      await save({ en: { ...draft, publish: true }, "zh-CN": { text: zh, publish: true } });
      expect(await published("en")).toBe(JSON.stringify(two));
      expect(await published("zh-CN")).toBe(JSON.stringify(zh));
      const after = (await open()).data!.content;
      expect(after.en.publishedAt).toBe(after.en.updatedAt);
    });

    test("is not saved or published if someone else changed the product first", async () => {
      await save(update.content);
      const late = { en: { text: textOf("Too late"), publish: true }, "zh-CN": unchanged };
      expect((await call("update", { ...update, content: late })).statusCode).toBe(409);
      expect((await open()).data?.content.en.text).toEqual(textOf("Made by hand"));
      expect(await published("en")).toBeUndefined();
    });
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

test("content images go in the product's folder, and can be SVG", async () => {
  const input = { productId, contentType: "image/svg+xml", bytes: 1234 };
  const { data } = await call<{ path: string }>("createContentImageUpload", input);
  expect(data?.path).toMatch(new RegExp(`^${folder}[0-9a-f-]{36}\\.svg$`));
  const content = {
    ...update.content,
    en: {
      text: { type: "doc", content: [{ type: "image", attrs: { path: data?.path } }] },
      publish: false,
    },
  };
  expect((await call("update", { ...update, content })).statusCode).toBe(200);
  expect((await call("createContentImageUpload", input, [])).statusCode).toBe(403);
});
