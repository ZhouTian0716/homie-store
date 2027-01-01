import { cartLimits } from "@homie/shared/cart";
import type { CartLine, CartPreview } from "@homie/shared/schemas/cart";
import { DeleteOutlined } from "@mui/icons-material";
import { Box, IconButton, Skeleton, Stack, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useAppDispatch } from "../../state/hooks";
import { QuantityField } from "../../storefront/components/QuantityField";
import { quantitySet } from "../cartSlice";
import { CartLineSummary } from "./CartLineSummary";

interface CartLinesProps {
  /** What is in the cart now. The prices can be a moment behind. */
  lines: CartLine[];
  preview: CartPreview | undefined;
  onRemove: (line: CartLine) => void;
}

/** Everything in the cart, with its quantity to change and a button to remove it. */
export function CartLines({ lines, preview, onRemove }: CartLinesProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();

  return (
    <Box component="ul" aria-label={t("cart.title")} sx={{ listStyle: "none", m: 0, p: 0 }}>
      {lines.map((line) => {
        const { variantId, quantity } = line;
        const priced = preview?.lines.find((item) => item.variantId === variantId);
        const { product, unitPrice, problem } = priced ?? {};
        const name = product
          ? [product.name, product.options].filter(Boolean).join(", ")
          : t("cart.problems.unavailable");
        const canChange = unitPrice && problem !== "soldOut";
        return (
          <Box component="li" key={variantId} sx={{ borderBottom: 1, borderColor: "divider" }}>
            {priced ? (
              <CartLineSummary
                line={{ ...priced, quantity }}
                controls={
                  <Stack
                    direction="row"
                    sx={{ alignItems: "center", justifyContent: "space-between", mt: 1 }}
                  >
                    {canChange ? (
                      <QuantityField
                        label={t("cart.quantityOf", { name })}
                        value={quantity}
                        max={cartLimits.maxQuantity}
                        onChange={(next) => dispatch(quantitySet({ variantId, quantity: next }))}
                      />
                    ) : (
                      <span />
                    )}
                    <Tooltip title={t("cart.remove")}>
                      <IconButton
                        aria-label={t("cart.removeName", { name })}
                        onClick={() => onRemove(line)}
                      >
                        <DeleteOutlined />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                }
              />
            ) : (
              <Skeleton variant="rectangular" height={104} sx={{ my: 1.5 }} />
            )}
          </Box>
        );
      })}
    </Box>
  );
}
