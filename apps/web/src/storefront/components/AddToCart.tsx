import { Button, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { findLimit, type CartLimit } from "../../cart/cartLines";
import { linesAdded, selectCartKey, selectCartLines } from "../../cart/cartSlice";
import { AddedPanel } from "../../cart/components/AddedPanel";
import { useCanBuy } from "../../lib/account";
import { useAppDispatch, useAppSelector } from "../../state/hooks";
import { useStoreInfo } from "../useCatalogue";
import type { SelectedLine } from "../useSelection";

/** Adds every chosen variant that has a price and is in stock. Nothing if the market has no cart. */
export function AddToCart({ lines }: { lines: SelectedLine[] }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { data: store } = useStoreInfo();
  const canBuy = useCanBuy();
  const isReady = useAppSelector(selectCartKey) !== null;
  const cartLines = useAppSelector(selectCartLines);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<{ variantIds: string[]; limit: CartLimit | null }>({
    variantIds: [],
    limit: null,
  });
  if (store?.buyingOptions.cart === false) return null;
  if (!canBuy) {
    return (
      <Typography variant="body2" sx={{ color: "text.secondary", mt: 2 }}>
        {t("cart.notForAdmins")}
      </Typography>
    );
  }

  const available = lines.filter(({ quantity }) => quantity > 0);
  const chosen = available
    .filter(({ variant }) => variant.price)
    .map(({ variant: { variantId }, quantity }) => ({ variantId, quantity }));

  const add = () => {
    setAdded({
      variantIds: chosen.map(({ variantId }) => variantId),
      limit: findLimit(cartLines, chosen),
    });
    dispatch(linesAdded(chosen));
    setOpen(true);
  };

  return (
    <>
      <Button
        fullWidth
        variant="contained"
        size="large"
        disabled={!isReady || chosen.length === 0}
        onClick={add}
        sx={{ mt: 2 }}
      >
        {t("storefront.product.addToCart")}
      </Button>
      {/* "Contact us" takes the place of this once that page exists. */}
      {chosen.length < available.length && (
        <Typography variant="caption" component="p" sx={{ color: "text.secondary", mt: 1 }}>
          {t("storefront.product.notInCart")}
        </Typography>
      )}
      <AddedPanel open={open} onClose={() => setOpen(false)} {...added} />
    </>
  );
}
