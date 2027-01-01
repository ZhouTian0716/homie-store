import type { Locale } from "@homie/shared";
import { fewLeftAt } from "@homie/shared/cart";
import type {
  availabilitySchema,
  ProductDetail,
  ProductList,
  ProductListInput,
  ShopperMedia,
} from "@homie/shared/schemas/product";
import type { RichText } from "@homie/shared/schemas/rich-text";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import type { Attribute, Category, Market, Product, Store, Variant } from "../../db/entities.js";
import { cached } from "../../lib/cache.js";
import { localise } from "../../lib/locale.js";
import { attributesOf, withSubcategories } from "../categories/service.js";
import { resolvePrice, type ResolvedPrice } from "./pricing.js";
import { listPublishedContent, loadCatalogue } from "./repository.js";

export interface StoreContext {
  store: Store;
  market: Market;
  locale: Locale;
}

/** A variant with everything the filters need: its product's attributes and its own options. */
interface Candidate {
  values: Record<string, string | number>;
  price: ResolvedPrice | null;
  variant: Variant;
}

export const getCatalogue = (storeId: string) =>
  cached(`catalogue:${storeId}`, () => loadCatalogue(storeId));

export const isOnSale = ({ status, markets }: Product, { marketId }: Market) =>
  status === "published" && markets.includes(marketId);

/** Filters, sorts and counts in memory: the catalogue is a few hundred products (Tech Stack D14). */
export async function listProducts(
  { store, market, locale }: StoreContext,
  { category: categorySlug, filters, minPrice, maxPrice, sort, cursor, limit }: ProductListInput
): Promise<ProductList> {
  const { categories, products } = await getCatalogue(store.storeId);
  const top = categories.find(({ slug }) => slug === categorySlug);
  if (categorySlug !== undefined && !top) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Unknown category" });
  }
  const included = top ? withSubcategories(categories, top) : categories;
  const includedIds = new Set(included.map(({ categoryId }) => categoryId));

  const onSale = products
    .filter((product) => isOnSale(product, market) && includedIds.has(product.categoryId))
    .map((product) => ({
      product,
      candidates: product.variants.map((variant) => ({
        variant,
        values: { ...product.attributes, ...variant.options },
        price: resolvePrice(variant, market),
      })),
    }));

  /** One variant must match everything: "rose gold, size 7" is not a rose gold 6 and a silver 7. */
  const matches = ({ values, price }: Candidate, ignoredFilter?: string) =>
    Object.entries(filters).every(
      ([id, accepted]) => id === ignoredFilter || accepted.includes(String(values[id]))
    ) &&
    (minPrice === undefined || (price !== null && price.price.amount >= minPrice)) &&
    (maxPrice === undefined || (price !== null && price.price.amount <= maxPrice));

  const found = onSale
    .map(({ product, candidates }) => {
      const matching = candidates.filter((candidate) => matches(candidate));
      return { product, matching, price: cheapest(matching) };
    })
    .filter(({ matching }) => matching.length > 0);
  if (sort !== "newest") {
    const direction = sort === "priceAsc" ? 1 : -1;
    found.sort((a, b) => {
      // "On request" goes last either way.
      if (!a.price || !b.price) return Number(!a.price) - Number(!b.price);
      return direction * (a.price.from.amount - b.price.from.amount);
    });
  }

  const facets = mergeAttributes(
    included.flatMap(({ categoryId }) => attributesOf(categories, categoryId))
  ).map(({ id, label, options }) => ({
    id,
    label: localise(label, locale),
    options: options
      .map((option) => ({
        value: option.value,
        label: localise(option.label, locale),
        count: onSale.filter(({ candidates }) =>
          candidates.some((item) => item.values[id] === option.value && matches(item, id))
        ).length,
      }))
      .filter(({ value, count }) => count > 0 || filters[id]?.includes(value)),
  }));

  const end = cursor + limit;
  return {
    total: found.length,
    nextCursor: end < found.length ? end : null,
    facets: facets.filter(({ options }) => options.length > 0),
    items: found.slice(cursor, end).map(({ product, matching, price }) => ({
      productId: product.productId,
      slug: product.slug,
      name: localise(product.name, locale),
      category: describeCategory(categories, product, locale),
      image: pickImage(product.media, locale),
      attributes: describe(
        attributesOf(categories, product.categoryId),
        product.attributes,
        locale
      ),
      price,
      variantCount: product.variants.length,
      readyStock: matching.some(({ variant }) => (variant.stock ?? 0) > 0),
      minOrderQty: product.trade.minOrderQty,
      leadTimeDays: product.trade.leadTimeDays,
      createdAt: product.createdAt,
    })),
  };
}

