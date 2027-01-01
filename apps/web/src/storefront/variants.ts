import type { ProductDetail, ShopperVariant } from "@homie/shared/schemas/product";

/** Made to order has no stock limit. This only stops typing mistakes. */
const maxMadeToOrder = 999;

/** How many a shopper can choose. 0 means sold out. */
export const maxQuantity = ({ stock }: ShopperVariant) => stock ?? maxMadeToOrder;

/** What is chosen when the page opens: the first variant that can be bought. */
export const pickDefaultVariant = (variants: ShopperVariant[]) =>
  variants.find((variant) => maxQuantity(variant) > 0) ?? variants[0];

/**
 * The variant to show after choosing a value. Not every combination exists, so this keeps as many
 * of the other choices as possible.
 */
export function pickVariant(
  variants: ShopperVariant[],
  current: ShopperVariant,
  optionId: string,
  value: string
): ShopperVariant | undefined {
  const sharedChoices = ({ options }: ShopperVariant) =>
    Object.entries(options).filter(([id, chosen]) => current.options[id] === chosen).length;
  return variants
    .filter(({ options }) => options[optionId] === value)
    .sort((a, b) => sharedChoices(b) - sharedChoices(a))[0];
}

/** For example "18K yellow gold · US 6 (AU L½)". Empty if there is nothing to choose. */
export const describeVariant = (options: ProductDetail["options"], variant: ShopperVariant) =>
  options
    .flatMap(
      ({ id, choices }) => choices.find(({ value }) => value === variant.options[id])?.label ?? []
    )
    .join(" · ");
