import type { Entity } from "../src/db/entities.js";
import {
  categorySchema,
  marketSchema,
  policyDraftSchema,
  policyVersionSchema,
  productContentDraftSchema,
  productSchema,
  publishedProductContentSchema,
  storeSchema,
  variantSchema,
} from "../src/db/entities.js";
import { attributesOf, findInvalidValue } from "../src/modules/categories/service.js";
import { categories } from "./categories.js";
import { policies } from "./policies.js";
import { productsWithVariants } from "./products.js";
import { markets, stores } from "./stores.js";

const schemas = {
  Market: marketSchema,
  Store: storeSchema,
  Category: categorySchema,
  Product: productSchema,
  Variant: variantSchema,
  ProductContentDraft: productContentDraftSchema,
  PublishedProductContent: publishedProductContentSchema,
  PolicyDraft: policyDraftSchema,
  PolicyVersion: policyVersionSchema,
};

/** All demo records, checked. Throws before anything is written if one is wrong. */
export function buildSeed(): Entity[] {
  const categoryList = Object.values(categories);
  const records: Entity[] = [
    ...markets,
    ...stores,
    ...categoryList,
    ...productsWithVariants,
    ...policies,
  ];

  const productCategory = new Map<string, string>();
  const unique = new Set<string>();
  for (const record of records) {
    schemas[record.entityType].parse(record);
    if (record.entityType === "Product") {
      claim(unique, record.slug);
      productCategory.set(record.productId, record.categoryId);
      checkValues(record.slug, record.categoryId, record.attributes);
    }
    if (record.entityType === "Variant") {
      claim(unique, record.sku);
      checkValues(record.sku, productCategory.get(record.productId) ?? null, record.options);
    }
  }
  return records;

  /** Values must be among the choices the category offers. */
  function checkValues(
    name: string,
    categoryId: string | null,
    values: Record<string, string | number>
  ) {
    const invalid = findInvalidValue(attributesOf(categoryList, categoryId), values);
    if (invalid) throw new Error(`${name}: ${invalid} can't be "${values[invalid]}" here`);
  }
}

function claim(taken: Set<string>, name: string) {
  if (taken.has(name)) throw new Error(`Used twice: ${name}`);
  taken.add(name);
}
