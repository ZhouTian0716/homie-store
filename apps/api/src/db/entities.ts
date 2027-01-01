import {
  buyingOptionsSchema,
  marketIdSchema,
  moneySchema,
  slugSchema,
  textSchema,
} from "@homie/shared/schemas/catalogue";
import { policyTypeSchema } from "@homie/shared/schemas/policy";
import {
  fulfilmentSchema,
  mediaListSchema,
  productStatusSchema,
  productTagSchema,
  skuSchema,
} from "@homie/shared/schemas/product";
import { z } from "zod";

// What is stored in the table (Tech Stack §3.3). Keys are added in items.ts.

export type Text = z.infer<typeof textSchema>;

const localeSchema = z.enum(["en-AU", "zh-CN", "en-US"]);
const idSchema = z.ulid();

/**
 * The editor's JSON (shared/schemas/rich-text), as text: DynamoDB allows 32 levels of nesting,
 * which a list inside a table can reach.
 */
const richTextJsonSchema = z.string();

const recordFields = {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** Written by the seed script. `--reset` deletes only these. */
  demo: z.boolean().optional(),
};

export const marketSchema = z.object({
  entityType: z.literal("Market"),
  marketId: marketIdSchema,
  name: textSchema,
  enabled: z.boolean(),
  currency: moneySchema.shape.currency,
  locales: localeSchema.array().min(1),
  defaultLocale: localeSchema,
  taxDisplay: z.enum(["inclusive", "exclusive"]),
  paymentProviders: z.enum(["stripe", "wechatpay", "alipay"]).array(),
  pricing: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("manual") }),
    z.object({
      mode: z.literal("converted"),
      baseCurrency: moneySchema.shape.currency,
      /** A decimal as text, so it is exact: "4.62" means 1 AUD = 4.62 CNY. */
      rate: z.string().regex(/^\d+(\.\d+)?$/),
      /** In minor units: round up to a multiple of `step`, then add `endWith`. */
      rounding: z.object({ step: z.number().int().positive(), endWith: z.number().int() }),
      rateUpdatedAt: z.iso.datetime(),
    }),
  ]),
  ...recordFields,
});
export type Market = z.infer<typeof marketSchema>;

export const storeSchema = z.object({
  entityType: z.literal("Store"),
  storeId: slugSchema,
  /** The API treats a `planned` store as if it did not exist. */
  status: z.enum(["active", "planned"]),
  name: textSchema,
  subdomain: slugSchema,
  branding: z.object({ wordmark: z.string() }),
  markets: marketIdSchema.array().min(1),
  defaultMarket: marketIdSchema,
  buyingOptions: z.partialRecord(marketIdSchema, buyingOptionsSchema),
  /** Null until the company is registered (Business Plan Q17, Q19). */
  business: z.object({
    legalName: z.string().nullable(),
    tradingName: z.string(),
    owners: z.string().array(),
    registration: z.object({ type: z.string(), number: z.string() }).nullable(),
    taxId: z.string().nullable(),
    address: z.string().nullable(),
    email: z.string().nullable(),
  }),
  demoMode: z.boolean(),
  ...recordFields,
});
export type Store = z.infer<typeof storeSchema>;

const attributeSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("option"),
    id: z.string(),
    label: textSchema,
    options: z.object({ value: z.string(), label: textSchema }).array().min(1),
  }),
  z.object({ type: z.literal("number"), id: z.string(), label: textSchema }),
]);
export type Attribute = z.infer<typeof attributeSchema>;

export const categorySchema = z.object({
  entityType: z.literal("Category"),
  storeId: slugSchema,
  categoryId: idSchema,
  parentId: idSchema.nullable(),
  slug: slugSchema,
  name: textSchema,
  sortOrder: z.number().int(),
  /** What products here can have. Subcategories inherit these and add their own. */
  attributes: attributeSchema.array(),
  ...recordFields,
});
export type Category = z.infer<typeof categorySchema>;

