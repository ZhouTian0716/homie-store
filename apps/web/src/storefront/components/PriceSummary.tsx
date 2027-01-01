import { LOCALES } from "@homie/shared";
import type { ProductDetail } from "@homie/shared/schemas/product";
import { DeleteOutlined, EditOutlined } from "@mui/icons-material";
import { Box, Button, Divider, IconButton, Paper, Stack, Tooltip, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useLocale } from "../../app/useLocale";
import type { SelectedLine } from "../useSelection";
import { useVariantText } from "../useVariantText";
import { describeVariant } from "../variants";
import { FactList } from "./FactList";

interface PriceSummaryProps {
  product: ProductDetail;
  lines: SelectedLine[];
  /** The line that the option buttons change. */
  currentId: string;
  onEdit: (variantId: string) => void;
  onRemove: (variantId: string) => void;
}

/** What the shopper chose and what it costs, before adding it to the cart. */
export function PriceSummary({ product, lines, currentId, onEdit, onRemove }: PriceSummaryProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const text = useVariantText(product.leadTimeDays);
  const hasSeveral = lines.length > 1;

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label={t("storefront.product.summary")}
      sx={{ p: 2 }}
    >
      <Typography variant="subtitle1" component="h2">
        {t("storefront.product.summary")}
      </Typography>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {lines.map(({ variant, quantity }) => {
          const { variantId } = variant;
          const name = describeVariant(product.options, variant) || product.name;
          const isCurrent = variantId === currentId;
          return (
            <Stack
              key={variantId}
              component="li"
              direction="row"
              spacing={1}
              aria-current={hasSeveral && isCurrent}
              sx={{
                alignItems: "center",
                py: 1,
                // The marker shows which line the buttons above change.
                ...(hasSeveral && {
                  pl: 1.5,
                  borderLeft: 3,
                  borderColor: isCurrent ? "secondary.main" : "transparent",
                }),
              }}
            >
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="body2">{name}</Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {quantity > 0
                    ? t("storefront.product.each", { price: text.price(variant), quantity })
                    : t("storefront.product.soldOut")}
                </Typography>
              </Box>
              {quantity > 0 && variant.price && (
                <Typography variant="body2">{text.price(variant, quantity)}</Typography>
              )}
              {hasSeveral && (
                <Box sx={{ flexShrink: 0 }}>
                  <Tooltip title={t("storefront.product.edit", { name })}>
                    {/* The span lets the tooltip work while the button is disabled. */}
                    <span>
                      <IconButton
                        size="small"
                        aria-label={t("storefront.product.edit", { name })}
                        disabled={isCurrent}
                        onClick={() => onEdit(variantId)}
                      >
                        <EditOutlined fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title={t("storefront.product.remove", { name })}>
                    <IconButton
                      size="small"
                      aria-label={t("storefront.product.remove", { name })}
                      onClick={() => onRemove(variantId)}
                    >
                      <DeleteOutlined fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Stack>
          );
        })}
      </Box>
      <Divider sx={{ my: 1 }} />
      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: "baseline" }}
      >
        <Typography>{t("storefront.product.total")}</Typography>
        <Typography role="status" variant="h6" component="p" sx={{ textAlign: "right" }}>
          {text.total(lines)}
        </Typography>
      </Stack>
      {LOCALES[locale].market === "AU" && (
        // No GST amount: we can only charge it once registered (payment.md). Delivery has no price yet.
        <FactList
          facts={[
            { label: t("storefront.product.tax"), value: t("storefront.product.taxIncluded") },
            {
              label: t("storefront.product.delivery"),
              value: t("storefront.product.deliveryNotIncluded"),
            },
          ]}
        />
      )}
      {/* Turn this on once there is a cart, for lines with a quantity above 0. */}
      <Button fullWidth variant="contained" size="large" disabled sx={{ mt: 2 }}>
        {t("storefront.product.addToCart")}
      </Button>
      <Typography variant="caption" component="p" sx={{ color: "text.secondary", mt: 1 }}>
        {t("storefront.product.cartSoon")}
      </Typography>
    </Paper>
  );
}
