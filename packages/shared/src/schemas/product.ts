import { z } from "zod";
import { marketIdSchema, moneySchema, slugSchema, textSchema } from "./catalogue.js";
import { richTextImageUploadInputSchema, richTextSchema } from "./rich-text.js";

// Products and their variants: shared parts first, then the input and output of each API call.

export const productStatusSchema = z.enum(["draft", "published", "archived"]);

/**
 * Internal product tags. Only these codes are stored, so display labels can change without touching
 * the database. Before removing a code, remove it from every product: unknown codes fail to load.
 */
export const productTagSchema = z.enum(["A", "B", "C"]);
export type ProductTag = z.infer<typeof productTagSchema>;

export const skuSchema = z.string().regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/);

export const fulfilmentSchema = z.enum(["stock", "madeToOrder"]);

/** What we can change on a wholesale order. */
export const customOptionSchema = z.enum(["logo", "packaging", "metalColour", "engraving"]);

/** A picture or video of a product or variant. */
export const mediaSchema = z.object({
  type: z.enum(["image", "video"]),
  /** Path in the product media bucket, not a full address: the domain can change. */
  path: z.string().min(1),
  description: textSchema.optional(),
  /** The one that stands for the whole list, for example on a product card. */
  isCover: z.boolean(),
});
export type Media = z.infer<typeof mediaSchema>;

/** In display order. */
export const mediaListSchema = mediaSchema
  .array()
  .refine((list) => list.length === 0 || list.filter(({ isCover }) => isCover).length === 1, {
    message: "Exactly one item must be the cover",
  });

/**
 * Where a price came from: set by hand for the market, the base price as it is (same currency), or
 * the base price converted at the market's rate.
 */
export const priceSourceSchema = z.enum(["manual", "base", "converted"]);

/** As it was when the form opened. The API refuses to save over a newer version. */
const loadedUpdatedAt = z.iso.datetime();

// ---- products.list

export const defaultPageSize = 10;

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
    limit: z.number().int().min(1).max(60).default(defaultPageSize),
  })
  .prefault({});
export type ProductListInput = z.infer<typeof productListInputSchema>;

/** Readable text, such as "Metal" and "Platinum 950". */
const attributeTextSchema = z.object({ id: z.string(), label: z.string(), value: z.string() });

/** A picture with its description in the shopper's language. */
export const shopperImageSchema = z.object({
  path: z.string(),
  description: z.string().nullable(),
});

