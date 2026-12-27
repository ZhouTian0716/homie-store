import {
  productSchema,
  variantSchema,
  type Category,
  type Product,
  type Variant,
} from "../../db/entities.js";
import { keys } from "../../db/items.js";
import { queryAll } from "../../db/table.js";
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

const queryIndex = (partition: string) =>
  queryAll({
    IndexName: "GSI1",
    KeyConditionExpression: "GSI1PK = :pk",
    ExpressionAttributeValues: { ":pk": partition },
  });
