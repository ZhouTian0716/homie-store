import type { Money } from "@homie/shared/schemas/catalogue";
import type { priceSourceSchema } from "@homie/shared/schemas/product";
import type { z } from "zod";
import type { Market, Variant } from "../../db/entities.js";

export interface ResolvedPrice {
  price: Money;
  source: z.infer<typeof priceSourceSchema>;
}

/**
 * The only place prices are worked out: the market's own price, else the base price if it is
 * already in the market's currency, else the base price converted. Null means "on request".
 */
export function resolvePrice(
  { prices, basePrice }: Pick<Variant, "prices" | "basePrice">,
  { marketId, currency, pricing }: Pick<Market, "marketId" | "currency" | "pricing">
): ResolvedPrice | null {
  const manual = prices?.[marketId];
  if (manual) return { price: manual, source: "manual" };
  if (!basePrice) return null;
  if (basePrice.currency === currency) return { price: basePrice, source: "base" };
  if (pricing.mode !== "converted" || pricing.baseCurrency !== basePrice.currency) return null;
  const amount = convert(basePrice.amount, pricing.rate, pricing.rounding);
  return { price: { amount, currency }, source: "converted" };
}

/** Whole numbers only, because decimals like 4.62 are not exact in JavaScript. */
function convert(
  amount: number,
  rate: string,
  { step, endWith }: { step: number; endWith: number }
) {
  if (amount === 0) return 0;
  const [whole = "0", decimals = ""] = rate.split(".");
  const scaled = BigInt(amount) * BigInt(whole + decimals);
  const scaledStep = BigInt(step) * 10n ** BigInt(decimals.length);
  const steps = (scaled + scaledStep - 1n) / scaledStep; // rounded up
  return Number(steps) * step + endWith;
}
