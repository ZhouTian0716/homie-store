import { z } from "zod";
import {
  productContentDraftSchema,
  productSchema,
  publishedProductContentSchema,
  variantSchema,
  type Category,
  type Product,
  type ProductContentDraft,
  type PublishedProductContent,
  type Variant,
} from "../../db/entities.js";
import { keys, toItem } from "../../db/items.js";
import { putItems, queryAll } from "../../db/table.js";
import { listCategories } from "../categories/repository.js";

export interface ProductWithVariants extends Product {
  variants: Variant[];
}

export interface Catalogue {
  categories: Category[];
  products: ProductWithVariants[];
}

/**
 * Everything a store sells, including drafts: one query for the categories, one per category for
 * its products, and one for all variants. Fine for hundreds of products (Tech Stack D14).
 */
export async function loadCatalogue(storeId: string): Promise<Catalogue> {
  const [categories, variantItems] = await Promise.all([
    listCategories(storeId),
    queryIndex(keys.storeVariants(storeId)),
  ]);
  const productItems = await Promise.all(
    categories.map(({ categoryId }) => queryIndex(keys.categoryProducts(storeId, categoryId)))
  );
  const variants = variantSchema.array().parse(variantItems);
  const products = productSchema
    .array()
    .parse(productItems.flat())
    .map((product) => ({
      ...product,
      variants: variants.filter(({ productId }) => productId === product.productId),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { categories, products };
}

/** Always the latest version, unlike the lists above, whose index can lag behind for a moment. */
export async function getProduct(productId: string): Promise<ProductWithVariants | null> {
  const items = await queryAll({
    KeyConditionExpression: "PK = :pk",
    ExpressionAttributeValues: { ":pk": keys.productPartition(productId) },
    ConsistentRead: true,
  });
  const records = z.discriminatedUnion("entityType", [productSchema, variantSchema]).array();
  const found = records.parse(items);
  const product = found.find((record) => record.entityType === "Product");
  const variants = found.filter((record) => record.entityType === "Variant");
  return product ? { ...product, variants } : null;
}

/** False if someone else saved the record since it was read. */
export const replaceRecord = (record: Variant, previous: { updatedAt: string }) =>
  putItems([{ item: toItem(record), replaces: previous.updatedAt }]);

export async function listContentDrafts(productId: string): Promise<ProductContentDraft[]> {
  const items = await queryAll({
    KeyConditionExpression: "PK = :pk",
    ExpressionAttributeValues: { ":pk": keys.contentDraftPartition(productId) },
    ConsistentRead: true,
  });
  return productContentDraftSchema.array().parse(items);
}

/** What shoppers see: at most one text per language. */
export async function listPublishedContent(productId: string): Promise<PublishedProductContent[]> {
  const items = await queryAll({
    KeyConditionExpression: "PK = :pk",
    ExpressionAttributeValues: { ":pk": keys.publishedContentPartition(productId) },
  });
  return publishedProductContentSchema.array().parse(items);
}

/**
 * Saves a product with the contents that changed, or nothing at all. False if someone else saved
 * any of them since they were read.
 */
export const replaceProduct = (
  product: Product,
  previous: { updatedAt: string },
  contents: { record: ProductContentDraft | PublishedProductContent; replaces?: string }[]
) =>
  putItems([
    { item: toItem(product), replaces: previous.updatedAt },
    ...contents.map(({ record, replaces }) => ({ item: toItem(record), replaces })),
  ]);

export const addRecords = (records: (Product | Variant)[]) =>
  putItems(records.map((record) => ({ item: toItem(record) })));

export async function isSlugTaken(storeId: string, slug: string) {
  const items = await queryAll({
    IndexName: "GSI2",
    KeyConditionExpression: "GSI2PK = :pk AND GSI2SK = :sk",
    ExpressionAttributeValues: { ":pk": keys.storeSlugs(storeId), ":sk": slug },
  });
  return items.length > 0;
}

/** `variantId` is the variant that may have this SKU. */
export async function isSkuTaken(storeId: string, sku: string, variantId: string) {
  const items = await queryAll({
    IndexName: "GSI1",
    KeyConditionExpression: "GSI1PK = :pk AND GSI1SK = :sk",
    ExpressionAttributeValues: { ":pk": keys.storeVariants(storeId), ":sk": sku },
  });
  return variantSchema
    .array()
    .parse(items)
    .some((variant) => variant.variantId !== variantId);
}

const queryIndex = (partition: string) =>
  queryAll({
    IndexName: "GSI1",
    KeyConditionExpression: "GSI1PK = :pk",
    ExpressionAttributeValues: { ":pk": partition },
  });
