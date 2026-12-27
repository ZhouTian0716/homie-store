import { expect, test } from "@playwright/test";
import { markets } from "../seed/stores.js";
import { resolvePrice } from "../src/modules/products/pricing.js";

const [au, cn] = markets as [(typeof markets)[0], (typeof markets)[0]];
const basePrice = { amount: 129900, currency: "AUD" as const };

test.describe("price", () => {
  test("uses the base price as it is in its own currency", () => {
    expect(resolvePrice({ basePrice }, au)).toEqual({ price: basePrice, source: "base" });
  });

  test("converts exactly, up to the next ¥10 and then ¥1 less", () => {
    // 1,299.00 × 4.62 = ¥6,001.38 → ¥6,010 → ¥6,009
    expect(resolvePrice({ basePrice }, cn)).toEqual({
      price: { amount: 600900, currency: "CNY" },
      source: "converted",
    });
    // 500.00 × 4.62 is exactly ¥2,310, so it is not rounded up again.
    const exact = { basePrice: { ...basePrice, amount: 50000 } };
    expect(resolvePrice(exact, cn)?.price.amount).toBe(230900);
  });

  test("a price set by hand wins", () => {
    const CN = { amount: 588800, currency: "CNY" as const };
    expect(resolvePrice({ basePrice, prices: { CN } }, cn)).toEqual({
      price: CN,
      source: "manual",
    });
  });

  test("is on request without any price, or when it can't be converted", () => {
    expect(resolvePrice({}, cn)).toBeNull();
    expect(resolvePrice({ basePrice: { ...basePrice, currency: "CNY" } }, au)).toBeNull();
  });
});