export const productSchema = z.object({
  entityType: z.literal("Product"),
  storeId: slugSchema,
  productId: idSchema,
  categoryId: idSchema,
  slug: slugSchema,
  status: productStatusSchema,
  name: textSchema,
  description: textSchema,
  markets: marketIdSchema.array().min(1),
  /** The same for every variant. What differs between variants is in their `options` instead. */
  attributes: z.record(z.string(), z.union([z.string(), z.number()])),
  trade: z.object({
    minOrderQty: z.number().int().positive(),
    leadTimeDays: z.number().int().positive(),
    customOptions: z.enum(["logo", "packaging", "metalColour", "engraving"]).array(),
  }),
  /** Shared by all variants. */
  media: mediaListSchema.optional(),
  /** Internal: for admins only. */
  tags: productTagSchema.array().optional(),
  /** Private: never send this to shoppers. */
  supplierId: idSchema.optional(),
  ...recordFields,
});
export type Product = z.infer<typeof productSchema>;

/** One version of a product that can be bought, such as "platinum, size 6". Not one physical piece. */
export const variantSchema = z
  .object({
    entityType: z.literal("Variant"),
    storeId: slugSchema,
    productId: idSchema,
    variantId: idSchema,
    sku: skuSchema,
    options: z.record(z.string(), z.string()),
    /** Without this or a price for the market, the price is "on request". */
    basePrice: moneySchema.optional(),
    /** Set by hand per market. These always win. */
    prices: z.partialRecord(marketIdSchema, moneySchema).optional(),
    fulfilment: fulfilmentSchema,
    /** How many pieces are on the shelf. Only for `stock`. */
    stock: z.number().int().nonnegative().optional(),
    weightGrams: z.number().positive().optional(),
    /** Only what is specific to this variant, such as its metal colour. */
    media: mediaListSchema.optional(),
    ...recordFields,
  })
  .refine(({ fulfilment, stock }) => (fulfilment === "stock") === (stock !== undefined), {
    path: ["stock"],
    message: "Ready stock needs a quantity, and made to order must not have one",
  });
export type Variant = z.infer<typeof variantSchema>;

/**
 * The long introduction of a product in one language. Not in the product itself, because every list
 * loads all products.
 */
const productContentFields = {
  storeId: slugSchema,
  productId: idSchema,
  language: z.enum(["en", "zh-CN"]),
  content: richTextJsonSchema,
};

/** The text that admins edit. Never send this to shoppers. */
export const productContentDraftSchema = z.object({
  entityType: z.literal("ProductContentDraft"),
  ...productContentFields,
  /** When it was last published. Null if never. */
  publishedAt: z.iso.datetime().nullable(),
  ...recordFields,
});
export type ProductContentDraft = z.infer<typeof productContentDraftSchema>;

/** The text that shoppers see. Publishing again replaces it. */
export const publishedProductContentSchema = z.object({
  entityType: z.literal("PublishedProductContent"),
  ...productContentFields,
  ...recordFields,
});
export type PublishedProductContent = z.infer<typeof publishedProductContentSchema>;

const policyFields = {
  storeId: slugSchema,
  type: policyTypeSchema,
  locale: localeSchema,
  title: z.string(),
  content: richTextJsonSchema,
};

/** The text of a policy that admins edit. Never send this to shoppers. */
export const policyDraftSchema = z.object({
  entityType: z.literal("PolicyDraft"),
  ...policyFields,
  /** When the latest version was published. Null if there is none. */
  publishedAt: z.iso.datetime().nullable(),
  ...recordFields,
});
export type PolicyDraft = z.infer<typeof policyDraftSchema>;

/** A published policy. Never changed, so we can show what applied on any date. */
export const policyVersionSchema = z.object({
  entityType: z.literal("PolicyVersion"),
  ...policyFields,
  publishedAt: z.iso.datetime(),
  ...recordFields,
});
export type PolicyVersion = z.infer<typeof policyVersionSchema>;

export type Entity =
  | Market
  | Store
  | Category
  | Product
  | Variant
  | ProductContentDraft
  | PublishedProductContent
  | PolicyDraft
  | PolicyVersion;
