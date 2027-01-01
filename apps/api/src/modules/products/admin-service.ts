import type { MarketId, Money } from "@homie/shared/schemas/catalogue";
import {
  mediaCacheControl,
  mediaFileRules,
  type AdminProduct,
  type AdminProductDetail,
  type AdminVariant,
  type ContentImageUploadInput,
  type Media,
  type MediaContentType,
  type ProductContentInput,
  type ProductCreateInput,
  type ProductUpdateInput,
  type VariantCreateInput,
  type VariantInput,
  type VariantUpdateInput,
} from "@homie/shared/schemas/product";
import { emptyRichText, type RichText } from "@homie/shared/schemas/rich-text";
import { TRPCError } from "@trpc/server";
import { randomUUID } from "node:crypto";
import type {
  Category,
  Market,
  Product,
  ProductContentDraft,
  PublishedProductContent,
  Store,
  Variant,
} from "../../db/entities.js";
import { productMediaFolder } from "../../lib/product-media.js";
import { createRichTextImageUpload } from "../../lib/rich-text-image.js";
import { createUploadUrl } from "../../lib/storage.js";
import { createUlid } from "../../lib/ulid.js";
import { listCategories } from "../categories/repository.js";
import { attributesOf, findInvalidValue } from "../categories/service.js";
import { listStoreMarkets } from "../markets/service.js";
import { resolvePrice } from "./pricing.js";
import {
  addRecords,
  getProduct,
  isSkuTaken,
  isSlugTaken,
  listContentDrafts,
  loadCatalogue,
  replaceProduct,
  replaceRecord,
  type ProductWithVariants,
} from "./repository.js";
import { describe } from "./service.js";

// Nothing here is cached, so admins see changes at once. Shoppers see them within a minute.
// Every save returns the whole product as the admin list shows it.

const languages = ["en", "zh-CN"] as const;

/** What a product's IDs refer to. */
interface Context {
  categories: Category[];
  markets: Market[];
}

async function loadContext(store: Store): Promise<Context> {
  const [categories, markets] = await Promise.all([
    listCategories(store.storeId),
    listStoreMarkets(store),
  ]);
  return { categories, markets };
}

/** Every product of the store, drafts included. */
export async function listAdminProducts(store: Store): Promise<AdminProduct[]> {
  const [{ categories, products }, markets] = await Promise.all([
    loadCatalogue(store.storeId),
    listStoreMarkets(store),
  ]);
  return products.map((product) => toAdminProduct(product, { categories, markets }));
}

/** One product with its long texts, for the edit page. */
export async function getAdminProduct(
  store: Store,
  productId: string
): Promise<AdminProductDetail> {
  const [product, context] = await Promise.all([findProduct(store, productId), loadContext(store)]);
  // After the product: if someone saves in between, the product's `updatedAt` is the older one, and
  // the API refuses to save over their change.
  const drafts = await listContentDrafts(productId);
  const read = (language: (typeof languages)[number]) => {
    const draft = drafts.find((item) => item.language === language);
    return {
      text: draft ? (JSON.parse(draft.content) as RichText) : emptyRichText,
      updatedAt: draft?.updatedAt ?? null,
      publishedAt: draft?.publishedAt ?? null,
    };
  };
  return {
    product: toAdminProduct(product, context),
    description: product.description.en,
    descriptionZh: product.description["zh-CN"] ?? "",
    content: { en: read("en"), "zh-CN": read("zh-CN") },
  };
}

export async function createProduct(
  store: Store,
  input: ProductCreateInput
): Promise<AdminProduct> {
  const { storeId } = store;
  const context = await loadContext(store);
  const { categoryId, markets, attributes, slug } = input;
  if (!context.categories.some((category) => category.categoryId === categoryId)) {
    fail("BAD_REQUEST", "Unknown category");
  }
  if (markets.some((id) => !context.markets.some(({ marketId }) => marketId === id))) {
    fail("BAD_REQUEST", "Unknown market");
  }
  const invalid = findInvalidValue(attributesOf(context.categories, categoryId), attributes);
  if (invalid) fail("BAD_REQUEST", `Invalid value for ${invalid}`);
  if (await isSlugTaken(storeId, slug)) {
    fail("CONFLICT", "Another product already uses this web address.");
  }

  const now = new Date().toISOString();
  const product: Product = {
    entityType: "Product",
    storeId,
    productId: createUlid(),
    categoryId,
    slug,
    status: "draft",
    name: { en: input.name, "zh-CN": input.nameZh || undefined },
    description: { en: input.description, "zh-CN": input.descriptionZh || undefined },
    markets,
    attributes,
    trade: {
      minOrderQty: input.minOrderQty,
      leadTimeDays: input.leadTimeDays,
      customOptions: [],
    },
    createdAt: now,
    updatedAt: now,
  };
  const variant = newVariant(product, input.variant);
  await checkVariant({ ...product, variants: [] }, variant, context);
  if (!(await addRecords([product, variant]))) fail("CONFLICT", "Please save again.");
  return toAdminProduct({ ...product, variants: [variant] }, context);
}

