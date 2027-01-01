import { segmentFromLocale, type Locale } from "@homie/shared";

/** Address of a product's page, or of the whole storefront without a slug. */
export const storefrontPath = (locale: Locale, slug?: string) =>
  `/${segmentFromLocale(locale)}/storefront${slug ? `/${slug}` : ""}`;