/** Everything for the product page. Stock and prices can be as old as the cached catalogue. */
export async function getProductBySlug(
  { store, market, locale }: StoreContext,
  slug: string
): Promise<ProductDetail> {
  const { categories, products } = await getCatalogue(store.storeId);
  const product = products.find((item) => item.slug === slug && isOnSale(item, market));
  // Without variants there is nothing to buy, so the list leaves it out too.
  if (!product || product.variants.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Unknown product" });
  }
  const { productId, variants, trade } = product;
  const attributes = attributesOf(categories, product.categoryId);

  return {
    productId,
    slug,
    name: localise(product.name, locale),
    description: localise(product.description, locale),
    category: describeCategory(categories, product, locale),
    attributes: describe(attributes, product.attributes, locale),
    media: localiseMedia(product.media, locale),
    options: listChoices(attributes, variants, locale),
    variants: variants.map((variant) => ({
      variantId: variant.variantId,
      sku: variant.sku,
      options: variant.options,
      price: resolvePrice(variant, market)?.price ?? null,
      availability: getAvailability(variant),
      weightGrams: variant.weightGrams ?? null,
      media: localiseMedia(variant.media, locale),
    })),
    minOrderQty: trade.minOrderQty,
    customOptions: trade.customOptions,
    leadTimeDays: trade.leadTimeDays,
    content: await findContent(productId, locale),
  };
}

/** What shoppers may know about the stock. Never send them the number. */
export function getAvailability({
  fulfilment,
  stock = 0,
}: Pick<Variant, "fulfilment" | "stock">): z.infer<typeof availabilitySchema> {
  if (fulfilment === "madeToOrder") return "madeToOrder";
  if (stock === 0) return "soldOut";
  return stock <= fewLeftAt ? "fewLeft" : "inStock";
}

/** The published text in the shopper's language, else in English. */
async function findContent(productId: string, locale: Locale): Promise<RichText | null> {
  const published = await listPublishedContent(productId);
  // An editor that was emptied still saves an empty paragraph.
  const filled = published.filter(({ content }) => /"type":"(text|image)"/.test(content));
  const found =
    filled.find(({ language }) => language === locale) ??
    filled.find(({ language }) => language === "en");
  return found ? (JSON.parse(found.content) as RichText) : null;
}

/** The choices between the variants, in the category's order. */
function listChoices(attributes: Attribute[], variants: Variant[], locale: Locale) {
  return attributes.flatMap((attribute) => {
    if (attribute.type !== "option") return [];
    const { id, label, options } = attribute;
    const choices = options
      .filter(({ value }) => variants.some((variant) => variant.options[id] === value))
      .map((option) => ({ value: option.value, label: localise(option.label, locale) }));
    return choices.length > 0 ? { id, label: localise(label, locale), choices } : [];
  });
}

function describeCategory(categories: Category[], { categoryId }: Product, locale: Locale) {
  const category = categories.find((item) => item.categoryId === categoryId);
  return {
    slug: category?.slug ?? "",
    name: category ? localise(category.name, locale) : "",
  };
}

const localiseMedia = (media: Product["media"] = [], locale: Locale): ShopperMedia[] =>
  media.map(({ description, ...item }) => ({
    ...item,
    description: description ? localise(description, locale) : null,
  }));

/** The cover, or the first picture if the cover is a video. */
export function pickImage(media: Product["media"], locale: Locale) {
  const images = localiseMedia(media, locale).filter(({ type }) => type === "image");
  const image = images.find(({ isCover }) => isCover) ?? images[0];
  return image ? { path: image.path, description: image.description } : null;
}

function cheapest(candidates: Candidate[]) {
  const prices = candidates.flatMap(({ price }) => price ?? []);
  const [first, ...others] = prices.sort((a, b) => a.price.amount - b.price.amount);
  if (!first) return null;
  const hasRange = others.some(({ price }) => price.amount > first.price.amount);
  return { from: first.price, source: first.source, hasRange };
}

type OptionAttribute = Extract<Attribute, { type: "option" }>;

/** Attributes with fixed choices, once each. Choices from several categories are combined. */
function mergeAttributes(attributes: Attribute[]): OptionAttribute[] {
  const merged = new Map<string, OptionAttribute>();
  for (const attribute of attributes) {
    if (attribute.type !== "option") continue;
    const known = merged.get(attribute.id)?.options ?? [];
    const added = attribute.options.filter(({ value }) => !known.some((o) => o.value === value));
    merged.set(attribute.id, { ...attribute, options: [...known, ...added] });
  }
  return [...merged.values()];
}

/** Stored values as readable text, in the category's order: `metal: "platinum-950"` → "Platinum 950". */
export function describe(attributes: Attribute[], values: Product["attributes"], locale: Locale) {
  return attributes.flatMap((attribute) => {
    const { id, label } = attribute;
    const stored = values[id];
    if (stored === undefined) return [];
    const option =
      attribute.type === "option" ? attribute.options.find((o) => o.value === stored) : undefined;
    return {
      id,
      label: localise(label, locale),
      value: option ? localise(option.label, locale) : String(stored),
    };
  });
}
