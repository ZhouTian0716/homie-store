import type { CartLine } from "@homie/shared/schemas/cart";
import { Alert, Button, Container, Grid, Snackbar, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { lineRemoved, lineRestored, selectCartKey, selectCartLines } from "../cart/cartSlice";
import { CartLines } from "../cart/components/CartLines";
import { CartTotal } from "../cart/components/CartTotal";
import { EmptyCart } from "../cart/components/EmptyCart";
import { useCartPreview } from "../cart/useCartPreview";
import { useCanBuy } from "../lib/account";
import { useAppDispatch, useAppSelector } from "../state/hooks";

const undoMs = 8000;

/** For guests and customers. Everyone can fill a cart, but checkout needs an account. */
export function CartPage() {
  const { t } = useTranslation();
  const key = useAppSelector(selectCartKey);
  const canBuy = useCanBuy();

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Typography variant="h4" component="h1" sx={{ mb: 2 }}>
        {t("cart.title")}
      </Typography>
      {!canBuy && <Alert severity="info">{t("cart.notForAdmins")}</Alert>}
      {/* The key forgets what can be undone when another account's or market's cart opens. */}
      {key && <Cart key={key} />}
    </Container>
  );
}

function Cart() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const { data: preview, isError, isPlaceholderData, refetch } = useCartPreview(lines);
  const [removed, setRemoved] = useState<{ line: CartLine; index: number }>();

  const remove = (line: CartLine) => {
    setRemoved({ line, index: lines.indexOf(line) });
    dispatch(lineRemoved(line));
  };
  const undo = () => {
    if (removed) dispatch(lineRestored(removed));
    setRemoved(undefined);
  };

  return (
    <>
      {lines.length === 0 && <EmptyCart />}
      {lines.length > 0 && isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              {t("storefront.retry")}
            </Button>
          }
        >
          {t("cart.loadError")}
        </Alert>
      )}
      {lines.length > 0 && !isError && (
        <Grid container spacing={{ xs: 3, md: 6 }}>
          <Grid size={{ xs: 12, md: 8 }}>
            <CartLines lines={lines} preview={preview} onRemove={remove} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            {preview && <CartTotal preview={preview} isUpdating={isPlaceholderData} />}
          </Grid>
        </Grid>
      )}
      <Snackbar
        // Starts the time again when another line is removed.
        key={removed?.line.variantId}
        open={removed !== undefined}
        autoHideDuration={undoMs}
        onClose={(_event, reason) => {
          if (reason !== "clickaway") setRemoved(undefined);
        }}
        message={t("cart.removed")}
        action={
          <Button color="inherit" size="small" onClick={undo}>
            {t("cart.undo")}
          </Button>
        }
      />
    </>
  );
}
