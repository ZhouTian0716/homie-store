import type { CartPreviewLine } from "@homie/shared/schemas/cart";
import { Box, Button, Link, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../../app/useLocale";
import { ProductImage } from "../../components/ProductImage";
import { formatPrice } from "../../lib/formatPrice";
import { useAppDispatch } from "../../state/hooks";
import { storefrontPath } from "../../storefront/storefrontPath";
import { quantitySet } from "../cartSlice";

interface CartLineSummaryProps {
  line: CartPreviewLine;
  /** What changes the line. Without it, the quantity is shown as text. */
  controls?: ReactNode;
}

/** One line of the cart: what it is, what it costs, and why it cannot be bought if so. */
export function CartLineSummary({ line, controls }: CartLineSummaryProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const dispatch = useAppDispatch();
  const { variantId, product, quantity, unitPrice, lineTotal, problem, maxQuantity } = line;
  const price = unitPrice && formatPrice(unitPrice, locale);

  return (
    <Stack direction="row" spacing={2} sx={{ py: 1.5 }}>
      <Box sx={{ width: controls ? { xs: 72, sm: 104 } : 72, flexShrink: 0 }}>
        {/* The name is next to it, so screen readers can skip the picture. */}
        <ProductImage path={product?.image?.path} alt="" />
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between" }}>
          <Box sx={{ minWidth: 0 }}>
            {product && (
              <>
                <Link
                  component={RouterLink}
                  to={storefrontPath(locale, product.slug)}
                  color="inherit"
                  underline="hover"
                >
                  {product.name}
                </Link>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {product.options}
                </Typography>
              </>
            )}
            {price && (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {controls ? price : t("storefront.product.each", { price, quantity })}
              </Typography>
            )}
          </Box>
          {lineTotal && <Typography variant="body2">{formatPrice(lineTotal, locale)}</Typography>}
        </Stack>
        {problem && (
          <Typography variant="body2" sx={{ color: "error.main" }}>
            {t(`cart.problems.${problem}`, { max: maxQuantity })}
          </Typography>
        )}
        {maxQuantity !== null && (
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={() => dispatch(quantitySet({ variantId, quantity: maxQuantity }))}
            sx={{ mt: 1 }}
          >
            {t("cart.changeTo", { max: maxQuantity })}
          </Button>
        )}
        {controls}
      </Box>
    </Stack>
  );
}
