import type { Entity } from "../src/db/entities.js";
import {
  categorySchema,
  marketSchema,
  productSchema,
  storeSchema,
  variantSchema,
} from "../src/db/entities.js";
import { attributesOf } from "../src/modules/categories/service.js";
import { categories } from "./categories.js";
import { productsWithVariants } from "./products.js";
import { markets, stores } from "./stores.js";

const schemas = {
  Market: marketSchema,
  Store: storeSchema,
  Category: categorySchema,
  Product: productSchema,
  Variant: variantSchema,
};

/** All demo records, checked. Throws before anything is written if one is wrong. */
export function buildSeed(): Entity[] {
  const categoryList = Object.values(categories);
  const records: Entity[] = [...markets, ...stores, ...categoryList, ...productsWithVariants];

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
  function checkValues(name: string, categoryId: string | null, values: object) {
    const attributes = attributesOf(categoryList, categoryId);
    for (const [id, value] of Object.entries(values)) {
      const attribute = attributes.find((item) => item.id === id);
      const valid =
        attribute?.type === "option"
          ? attribute.options.some((option) => option.value === value)
          : attribute?.type === "number" && typeof value === "number";
      if (!valid) throw new Error(`${name}: ${id} can't be "${value}" in its category`);
    }
  }
}

function claim(taken: Set<string>, name: string) {
  if (taken.has(name)) throw new Error(`Used twice: ${name}`);
  taken.add(name);
}
