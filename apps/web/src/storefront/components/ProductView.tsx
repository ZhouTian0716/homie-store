import type { ProductDetail } from "@homie/shared/schemas/product";
import { Add } from "@mui/icons-material";
import { Box, Button, Grid, Skeleton, Stack, Typography } from "@mui/material";
import { lazy, Suspense, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { findStartIndex, listGalleryItems } from "../gallery";
import { useSelection } from "../useSelection";
import { useVariantText } from "../useVariantText";
import { maxQuantity, pickVariant } from "../variants";
import { FactList } from "./FactList";
import { OptionPicker } from "./OptionPicker";
import { PriceSummary } from "./PriceSummary";
import { ProductGallery } from "./ProductGallery";
import { QuantityField } from "./QuantityField";
import { VariantTable } from "./VariantTable";

// Large, and many products have no long text.
const RichTextContent = lazy(() =>
  import("../../rich-text/RichTextContent").then((module) => ({ default: module.RichTextContent }))
);

/** Pictures on the left, and everything to choose and know on the right. */
export function ProductView({ product }: { product: ProductDetail }) {
  const { t } = useTranslation();
  const text = useVariantText(product.leadTimeDays);
  const { variants, options } = product;
  const gallery = listGalleryItems(product);
  const hasVariantMedia = variants.some(({ media }) => media.length > 0);
  const selection = useSelection(variants);
  const { lines, current: variant, addAnother } = selection;
  if (!variant) return null; // never happens: the API only sends products with variants

  const max = maxQuantity(variant);
  const quantity = lines.find((line) => line.variant === variant)?.quantity ?? 0;
  const variantAfter = (optionId: string, value: string) =>
    pickVariant(variants, variant, optionId, value);
  const isSoldOut = (optionId: string, value: string) => {
    const next = variantAfter(optionId, value);
    return next !== undefined && maxQuantity(next) === 0;
  };

  return (
    <>
      <Grid container spacing={{ xs: 3, md: 6 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
            {/* The key makes the gallery jump to the picture of a newly chosen variant. */}
            <ProductGallery
              key={hasVariantMedia ? variant.variantId : "shared"}
              media={gallery}
              startIndex={findStartIndex(gallery, variant)}
              productName={product.name}
            />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Stack spacing={3}>
            <div>
              <Typography
                variant="h3"
                component="h1"
                sx={{ fontSize: { xs: "1.75rem", md: "2.25rem" }, mb: 1 }}
              >
                {product.name}
              </Typography>
              <Typography variant="h5" component="p">
                {text.price(variant)}
              </Typography>
              <Typography sx={{ color: max > 0 ? "text.secondary" : "error.main" }}>
                {text.availability(variant)}
              </Typography>
            </div>
            <Typography sx={{ whiteSpace: "pre-line" }}>{product.description}</Typography>

            {options.map((option) => (
              <OptionPicker
                key={option.id}
                option={option}
                selected={variant.options[option.id]}
                isSoldOut={(value) => isSoldOut(option.id, value)}
                onSelect={(value) => {
                  const next = variantAfter(option.id, value);
                  if (next) selection.choose(next.variantId);
                }}
              />
            ))}
            {max > 0 && (
              <div>
                <Typography variant="subtitle2" component="h2" sx={{ mb: 1 }}>
                  {t("storefront.product.quantity")}
                </Typography>
                {/* The key forgets what was being typed for another variant. */}
                <QuantityField
                  key={variant.variantId}
                  label={t("storefront.product.quantity")}
                  value={quantity}
                  max={max}
                  onChange={selection.setQuantity}
                />
              </div>
            )}
            {variants.length > 1 && (
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<Add />}
                disabled={!addAnother || max === 0}
                onClick={addAnother}
                sx={{ alignSelf: "flex-start" }}
              >
                {t("storefront.product.addAnother")}
              </Button>
            )}
            <PriceSummary
              product={product}
              lines={lines}
              currentId={variant.variantId}
              onEdit={selection.edit}
              onRemove={selection.remove}
            />

            <Section title={t("storefront.product.details")}>
              <FactList
                facts={[
                  ...product.attributes,
                  ...(variant.weightGrams
                    ? [
                        {
                          label: t("storefront.product.weight"),
                          value: t("storefront.product.grams", { grams: variant.weightGrams }),
                        },
                      ]
                    : []),
                  { label: t("storefront.product.sku"), value: variant.sku },
                ]}
              />
            </Section>
            <Section title={t("storefront.product.variants")}>
              <VariantTable
                product={product}
                selectedIds={lines.map((line) => line.variant.variantId)}
              />
            </Section>
            <Section title={t("storefront.product.wholesale")}>
              <FactList
                facts={[
                  {
                    label: t("storefront.product.minOrder"),
                    value: t("storefront.product.pieces", { quantity: product.minOrderQty }),
                  },
                  {
                    label: t("storefront.product.leadTime"),
                    value: t("storefront.product.days", { days: product.leadTimeDays }),
                  },
                  ...(product.customOptions.length > 0
                    ? [
                        {
                          label: t("storefront.product.customise"),
                          value: product.customOptions
                            .map((option) => t(`storefront.product.custom.${option}`))
                            .join(" · "),
                        },
                      ]
                    : []),
                ]}
              />
            </Section>
          </Stack>
        </Grid>
      </Grid>

      {product.content && (
        <Box sx={{ maxWidth: 860, mx: "auto", mt: { xs: 5, md: 8 } }}>
          <Section title={t("storefront.product.about")}>
            <Suspense fallback={<Skeleton variant="rectangular" height={200} />}>
              <RichTextContent content={product.content} />
            </Suspense>
          </Section>
        </Box>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {children}
    </section>
  );
}
