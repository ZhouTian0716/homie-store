import type { VariantInput } from "@homie/shared/schemas/product";

/** What the form for a new variant starts with. */
export const emptyVariant: VariantInput = {
  sku: "",
  optionValues: {},
  basePrice: null,
  prices: [],
  fulfilment: "stock",
  stock: null,
  weightGrams: null,
  media: [],
};
