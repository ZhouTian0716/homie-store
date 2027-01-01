import { segmentFromLocale } from "@homie/shared";
import { ShoppingBagOutlined } from "@mui/icons-material";
import { Badge, IconButton, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../../app/useLocale";
import { useCanBuy } from "../../lib/account";
import { useAppSelector } from "../../state/hooks";
import { selectPieceCount } from "../cartSlice";

/** Opens the cart page, and shows how many pieces are in the cart. Not for admins. */
export function CartButton() {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = useAppSelector(selectPieceCount);
  const canBuy = useCanBuy();
  const label = number > 0 ? t("header.cartWithNumber", { number }) : t("header.cart");

  if (!canBuy) return null;
  return (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        component={RouterLink}
        to={`/${segmentFromLocale(locale)}/cart`}
        color="inherit"
      >
        <Badge badgeContent={number} color="secondary">
          <ShoppingBagOutlined />
        </Badge>
      </IconButton>
    </Tooltip>
  );
}
