import type { PolicyId } from "@homie/shared/schemas/policy";
import type { Entity } from "./entities.js";

const policyPrefix = ({ type, locale }: PolicyId) => `POLICY#${type}#${locale}#`;

/** Every key in the table is built here (Tech Stack §3.3). */
export const keys = {
  market: (marketId: string) => ({ PK: `MARKET#${marketId}`, SK: "META" }),
  store: (storeId: string) => ({ PK: `STORE#${storeId}`, SK: "META" }),
  storePartition: (storeId: string) => `STORE#${storeId}`,
  categoryPrefix: "CAT#",
  policyDraft: (storeId: string, id: PolicyId) => ({
    PK: `STORE#${storeId}`,
    SK: `${policyPrefix(id)}DRAFT`,
  }),
  /** The rest of the sort key is the date it was published. */
  policyVersionPrefix: (id: PolicyId) => `${policyPrefix(id)}VERSION#`,
  /** A product and all its variants. */
  productPartition: (productId: string) => `PRODUCT#${productId}`,
  // The long texts of a product. Separate, so loading the product does not load them.
  contentDraftPartition: (productId: string) => `PRODUCT#${productId}#CONTENT-DRAFT`,
  publishedContentPartition: (productId: string) => `PRODUCT#${productId}#CONTENT`,
  /** GSI1: products in a category. The sort key starts with the status, then the date. */
  categoryProducts: (storeId: string, categoryId: string) => `STORE#${storeId}#CAT#${categoryId}`,
  /** GSI1: all variants of a store, by SKU. */
  storeVariants: (storeId: string) => `STORE#${storeId}#VARIANT`,
  /** GSI2: products by slug. */
  storeSlugs: (storeId: string) => `STORE#${storeId}#SLUG`,
};

/** A record with its keys, ready to store. Reading it back through its schema drops the keys. */
export function toItem(entity: Entity) {
  return { ...keysOf(entity), ...entity };
}

function keysOf(entity: Entity) {
  switch (entity.entityType) {
    case "Market":
      return keys.market(entity.marketId);
    case "Store":
      return keys.store(entity.storeId);
    case "Category":
      return {
        PK: keys.storePartition(entity.storeId),
        SK: `${keys.categoryPrefix}${entity.categoryId}`,
      };
    case "Product":
      return {
        PK: keys.productPartition(entity.productId),
        SK: "META",
        GSI1PK: keys.categoryProducts(entity.storeId, entity.categoryId),
        GSI1SK: `${entity.status.toUpperCase()}#${entity.createdAt}`,
        GSI2PK: keys.storeSlugs(entity.storeId),
        GSI2SK: entity.slug,
      };
    case "Variant":
      return {
        PK: keys.productPartition(entity.productId),
        SK: `VAR#${entity.variantId}`,
        GSI1PK: keys.storeVariants(entity.storeId),
        GSI1SK: entity.sku,
      };
    case "ProductContentDraft":
      return { PK: keys.contentDraftPartition(entity.productId), SK: entity.language };
    case "PublishedProductContent":
      return { PK: keys.publishedContentPartition(entity.productId), SK: entity.language };
    case "PolicyDraft":
      return keys.policyDraft(entity.storeId, entity);
    case "PolicyVersion":
      return {
        PK: keys.storePartition(entity.storeId),
        SK: `${keys.policyVersionPrefix(entity)}${entity.publishedAt}`,
      };
  }
}
