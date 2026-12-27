import { expect, test } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { toItem } from "../src/db/items.js";

test.describe("seed", () => {
  test("gives the same records every time, so seeding twice adds nothing", () => {
    expect(buildSeed()).toEqual(buildSeed());
  });

  test("marks every record as demo, and gives each its own key", () => {
    const records = buildSeed();
    expect(records.every(({ demo }) => demo)).toBe(true);
    const keys = records.map(toItem).map(({ PK, SK }) => `${PK} ${SK}`);
    expect(new Set(keys).size).toBe(records.length);
  });

  test("has 50 products across the four categories, each with a choice of variants", () => {
    const records = buildSeed();
    const products = records.filter((record) => record.entityType === "Product");
    const variants = records.filter((record) => record.entityType === "Variant");
    expect(products).toHaveLength(50);
    const perCategory: Record<string, number> = {};
    for (const { categoryId } of products) {
      perCategory[categoryId] = (perCategory[categoryId] ?? 0) + 1;
    }
    expect(Object.values(perCategory).sort()).toEqual([12, 12, 13, 13]);
    for (const { productId } of products) {
      expect(variants.filter((v) => v.productId === productId).length).toBeGreaterThan(1);
    }
  });
});
