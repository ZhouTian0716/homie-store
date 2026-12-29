import type { Locale } from "@homie/shared";
import type { Money } from "@homie/shared/schemas/catalogue";

/** A price for shoppers, with cents only if there are any: "$1,299", "$19.99". */
export const formatPrice = ({ amount, currency }: Money, locale: Locale) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    trailingZeroDisplay: "stripIfInteger",
  }).format(amount / 100);
