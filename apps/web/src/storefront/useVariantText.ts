import type { ShopperVariant } from "@homie/shared/schemas/product";
import { useTranslation } from "react-i18next";
import { useLocale } from "../app/useLocale";
import { formatPrice } from "../lib/formatPrice";
import type { SelectedLine } from "./useSelection";

/** Prices and availability in words. */
export function useVariantText(leadTimeDays: number) {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    price: ({ price }: ShopperVariant, quantity = 1) =>
      price
        ? formatPrice({ ...price, amount: price.amount * quantity }, locale)
        : t("storefront.card.onRequest"),
    /** Of everything chosen. Prices on request are named, because they are not in the amount. */
    total: (lines: SelectedLine[]) => {
      const available = lines.filter(({ quantity }) => quantity > 0);
      if (available.length === 0) return t("storefront.product.soldOut");
      const priced = available.flatMap(({ variant: { price }, quantity }) =>
        price ? { ...price, amount: price.amount * quantity } : []
      );
      const [first] = priced;
      if (!first) return t("storefront.card.onRequest");
      const amount = priced.reduce((sum, price) => sum + price.amount, 0);
      const price = formatPrice({ ...first, amount }, locale);
      return priced.length < available.length
        ? t("storefront.product.plusOnRequest", { price })
        : price;
    },
    availability: ({ stock }: ShopperVariant) => {
      if (stock === null) return t("storefront.product.madeToOrder", { days: leadTimeDays });
      if (stock === 0) return t("storefront.product.soldOut");
      return t("storefront.product.inStock", { stock });
    },
  };
}
