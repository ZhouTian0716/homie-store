import { z } from "zod";

/** Money is always in minor units (cents, fen) with its currency. Never a bare number. */
export const moneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.enum(["AUD", "CNY"]),
});
export type Money = z.infer<typeof moneySchema>;

export const productStatusSchema = z.enum(["draft", "published", "archived"]);
export const fulfilmentSchema = z.enum(["stock", "madeToOrder"]);
export const buyingOptionsSchema = z.object({
  cart: z.boolean(),
  quote: z.boolean(),
  customDesign: z.boolean(),
});

/**
 * Where a price came from: set by hand for the market, the base price as it is (same currency), or
 * the base price converted at the market's rate.
 */
export const priceSourceSchema = z.enum(["manual", "base", "converted"]);

// ---- stores.get

export const storeInfoSchema = z.object({
  storeId: z.string(),
  name: z.string(),
  wordmark: z.string(),
  markets: z.string().array(),
  defaultMarket: z.string(),
  /** For the current market. */
  buyingOptions: buyingOptionsSchema,
  business: z.object({
    legalName: z.string().nullable(),
    tradingName: z.string(),
    address: z.string().nullable(),
    email: z.string().nullable(),
  }),
  demoMode: z.boolean(),
});

// ---- markets.list

export const marketInfoSchema = z.object({
  marketId: z.string(),
  name: z.string(),
  currency: moneySchema.shape.currency,
  locales: z.string().array(),
  defaultLocale: z.string(),
  taxDisplay: z.enum(["inclusive", "exclusive"]),
});

// ---- categories.tree

export const categoryNodeSchema = z.object({
  categoryId: z.string(),
  slug: z.string(),
  name: z.string(),
  get children() {
    return categoryNodeSchema.array();
  },
});
export type CategoryNode = z.infer<typeof categoryNodeSchema>;

// ---- products.list

export const productListInputSchema = z
  .object({
    /** Category slug. Includes its subcategories. Without it: the whole store. */
    category: z.string().max(100).optional(),
    /** Attribute ID → accepted values, e.g. `{ metal: ["platinum-950"], ringSize: ["6", "7"] }`. */
    filters: z.record(z.string().max(50), z.string().max(50).array().min(1).max(30)).default({}),
    /** Price range in the market's currency, in minor units. */
    minPrice: z.number().int().nonnegative().optional(),
    maxPrice: z.number().int().nonnegative().optional(),
    sort: z.enum(["newest", "priceAsc", "priceDesc"]).default("newest"),
    /** `nextCursor` of the previous page. */
    cursor: z.number().int().nonnegative().default(0),
    limit: z.number().int().min(1).max(60).default(24),
  })
  .prefault({});
export type ProductListInput = z.infer<typeof productListInputSchema>;

/** What a shopper sees in a listing. Fields that are not listed here never leave the API. */
export const productCardSchema = z.object({
  productId: z.string(),
  slug: z.string(),
  name: z.string(),
  category: z.object({ slug: z.string(), name: z.string() }),
  attributes: z.object({ id: z.string(), label: z.string(), value: z.string() }).array(),
  /** Cheapest matching variant. Null means "price on request". */
  price: z
    .object({
      from: moneySchema,
      source: priceSourceSchema,
      /** True if other variants cost more, so the page can say "from". */
      hasRange: z.boolean(),
    })
    .nullable(),
  variantCount: z.number().int(),
  readyStock: z.boolean(),
  minOrderQty: z.number().int(),
  leadTimeDays: z.number().int(),
  createdAt: z.iso.datetime(),
});

export const productListSchema = z.object({
  items: productCardSchema.array(),
  total: z.number().int(),
  nextCursor: z.number().int().nullable(),
  /** Filter choices, with how many products each would show given the other filters. */
  facets: z
    .object({
      id: z.string(),
      label: z.string(),
      options: z.object({ value: z.string(), label: z.string(), count: z.number().int() }).array(),
    })
    .array(),
});
export type ProductList = z.infer<typeof productListSchema>;

// ---- admin.products.list

export const adminVariantSchema = z.object({
  variantId: z.string(),
  sku: z.string(),
  /** For example "18K yellow gold · US 6 (AU L½)". */
  options: z.string(),
  /** One per market the product is sold in. Null price: on request. */
  prices: z
    .object({
      marketId: z.string(),
      price: moneySchema.nullable(),
      source: priceSourceSchema.nullable(),
    })
    .array(),
  fulfilment: fulfilmentSchema,
  /** Null for made to order: only ready stock is counted. */
  stock: z.number().int().nullable(),
  weightGrams: z.number().nullable(),
});

export const adminProductSchema = z.object({
  productId: z.string(),
  slug: z.string(),
  name: z.string(),
  nameZh: z.string(),
  category: z.string(),
  metals: z.string().array(),
  collection: z.string().nullable(),
  status: productStatusSchema,
  markets: z.string().array(),
  variants: adminVariantSchema.array(),
  createdAt: z.iso.datetime(),
});
export type AdminProduct = z.infer<typeof adminProductSchema>;
