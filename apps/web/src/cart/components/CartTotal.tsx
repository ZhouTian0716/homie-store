import { segmentFromLocale } from "@homie/shared";
import type { CartPreview } from "@homie/shared/schemas/cart";
import { Button, Paper, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import type { AccountPageState } from "../../account/AccountPage";
import { useLocale } from "../../app/useLocale";
import { auth } from "../../config/api";
import { accountQuery } from "../../lib/account";
import { formatPrice } from "../../lib/formatPrice";
import { TaxAndDelivery } from "../../storefront/components/TaxAndDelivery";

interface CartTotalProps {
  preview: CartPreview;
  /** True while a change is being priced. */
  isUpdating: boolean;
}

/** What the cart costs, and the way to checkout. */
export function CartTotal({ preview, isUpdating }: CartTotalProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const isGuest = !useQuery(accountQuery).data;
  const hasProblem = preview.lines.some(({ problem }) => problem);
  const home = `/${segmentFromLocale(locale)}`;
  const returnHere: AccountPageState = { returnTo: `${home}/cart` };

  return (
    <Paper component="section" variant="outlined" aria-label={t("cart.total")} sx={{ p: 2 }}>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 1 }}
      >
        <Typography>{t("cart.subtotal")}</Typography>
        <Typography role="status" variant="h6" component="p" sx={{ opacity: isUpdating ? 0.5 : 1 }}>
          {formatPrice(preview.subtotal, locale)}
        </Typography>
      </Stack>
      <TaxAndDelivery />
      {isGuest && auth && !hasProblem ? (
        <Button
          fullWidth
          variant="contained"
          size="large"
          component={RouterLink}
          to={`${home}/account`}
          state={returnHere}
          sx={{ mt: 2 }}
        >
          {t("cart.signIn")}
        </Button>
      ) : (
        // Turn this on with checkout (Tech/Notes/cart-design.md, section 8).
        <Button fullWidth variant="contained" size="large" disabled sx={{ mt: 2 }}>
          {t("cart.checkout")}
        </Button>
      )}
      <Typography variant="caption" component="p" sx={{ color: "text.secondary", mt: 1 }}>
        {hasProblem ? t("cart.fixFirst") : t("cart.checkoutSoon")}
      </Typography>
    </Paper>
  );
}
