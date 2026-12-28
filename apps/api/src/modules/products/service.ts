import type { Locale } from "@homie/shared";
import type { AdminProduct, ProductList, ProductListInput } from "@homie/shared/schemas/catalogue";
import { TRPCError } from "@trpc/server";
import type { Attribute, Market, Product, Store, Variant } from "../../db/entities.js";
import { cached } from "../../lib/cache.js";
import { localise } from "../../lib/locale.js";
import { attributesOf, withSubcategories } from "../categories/service.js";
import { listStoreMarkets } from "../markets/service.js";
import { resolvePrice, type ResolvedPrice } from "./pricing.js";
import { loadCatalogue, type ProductWithVariants } from "./repository.js";

interface StoreContext {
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

/** Filters, sorts and counts in memory: the catalogue is a few hundred products (Tech Stack D14). */
export async function listProducts(
  { store, market, locale }: StoreContext,
  { category: categorySlug, filters, minPrice, maxPrice, sort, cursor, limit }: ProductListInput
): Promise<ProductList> {
  const { storeId } = store;
  const { categories, products } = await cached(`catalogue:${storeId}`, () =>
    loadCatalogue(storeId)
  );
  const top = categories.find(({ slug }) => slug === categorySlug);
  if (categorySlug !== undefined && !top) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Unknown category" });
  }
  const included = top ? withSubcategories(categories, top) : categories;
  const includedIds = new Set(included.map(({ categoryId }) => categoryId));

  const onSale = products
    .filter(
      ({ status, markets, categoryId }) =>
        status === "published" && markets.includes(market.marketId) && includedIds.has(categoryId)
    )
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
    items: found.slice(cursor, end).map(({ product, matching, price }) => {
      const category = categories.find(({ categoryId }) => categoryId === product.categoryId);
      return {
        productId: product.productId,
        slug: product.slug,
        name: localise(product.name, locale),
        category: {
          slug: category?.slug ?? "",
          name: category ? localise(category.name, locale) : "",
        },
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
      };
    }),
  };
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
function describe(attributes: Attribute[], values: Product["attributes"], locale: Locale) {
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

/** Every product of the store, drafts included. Not cached, so admins see changes at once. */
export async function listAdminProducts(store: Store): Promise<AdminProduct[]> {
  const [{ categories, products }, markets] = await Promise.all([
    loadCatalogue(store.storeId),
    listStoreMarkets(store),
  ]);
  return products.map((product) => {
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
      category:
        categories.find(({ categoryId }) => categoryId === product.categoryId)?.name.en ?? "",
      metals: valuesOf("metal"),
      collection: valuesOf("collection")[0] ?? null,
      tags: product.tags,
      media: product.media,
      status: product.status,
      markets: product.markets,
      createdAt: product.createdAt,
      variants: product.variants.map((variant) => toAdminVariant(variant, product, markets, read)),
    };
  });
}

function toAdminVariant(
  variant: Variant,
  product: ProductWithVariants,
  markets: Market[],
  read: (values: Product["attributes"]) => { value: string }[]
): AdminProduct["variants"][number] {
  return {
    variantId: variant.variantId,
    sku: variant.sku,
    options: read(variant.options)
      .map(({ value }) => value)
      .join(" · "),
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
  };
}
