import { ENABLED_LOCALES, LOCALES, segmentFromLocale } from "@homie/shared";
import { Button, Link, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../../app/useLocale";
import { accountQuery } from "../../lib/account";
import { storefrontPath } from "../../storefront/storefrontPath";
import { countPieces } from "../cartLines";
import { cartKey, readCart } from "../cartStorage";

/** Also points to the carts of other markets, as switching language can look like losing a cart. */
export function EmptyCart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const accountId = useQuery(accountQuery).data?.id ?? null;
  const others = ENABLED_LOCALES.filter(
    (other) => LOCALES[other].market !== LOCALES[locale].market
  ).flatMap((other) => {
    const { market } = LOCALES[other];
    const number = countPieces(readCart(cartKey(accountId, market)));
    return number > 0 ? { other, market, number } : [];
  });

  return (
    <>
      <Typography sx={{ color: "text.secondary", mb: 3 }}>{t("cart.empty")}</Typography>
      {others.map(({ other, market, number }) => (
        <Typography key={other} sx={{ mb: 3 }}>
          <Link component={RouterLink} to={`/${segmentFromLocale(other)}/cart`} color="inherit">
            {t("cart.otherMarket", { number, market: t(`cart.markets.${market}`) })}
          </Link>
        </Typography>
      ))}
      <Button variant="contained" component={RouterLink} to={storefrontPath(locale)}>
        {t("cart.browse")}
      </Button>
    </>
  );
}
