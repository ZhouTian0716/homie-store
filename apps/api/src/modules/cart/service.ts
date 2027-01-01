import type {
  CartLine,
  CartPreview,
  CartPreviewLine,
  CartProblem,
} from "@homie/shared/schemas/cart";
import type { Money } from "@homie/shared/schemas/catalogue";
import type { Variant } from "../../db/entities.js";
import { localise } from "../../lib/locale.js";
import { attributesOf } from "../categories/service.js";
import { resolvePrice } from "../products/pricing.js";
import {
  describe,
  getAvailability,
  getCatalogue,
  isOnSale,
  pickImage,
  type StoreContext,
} from "../products/service.js";

/**
 * What the cart would cost right now. Saves nothing and holds no stock. Stock and prices can be as
 * old as the cached catalogue, so checkout must read them again.
 */
export async function previewCart(
  { store, market, locale }: StoreContext,
  lines: CartLine[]
): Promise<CartPreview> {
  const { categories, products } = await getCatalogue(store.storeId);
  const onSale = new Map(
    products
      .filter((product) => isOnSale(product, market))
      .flatMap((product) =>
        product.variants.map((variant) => [variant.variantId, { product, variant }] as const)
      )
  );

  const previewed = lines.map((line): CartPreviewLine => {
    const found = onSale.get(line.variantId);
    if (!found) {
      const nothing = { product: null, unitPrice: null, lineTotal: null, maxQuantity: null };
      return { ...line, ...nothing, problem: "unavailable" };
    }
    const { product, variant } = found;
    const unitPrice = resolvePrice(variant, market)?.price ?? null;
    const problem = findProblem(variant, unitPrice, line.quantity);
    const attributes = attributesOf(categories, product.categoryId);
    return {
      ...line,
      product: {
        slug: product.slug,
        name: localise(product.name, locale),
        options: describe(attributes, variant.options, locale)
          .map(({ value }) => value)
          .join(" · "),
        image: pickImage(variant.media, locale) ?? pickImage(product.media, locale),
        leadTimeDays: product.trade.leadTimeDays,
        availability: getAvailability(variant),
      },
      unitPrice,
      lineTotal:
        unitPrice && !problem ? { ...unitPrice, amount: unitPrice.amount * line.quantity } : null,
      problem,
      maxQuantity: problem === "tooMany" ? (variant.stock ?? 0) : null,
    };
  });

  const amount = previewed.reduce((sum, { lineTotal }) => sum + (lineTotal?.amount ?? 0), 0);
  return { lines: previewed, subtotal: { amount, currency: market.currency } };
}

function findProblem(
  variant: Variant,
  unitPrice: Money | null,
  quantity: number
): CartProblem | null {
  if (getAvailability(variant) === "soldOut") return "soldOut";
  if (!unitPrice) return "noPrice";
  if (variant.fulfilment === "stock" && quantity > (variant.stock ?? 0)) return "tooMany";
  return null;
}
