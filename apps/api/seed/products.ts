import type { Money } from "@homie/shared/schemas/catalogue";
import { createHash } from "node:crypto";
import type { Product, Variant } from "../src/db/entities.js";
import { categories, type CategoryKey } from "./categories.js";
import { productList, type Metal, type ProductSeed } from "./product-list.js";
import { seedId } from "./seed-id.js";

/**
 * Made-up but believable retail numbers, GST included. `density` is relative to 18K gold: the same
 * ring weighs more in platinum. `work` is the cost of making a piece, per level of difficulty.
 */
const metals: Record<
  Metal,
  {
    value: string;
    audPerGram: number;
    density: number;
    work: [number, number, number, number, number];
  }
> = {
  SS: { value: "sterling-silver", audPerGram: 8, density: 0.67, work: [75, 160, 320, 640, 1500] },
  YG: { value: "18k-yellow-gold", audPerGram: 230, density: 1, work: [250, 600, 1300, 3000, 9000] },
  WG: { value: "18k-white-gold", audPerGram: 235, density: 1, work: [270, 640, 1400, 3200, 9500] },
  RG: {
    value: "18k-rose-gold",
    audPerGram: 230,
    density: 0.98,
    work: [250, 600, 1300, 3000, 9000],
  },
  PT: {
    value: "platinum-950",
    audPerGram: 190,
    density: 1.32,
    work: [320, 750, 1600, 3600, 11000],
  },
};

/** The option that varies in each category. `scale` is how much of the design's metal a size uses. */
const sizes: Record<
  CategoryKey,
  { sku: string; option: string; choices: { value: string; sku: string; scale: number }[] }
> = {
  necklaces: {
    sku: "NCK",
    option: "chainLength",
    choices: ["40", "45", "50"].map((value) => ({ value, sku: value, scale: Number(value) / 45 })),
  },
  rings: {
    sku: "RNG",
    option: "ringSize",
    choices: ["5", "6", "7", "8"].map((value) => ({
      value,
      sku: value,
      scale: 1 + (Number(value) - 6) * 0.04,
    })),
  },
  bracelets: {
    sku: "BRC",
    option: "braceletSize",
    choices: ["16", "17", "18"].map((value) => ({ value, sku: value, scale: Number(value) / 17 })),
  },
  earrings: {
    sku: "EAR",
    option: "fitting",
    choices: [
      { value: "pierced", sku: "P", scale: 1 },
      { value: "clip-on", sku: "C", scale: 1.08 },
    ],
  },
};

const tradeByWork = {
  1: { minOrderQty: 50, leadTimeDays: 20 },
  2: { minOrderQty: 30, leadTimeDays: 25 },
  3: { minOrderQty: 10, leadTimeDays: 35 },
  4: { minOrderQty: 2, leadTimeDays: 60 },
  5: { minOrderQty: 1, leadTimeDays: 90 },
};

const sum = (values: number[] = []) => values.reduce((total, value) => total + value, 0);
const round = (value: number, digits: number) => Number(value.toFixed(digits));

function priceAud(seed: ProductSeed, metal: Metal, grams: number): number {
  const { audPerGram, work } = metals[metal];
  const main = sum(seed.mainStones?.map((carats) => 9000 * carats ** 1.7));
  const small = 1800 * (seed.smallStones ?? 0);
  const exact = grams * audPerGram + main + small + work[seed.work - 1]!;
  const step = exact < 1000 ? 5 : exact < 10_000 ? 50 : 100;
  return Math.round(exact / step) * step;
}

/** About 8% below the converted price, ending in 88: how the team might set a price for China. */
function manualCnPrice(aud: number): Money {
  return { amount: (Math.floor((aud * 4.62 * 0.92) / 100) * 100 + 88) * 100, currency: "CNY" };
}

/** Always the same number for the same SKU. A few come out as 0, so "sold out" shows up too. */
function stockOf(sku: string, metal: Metal) {
  const number = createHash("sha256").update(sku).digest().readUInt16BE(0);
  return number % (metal === "SS" ? 61 : 9);
}

function build(seed: ProductSeed, index: number): [Product, ...Variant[]] {
  // One new product every two days or so, with the categories mixed.
  const mixed = (index * 7) % productList.length;
  const createdAt = new Date(Date.UTC(2026, 7, 20) + mixed * 2.5 * 86_400_000).toISOString();
  const recordFields = { createdAt, updatedAt: createdAt, demo: true };
  const productId = seedId(`product:${seed.slug}`, createdAt);
  const carats = round(sum(seed.mainStones) + (seed.smallStones ?? 0), 2);
  const onlyMetal = seed.metals.length === 1 ? seed.metals[0] : undefined;
  const { sku: categorySku, option, choices } = sizes[seed.category];

  const product: Product = {
    entityType: "Product",
    storeId: "jewellery",
    productId,
    categoryId: categories[seed.category].categoryId,
    slug: seed.slug,
    status: seed.status ?? "published",
    name: { en: seed.name[0], "zh-CN": seed.name[1] },
    description: { en: seed.description[0], "zh-CN": seed.description[1] },
    markets: seed.markets ?? ["AU", "CN"],
    attributes: {
      ...(onlyMetal && { metal: metals[onlyMetal].value }),
      gemstone: carats > 0 ? "natural-diamond" : "none",
      ...(carats > 0 && { diamondCarat: carats }),
      ...(seed.collection && { collection: seed.collection }),
      style: seed.style,
    },
    trade: {
      ...tradeByWork[seed.work],
      customOptions: [
        "logo",
        "packaging",
        ...(onlyMetal ? [] : (["metalColour"] as const)),
        ...(carats === 0 ? (["engraving"] as const) : []),
      ],
    },
    ...recordFields,
  };

  const variants = seed.metals.flatMap((metal) =>
    choices.map((size): Variant => {
      const sku = `${categorySku}-${seed.code}-${metal}-${size.sku}`;
      const designGrams = seed.grams * metals[metal].density;
      const grams = designGrams * size.scale;
      // Every ring size costs the same, as in most shops. Longer chains cost more.
      const aud = priceAud(seed, metal, seed.category === "rings" ? designGrams : grams);
      return {
        entityType: "Variant",
        storeId: "jewellery",
        productId,
        variantId: seedId(`variant:${sku}`, createdAt),
        sku,
        options: { ...(!onlyMetal && { metal: metals[metal].value }), [option]: size.value },
        basePrice: { amount: aud * 100, currency: "AUD" },
        ...(seed.manualCnPrice && { prices: { CN: manualCnPrice(aud) } }),
        ...(seed.madeToOrder
          ? { fulfilment: "madeToOrder" }
          : { fulfilment: "stock", stock: stockOf(sku, metal) }),
        weightGrams: round(grams, 1),
        ...recordFields,
      };
    })
  );
  return [product, ...variants];
}

export const productsWithVariants = productList.flatMap(build);