export async function updateProduct(
  store: Store,
  input: ProductUpdateInput
): Promise<AdminProduct> {
  const { productId, updatedAt, status, media } = input;
  const [current, context] = await Promise.all([findProduct(store, productId), loadContext(store)]);
  checkMedia(current, media);
  const { variants, ...product } = current;
  const saved: Product = {
    ...product,
    name: { ...product.name, en: input.name, "zh-CN": input.nameZh || undefined },
    description: {
      ...product.description,
      en: input.description,
      "zh-CN": input.descriptionZh || undefined,
    },
    status,
    media,
    updatedAt: new Date().toISOString(),
  };
  const contents = await contentChanges(saved, input.content);
  if (!(await replaceProduct(saved, { updatedAt }, contents))) failStale("product");
  return toAdminProduct({ ...saved, variants }, context);
}

/** What has to be written for each language: its draft, its published text, both or nothing. */
async function contentChanges(
  { storeId, productId, updatedAt }: Product,
  content: ProductContentInput
) {
  const drafts = await listContentDrafts(productId);
  return languages.flatMap((language) => {
    const draft = drafts.find((item) => item.language === language);
    const { text, publish } = content[language];
    const json = JSON.stringify(text);
    const isChanged = json !== (draft?.content ?? JSON.stringify(emptyRichText));
    const isLive = draft?.publishedAt === draft?.updatedAt; // also if there is nothing yet
    if (!isChanged && (!publish || isLive)) return [];

    const fields = { storeId, productId, language, content: json, updatedAt };
    const savedDraft: ProductContentDraft = {
      entityType: "ProductContentDraft",
      ...fields,
      publishedAt: publish ? updatedAt : (draft?.publishedAt ?? null),
      createdAt: draft?.createdAt ?? updatedAt,
    };
    const published: PublishedProductContent = {
      entityType: "PublishedProductContent",
      ...fields,
      createdAt: updatedAt,
    };
    return [
      { record: savedDraft, replaces: draft?.updatedAt },
      ...(publish ? [{ record: published, replaces: draft?.publishedAt ?? undefined }] : []),
    ];
  });
}

export async function createVariant(
  store: Store,
  { productId, variant: input }: VariantCreateInput
): Promise<AdminProduct> {
  const [product, context] = await Promise.all([findProduct(store, productId), loadContext(store)]);
  const variant = newVariant(product, input);
  await checkVariant(product, variant, context);
  if (!(await addRecords([variant]))) fail("CONFLICT", "Please save again.");
  return toAdminProduct({ ...product, variants: [...product.variants, variant] }, context);
}

export async function updateVariant(
  store: Store,
  { productId, variantId, updatedAt, variant: input }: VariantUpdateInput
): Promise<AdminProduct> {
  const [product, context] = await Promise.all([findProduct(store, productId), loadContext(store)]);
  const current = product.variants.find((item) => item.variantId === variantId);
  if (!current) fail("NOT_FOUND", "Unknown variant");
  // Prices for markets the product is not sold in are not in the form, so keep them.
  const hidden = Object.entries(current.prices ?? {}).filter(
    ([marketId]) => !product.markets.includes(marketId as MarketId)
  );
  const fields = toVariantFields(input);
  const variant: Variant = {
    ...current,
    ...fields,
    prices: { ...Object.fromEntries(hidden), ...fields.prices },
    updatedAt: new Date().toISOString(),
  };
  await checkVariant(product, variant, context);
  if (!(await replaceRecord(variant, { updatedAt }))) failStale("variant");
  const variants = product.variants.map((item) => (item === current ? variant : item));
  return toAdminProduct({ ...product, variants }, context);
}

interface MediaUploadInput {
  productId: string;
  contentType: MediaContentType;
  bytes: number;
}

/** A link for the browser to upload one file with. It is only shown once a product or variant saves it. */
export async function createMediaUpload(
  store: Store,
  { productId, contentType, bytes }: MediaUploadInput
) {
  const product = await findProduct(store, productId);
  const path = `${folderOf(product)}${randomUUID()}.${mediaFileRules[contentType].extension}`;
  const url = await createUploadUrl({
    bucket: "PRODUCT_MEDIA_BUCKET",
    path,
    contentType,
    cacheControl: mediaCacheControl,
    bytes,
  });
  return { path, url };
}

/** The same for an image in the product's content. */
export async function createContentImageUpload(
  store: Store,
  { productId, ...image }: ContentImageUploadInput
) {
  return createRichTextImageUpload(folderOf(await findProduct(store, productId)), image);
}

// ---- Checks. CONFLICT messages are shown to the admin; the others mean the form has a bug.

function fail(code: "BAD_REQUEST" | "CONFLICT" | "NOT_FOUND", message: string): never {
  throw new TRPCError({ code, message });
}