/** What a shopper sees in a listing. Fields that are not listed here never leave the API. */
export const productCardSchema = z.object({
  productId: z.string(),
  slug: z.string(),
  name: z.string(),
  category: z.object({ slug: z.string(), name: z.string() }),
  /** The cover, or the first picture if the cover is a video. Null without any pictures. */
  image: shopperImageSchema.nullable(),
  attributes: attributeTextSchema.array(),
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

// ---- products.bySlug

/** A picture or video with its description in the shopper's language. */
const shopperMediaSchema = mediaSchema.extend({ description: z.string().nullable() });
export type ShopperMedia = z.infer<typeof shopperMediaSchema>;

/** All a shopper may know about stock. The number stays private, because competitors look too. */
export const availabilitySchema = z.enum(["inStock", "fewLeft", "madeToOrder", "soldOut"]);

const shopperVariantSchema = z.object({
  variantId: z.string(),
  sku: z.string(),
  /** Attribute ID → value. The product's `options` have the text for both. */
  options: z.record(z.string(), z.string()),
  /** In the market's currency. Null means "price on request". */
  price: moneySchema.nullable(),
  availability: availabilitySchema,
  weightGrams: z.number().nullable(),
  /** Only what is specific to this variant. Often empty. */
  media: shopperMediaSchema.array(),
});
export type ShopperVariant = z.infer<typeof shopperVariantSchema>;

/** The product page. Fields that are not listed here never leave the API. */
export const productDetailSchema = z.object({
  productId: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.object({ slug: z.string(), name: z.string() }),
  /** The same for every variant. */
  attributes: attributeTextSchema.array(),
  /** Shared by all variants, in display order. */
  media: shopperMediaSchema.array(),
  /** What a shopper chooses between, such as ring size. Only choices that a variant has. */
  options: z
    .object({
      id: z.string(),
      label: z.string(),
      choices: z.object({ value: z.string(), label: z.string() }).array(),
    })
    .array(),
  /** At least one. */
  variants: shopperVariantSchema.array(),
  /** For wholesale orders only. */
  minOrderQty: z.number().int(),
  customOptions: customOptionSchema.array(),
  /** How long made to order takes. */
  leadTimeDays: z.number().int(),
  /** The long introduction. Null if none is published. */
  content: richTextSchema.nullable(),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;

// ---- admin.products.list

export const adminVariantSchema = z.object({
  variantId: z.string(),
  sku: z.string(),
  /** For example "18K yellow gold · US 6 (AU L½)". */
  options: z.string(),
  /** The same as stored: attribute ID → value. */
  optionValues: z.record(z.string(), z.string()),
  basePrice: moneySchema.nullable(),
  /** One per market the product is sold in. Null price: on request. */
  prices: z
    .object({
      marketId: marketIdSchema,
      price: moneySchema.nullable(),
      source: priceSourceSchema.nullable(),
    })
    .array(),
  fulfilment: fulfilmentSchema,
  /** Null for made to order: only ready stock is counted. */
  stock: z.number().int().nullable(),
  weightGrams: z.number().nullable(),
  /** Only what is specific to this variant, such as its metal colour. */
  media: mediaListSchema.optional(),
  /** When the variant was last saved. */
  updatedAt: z.iso.datetime(),
});

export const adminProductSchema = z.object({
  productId: z.string(),
  slug: z.string(),
  name: z.string(),
  nameZh: z.string(),
  categoryId: z.string(),
  category: z.string(),
  metals: z.string().array(),
  collection: z.string().nullable(),
  tags: productTagSchema.array().optional(),
  /** Shared by all variants. */
  media: mediaListSchema.optional(),
  status: productStatusSchema,
  markets: marketIdSchema.array(),
  variants: adminVariantSchema.array(),
  createdAt: z.iso.datetime(),
  /** When the product was last saved. */
  updatedAt: z.iso.datetime(),
});
export type AdminProduct = z.infer<typeof adminProductSchema>;
export type AdminVariant = AdminProduct["variants"][number];

// ---- admin.products.get

/** One of these per language. English is what a missing translation falls back to. */
const perLanguage = <T extends z.ZodType>(schema: T) => z.object({ en: schema, "zh-CN": schema });

/**
 * The long, formatted introduction of a product. `description` is the short one. Not part of the
 * lists, because it can be large. Each language has its own draft and published text.
 */
export const adminProductContentSchema = perLanguage(
  z.object({
    /** The draft. Shoppers see it only once it is published. */
    text: richTextSchema,
    /** Null until it is first saved. */
    updatedAt: z.iso.datetime().nullable(),
    /** The same as `updatedAt` if the draft is what shoppers see. Null if never published. */
    publishedAt: z.iso.datetime().nullable(),
  })
);
export type AdminProductContent = z.infer<typeof adminProductContentSchema>;

/** What the edit page needs. */
export const adminProductDetailSchema = z.object({
  product: adminProductSchema,
  description: z.string(),
  /** Empty if there is none. */
  descriptionZh: z.string(),
  content: adminProductContentSchema,
});
export type AdminProductDetail = z.infer<typeof adminProductDetailSchema>;

// ---- admin.products.createVariant, updateVariant

/** What an admin fills in for a variant. */
export const variantInputSchema = z
  .object({
    sku: skuSchema.max(60),
    /** Attribute ID → chosen value, e.g. `{ ringSize: "6" }`. Every variant has the same IDs. */
    optionValues: z.record(z.string().max(50), z.string().min(1).max(50)),
    /** Null: on request, except in markets with their own price. */
    basePrice: moneySchema.nullable(),
    /** Only prices set by hand. Other markets use the base price. */
    prices: z.object({ marketId: marketIdSchema, price: moneySchema }).array(),
    fulfilment: fulfilmentSchema,
    /** Null for made to order. */
    stock: z.number().int().nonnegative().nullable(),
    weightGrams: z.number().positive().nullable(),
    media: mediaListSchema,
  })
  .refine(({ fulfilment, stock }) => (fulfilment === "stock") === (stock !== null), {
    path: ["stock"],
    message: "Ready stock needs a quantity, and made to order must not have one",
  });
export type VariantInput = z.infer<typeof variantInputSchema>;

export const variantCreateInputSchema = z.object({
  productId: z.string(),
  variant: variantInputSchema,
});
export type VariantCreateInput = z.infer<typeof variantCreateInputSchema>;

export const variantUpdateInputSchema = variantCreateInputSchema.extend({
  variantId: z.string(),
  updatedAt: loadedUpdatedAt,
});
export type VariantUpdateInput = z.infer<typeof variantUpdateInputSchema>;

// ---- admin.products.create, update

const productTextFields = {
  name: z.string().trim().min(1).max(200),
  /** Empty if there is none. */
  nameZh: z.string().trim().max(200),
  /** The short introduction. The long one is the content. */
  description: z.string().trim().min(1).max(2000),
  /** Empty if there is none. */
  descriptionZh: z.string().trim().max(2000),
};

/** A new product starts as a draft. Its pictures are added afterwards, once it has an ID. */
export const productCreateInputSchema = z.object({
  ...productTextFields,
  slug: slugSchema.max(100),
  categoryId: z.string().min(1),
  markets: marketIdSchema.array().min(1),
  /** The same for every variant. What differs goes in the variants' `optionValues` instead. */
  attributes: z.record(z.string().max(50), z.union([z.string().min(1).max(50), z.number()])),
  minOrderQty: z.number().int().positive(),
  leadTimeDays: z.number().int().positive(),
  /** Every product has at least one. */
  variant: variantInputSchema,
});
export type ProductCreateInput = z.infer<typeof productCreateInputSchema>;

/** With `publish`, shoppers see the text at once. Without it, only the draft is saved. */
const productContentInputSchema = perLanguage(
  z.object({ text: richTextSchema, publish: z.boolean() })
);
export type ProductContentInput = z.infer<typeof productContentInputSchema>;

export const productUpdateInputSchema = z.object({
  ...productTextFields,
  productId: z.string(),
  updatedAt: loadedUpdatedAt,
  status: productStatusSchema,
  /** The whole list: anything left out is removed from the product. */
  media: mediaListSchema,
  content: productContentInputSchema,
});
export type ProductUpdateInput = z.infer<typeof productUpdateInputSchema>;

// ---- admin.products.createMediaUpload

const mediaContentTypeSchema = z.enum(["image/jpeg", "video/mp4", "video/webm"]);
export type MediaContentType = z.infer<typeof mediaContentTypeSchema>;

/** The website turns every picture into a JPEG before uploading it. Videos are uploaded as they are. */
export const mediaFileRules: Record<
  MediaContentType,
  { type: Media["type"]; extension: string; maxBytes: number }
> = {
  "image/jpeg": { type: "image", extension: "jpg", maxBytes: 5_000_000 },
  "video/mp4": { type: "video", extension: "mp4", maxBytes: 100_000_000 },
  "video/webm": { type: "video", extension: "webm", maxBytes: 100_000_000 },
};
/** Files are never replaced: a new file gets a new path, so browsers can keep them for a year. */
export const mediaCacheControl = "public, max-age=31536000, immutable";

export const mediaUploadInputSchema = z
  .object({
    productId: z.string(),
    contentType: mediaContentTypeSchema,
    /** Exact size of the file. S3 refuses an upload of any other size. */
    bytes: z.number().int().min(1),
  })
  .refine(({ contentType, bytes }) => bytes <= mediaFileRules[contentType].maxBytes, {
    path: ["bytes"],
    message: "The file is too big",
  });

export const mediaUploadSchema = z.object({
  /** Send the file here with PUT. Works for a few minutes. */
  url: z.url(),
  /** Save this in the product's `media` after the upload. */
  path: z.string(),
});

// ---- admin.products.createContentImageUpload

export const contentImageUploadInputSchema = richTextImageUploadInputSchema.safeExtend({
  productId: z.string(),
});
export type ContentImageUploadInput = z.infer<typeof contentImageUploadInputSchema>;
