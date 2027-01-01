import { segmentFromLocale } from "@homie/shared";
import { cartLimits } from "@homie/shared/cart";
import { Alert, Button, Divider, Skeleton, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../../app/useLocale";
import { SidePanel } from "../../components/SidePanel";
import { formatPrice } from "../../lib/formatPrice";
import { useAppSelector } from "../../state/hooks";
import type { CartLimit } from "../cartLines";
import { selectCartLines } from "../cartSlice";
import { useCartPreview } from "../useCartPreview";
import { CartLineSummary } from "./CartLineSummary";

interface AddedLinesProps {
  onClose: () => void;
  /** The variants that were just added. Shown with everything the cart has of them. */
  variantIds: string[];
  /** Set if not everything fitted in the cart. */
  limit: CartLimit | null;
}

/** Confirms what was added to the cart, without leaving the page. */
export function AddedPanel({ open, ...added }: AddedLinesProps & { open: boolean }) {
  const { t } = useTranslation();
  return (
    <SidePanel
      title={added.limit ? t("cart.title") : t("cart.added")}
      open={open}
      onClose={added.onClose}
    >
      <AddedLines {...added} />
    </SidePanel>
  );
}

/** A component of its own, so prices are only asked for while the panel is open. */
function AddedLines({ onClose, variantIds, limit }: AddedLinesProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { data, isError, refetch } = useCartPreview(useAppSelector(selectCartLines));
  const added = data?.lines.filter(({ variantId }) => variantIds.includes(variantId));

  return (
    <>
      {limit && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          {t(`cart.limits.${limit}`, { max: cartLimits[limit] })}
        </Alert>
      )}
      {isError && (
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
      {!data && !isError && <Skeleton variant="rectangular" height={96} />}
      {added?.map((line) => (
        <CartLineSummary key={line.variantId} line={line} />
      ))}
      {data && (
        <>
          <Divider />
          <Stack direction="row" sx={{ justifyContent: "space-between", py: 2 }}>
            <Typography>{t("cart.subtotal")}</Typography>
            <Typography role="status">{formatPrice(data.subtotal, locale)}</Typography>
          </Stack>
        </>
      )}
      <Stack spacing={1} sx={{ mt: 1 }}>
        <Button
          variant="contained"
          component={RouterLink}
          to={`/${segmentFromLocale(locale)}/cart`}
          onClick={onClose}
        >
          {t("cart.view")}
        </Button>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          {t("cart.keepShopping")}
        </Button>
      </Stack>
    </>
  );
}
