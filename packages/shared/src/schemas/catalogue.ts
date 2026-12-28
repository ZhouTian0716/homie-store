import { z } from "zod";

/** Text per language. `en` is always there, and is what missing translations fall back to. */
export const textSchema = z.object({
  en: z.string().min(1),
  "zh-CN": z.string().min(1).optional(),
  "en-US": z.string().min(1).optional(),
});

/** Money is always in minor units (cents, fen) with its currency. Never a bare number. */
export const moneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.enum(["AUD", "CNY"]),
});
export type Money = z.infer<typeof moneySchema>;

export const marketIdSchema = z.enum(["AU", "CN"]);
export type MarketId = z.infer<typeof marketIdSchema>;

/** For web addresses: `classic-solitaire-ring`. */
export const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const buyingOptionsSchema = z.object({
  cart: z.boolean(),
  quote: z.boolean(),
  customDesign: z.boolean(),
});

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
  marketId: marketIdSchema,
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

// ---- admin.categories.list

export const adminCategorySchema = z.object({
  categoryId: z.string(),
  name: z.string(),
  /** What products here can have, including what the category inherits. */
  attributes: z
    .object({
      id: z.string(),
      label: z.string(),
      type: z.enum(["option", "number"]),
      /** Empty for numbers. */
      options: z.object({ value: z.string(), label: z.string() }).array(),
    })
    .array(),
});
export type AdminCategory = z.infer<typeof adminCategorySchema>;
