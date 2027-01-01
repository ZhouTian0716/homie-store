import { cartLimits } from "@homie/shared/cart";
import type { CartLine, CartPreview } from "@homie/shared/schemas/cart";
import { expect } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { app } from "../src/app.js";
import type { Entity, Product, Variant } from "../src/db/entities.js";
import { test } from "./console.js";
import { fakeTable, restoreTable } from "./fake-table.js";
import { invoke } from "./invoke.js";

const china = { "x-market": "CN", "accept-language": "zh-CN" };
const seed = buildSeed();
const ring = seed.find(
  (record): record is Product =>
    record.entityType === "Product" && record.slug === "vesper-oval-diamond-ring"
)!;
const [first, second] = seed.filter(
  (record): record is Variant =>
    record.entityType === "Variant" && record.productId === ring.productId
) as [Variant, Variant];

/** The seeded records, with the ring and its first two variants changed. */
const withRing = ({
  product = {},
  variant = {},
  other = {},
}: {
  product?: Partial<Product>;
  variant?: Partial<Variant>;
  other?: Partial<Variant>;
}) =>
  seed.map((record): Entity => {
    if (record === ring) return { ...ring, ...product };
    if (record === first)
      return {
        ...first,
        fulfilment: "stock",
        stock: 5,
        basePrice: { amount: 10_050, currency: "AUD" },
        prices: { CN: { amount: 50_000, currency: "CNY" } },
        ...variant,
      };
    if (record === second)
      return {
        ...second,
        fulfilment: "madeToOrder",
        stock: undefined,
        basePrice: { amount: 20_000, currency: "AUD" },
        ...other,
      };
    return record;
  });

async function preview(lines: CartLine[], headers = {}) {
  const query = `input=${encodeURIComponent(JSON.stringify({ lines }))}`;
  const res = await invoke(app, "GET", "/v1/trpc/cart.preview", { headers, query });
  return { ...res, data: (res.json as { result?: { data: CartPreview } }).result?.data };
}
const line = (quantity = 1, variant = first): CartLine => ({
  variantId: variant.variantId,
  quantity,
});

/** The only line of a cart with the changed ring in it. */
async function previewRing(changes: Parameters<typeof withRing>[0], quantity = 1, headers = {}) {
  fakeTable(withRing(changes));
  const { data, body } = await preview([line(quantity)], headers);
  return { line: data!.lines[0]!, subtotal: data!.subtotal, body };
}

test.afterEach(restoreTable);

test("adds up what can be bought, in the order it was sent", async () => {
  fakeTable(withRing({}));
  const { data } = await preview([line(1, second), line(3)]);
  expect(data?.lines).toMatchObject([
    {
      variantId: second.variantId,
      problem: null,
      lineTotal: { amount: 20_000, currency: "AUD" },
      product: { availability: "madeToOrder", leadTimeDays: ring.trade.leadTimeDays },
    },
    {
      variantId: first.variantId,
      quantity: 3,
      problem: null,
      unitPrice: { amount: 10_050, currency: "AUD" },
      lineTotal: { amount: 30_150, currency: "AUD" },
      product: { slug: ring.slug, name: ring.name.en, availability: "inStock" },
    },
  ]);
  expect(data?.subtotal).toEqual({ amount: 50_150, currency: "AUD" });
});

test("uses the language and price of the market", async () => {
  const { line: chinese, subtotal } = await previewRing({}, 2, china);
  expect(chinese.product?.name).toBe(ring.name["zh-CN"]);
  expect(chinese.product?.options).toMatch(/\S · \S/);
  expect(subtotal).toEqual({ amount: 100_000, currency: "CNY" });
});

test("shows the variant's own picture, else the product's", async () => {
  const picture = (path: string) => [{ type: "image" as const, path, isCover: true }];
  const product = { media: picture("ring.jpg") };
  const own = await previewRing({ product, variant: { media: picture("gold.jpg") } });
  expect(own.line.product?.image?.path).toBe("gold.jpg");
  restoreTable();
  const shared = await previewRing({ product, variant: { media: [] } });
  expect(shared.line.product?.image?.path).toBe("ring.jpg");
});

test.describe("a line that cannot be bought says why, and is not in the subtotal", () => {
  const nothing = { amount: 0, currency: "AUD" };

  test("sold out", async () => {
    const { line, subtotal } = await previewRing({ variant: { stock: 0 } });
    expect(line).toMatchObject({ problem: "soldOut", lineTotal: null, maxQuantity: null });
    expect(subtotal).toEqual(nothing);
  });

  test("more than there are, with the most that can be bought", async () => {
    const { line, subtotal } = await previewRing({ variant: { stock: 2 } }, 3);
    expect(line).toMatchObject({ problem: "tooMany", lineTotal: null, maxQuantity: 2 });
    expect(line.unitPrice?.amount).toBe(10_050);
    expect(subtotal).toEqual(nothing);
    restoreTable();
    expect((await previewRing({ variant: { stock: 2 } }, 2)).line.problem).toBeNull();
  });

  test("no price", async () => {
    const { line, subtotal } = await previewRing({ variant: { basePrice: undefined } });
    expect(line).toMatchObject({ problem: "noPrice", unitPrice: null, lineTotal: null });
    expect(subtotal).toEqual(nothing);
  });

  test("not published, not sold in this market, or unknown", async () => {
    for (const product of [{ status: "draft" }, { markets: ["CN"] }] satisfies Partial<Product>[]) {
      const { line, subtotal, body } = await previewRing({ product });
      expect(line).toMatchObject({ problem: "unavailable", product: null, unitPrice: null });
      expect(subtotal).toEqual(nothing);
      expect(body).not.toContain(ring.slug);
      restoreTable();
    }
    fakeTable(seed);
    const { data } = await preview([{ variantId: "unknown", quantity: 1 }]);
    expect(data?.lines[0]?.problem).toBe("unavailable");
  });

  test("the other lines still count", async () => {
    fakeTable(withRing({ variant: { stock: 0 } }));
    const { data } = await preview([line(), line(2, second)]);
    expect(data?.subtotal.amount).toBe(40_000);
  });
});

test("never sends the stock number or the supplier", async () => {
  const supplierId = "01J00000000000000000000000";
  const { body } = await previewRing({ product: { supplierId }, variant: { stock: 7 } });
  expect(body).toContain(ring.slug);
  expect(body).not.toMatch(/"stock"|supplier/i);
  expect(body).toContain('"maxQuantity":null');
});

test("refuses more than the limits, and the same variant twice", async () => {
  fakeTable(withRing({}));
  const many = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ variantId: `variant-${index}`, quantity: 1 }));
  const statusOf = async (lines: CartLine[]) => (await preview(lines)).statusCode;
  expect(await statusOf(many(cartLimits.maxLines))).toBe(200);
  expect(await statusOf(many(cartLimits.maxLines + 1))).toBe(400);
  expect(await statusOf([line(cartLimits.maxQuantity + 1)])).toBe(400);
  expect(await statusOf([line(0)])).toBe(400);
  expect(await statusOf([line(), line()])).toBe(400);
  expect(await statusOf([])).toBe(200);
});