function failStale(what: "product" | "variant"): never {
  fail(
    "CONFLICT",
    `Someone else changed this ${what} after you opened it. Refresh the table, then edit it again.`
  );
}

async function findProduct({ storeId }: Store, productId: string): Promise<ProductWithVariants> {
  const product = await getProduct(productId);
  if (product?.storeId !== storeId) fail("NOT_FOUND", "Unknown product");
  return product;
}

const folderOf = ({ storeId, productId }: Product) => productMediaFolder(storeId, productId);

function checkMedia(product: Product, media: Media[] = []) {
  if (media.some(({ path }) => !path.startsWith(folderOf(product)))) {
    fail("BAD_REQUEST", "Media must be the product's own files");
  }
}

/** Checks a variant against its product and the product's other variants. */
async function checkVariant(
  product: ProductWithVariants,
  variant: Variant,
  { categories, markets }: Context
) {
  checkMedia(product, variant.media);

  const attributes = attributesOf(categories, product.categoryId);
  const invalid = findInvalidValue(attributes, variant.options);
  if (invalid) fail("BAD_REQUEST", `Invalid value for ${invalid}`);
  const optionIds = Object.keys(variant.options);
  if (optionIds.some((id) => id in product.attributes)) {
    fail("BAD_REQUEST", "An option can't also be the same for the whole product");
  }

  const others = product.variants.filter(({ variantId }) => variantId !== variant.variantId);
  const hasSameIds = ({ options }: Variant) =>
    Object.keys(options).length === optionIds.length && optionIds.every((id) => id in options);
  if (!others.every(hasSameIds)) {
    fail("BAD_REQUEST", "Every variant needs the same options");
  }
  if (others.some(({ options }) => optionIds.every((id) => options[id] === variant.options[id]))) {
    fail("CONFLICT", "Another variant of this product already has these options.");
  }

  for (const { marketId, currency } of markets) {
    const price = variant.prices?.[marketId];
    if (price && price.currency !== currency) fail("BAD_REQUEST", "Wrong currency for the market");
  }
  if (await isSkuTaken(product.storeId, variant.sku, variant.variantId)) {
    fail("CONFLICT", "Another variant already uses this SKU.");
  }
}

// ---- Between what is stored and what the admin portal uses

function toVariantFields(input: VariantInput) {
  const prices: Partial<Record<MarketId, Money>> = {};
  for (const { marketId, price } of input.prices) prices[marketId] = price;
  return {
    sku: input.sku,
    options: input.optionValues,
    basePrice: input.basePrice ?? undefined,
    prices,
    fulfilment: input.fulfilment,
    stock: input.stock ?? undefined,
    weightGrams: input.weightGrams ?? undefined,
    media: input.media,
  };
}

function newVariant({ storeId, productId }: Product, input: VariantInput): Variant {
  const now = new Date().toISOString();
  return {
    entityType: "Variant",
    storeId,
    productId,
    variantId: createUlid(),
    ...toVariantFields(input),
    createdAt: now,
    updatedAt: now,
  };
}

function toAdminProduct(
  product: ProductWithVariants,
  { categories, markets }: Context
): AdminProduct {
  const attributes = attributesOf(categories, product.categoryId);
  const read = (values: Product["attributes"]) => describe(attributes, values, "en-AU");
  const valuesOf = (id: string) => [
    ...new Set(
      [product.attributes, ...product.variants.map(({ options }) => options)]
        .flatMap(read)
        .filter((item) => item.id === id)
        .map(({ value }) => value)
    ),
  ];
  return {
    productId: product.productId,
    slug: product.slug,
    name: product.name.en,
    nameZh: product.name["zh-CN"] ?? "",
    categoryId: product.categoryId,
    category: categories.find(({ categoryId }) => categoryId === product.categoryId)?.name.en ?? "",
    metals: valuesOf("metal"),
    collection: valuesOf("collection")[0] ?? null,
    tags: product.tags,
    media: product.media,
    status: product.status,
    markets: product.markets,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    variants: product.variants.map((variant) => toAdminVariant(variant, product, markets, read)),
  };
}

function toAdminVariant(
  variant: Variant,
  product: Product,
  markets: Market[],
  read: (values: Product["attributes"]) => { value: string }[]
): AdminVariant {
  return {
    variantId: variant.variantId,
    sku: variant.sku,
    options: read(variant.options)
      .map(({ value }) => value)
      .join(" · "),
    optionValues: variant.options,
    basePrice: variant.basePrice ?? null,
    prices: markets
      .filter(({ marketId }) => product.markets.includes(marketId))
      .map((market) => {
        const resolved = resolvePrice(variant, market);
        return {
          marketId: market.marketId,
          price: resolved?.price ?? null,
          source: resolved?.source ?? null,
        };
      }),
    fulfilment: variant.fulfilment,
    stock: variant.stock ?? null,
    weightGrams: variant.weightGrams ?? null,
    media: variant.media,
    updatedAt: variant.updatedAt,
  };
}
