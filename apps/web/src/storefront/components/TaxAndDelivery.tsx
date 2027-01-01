import { LOCALES } from "@homie/shared";
import { useTranslation } from "react-i18next";
import { useLocale } from "../../app/useLocale";
import { FactList } from "./FactList";

/** What a total does and does not include. Only for Australia so far. */
export function TaxAndDelivery() {
  const { t } = useTranslation();
  if (LOCALES[useLocale()].market !== "AU") return null;
  // No GST amount: we can only charge it once registered (payment.md). Delivery has no price yet.
  return (
    <FactList
      facts={[
        { label: t("storefront.product.tax"), value: t("storefront.product.taxIncluded") },
        {
          label: t("storefront.product.delivery"),
          value: t("storefront.product.deliveryNotIncluded"),
        },
      ]}
    />
  );
}
