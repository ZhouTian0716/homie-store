import type { ProductDetail } from "@homie/shared/schemas/product";
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useVariantText } from "../useVariantText";
import { describeVariant } from "../variants";

/** Too wide for phones. The details show the SKU of the chosen variant. */
const skuColumn = { display: { xs: "none", sm: "table-cell" }, whiteSpace: "nowrap" };

interface VariantTableProps {
  product: ProductDetail;
  selectedIds: string[];
}

/** Every variant with its price and availability, to compare them at a glance. */
export function VariantTable({ product, selectedIds }: VariantTableProps) {
  const { t } = useTranslation();
  const text = useVariantText(product.leadTimeDays);

  return (
    <TableContainer>
      <Table size="small" aria-label={t("storefront.product.variants")}>
        <TableHead>
          <TableRow>
            <TableCell>{t("storefront.product.option")}</TableCell>
            <TableCell sx={skuColumn}>{t("storefront.product.sku")}</TableCell>
            <TableCell align="right">{t("storefront.product.price")}</TableCell>
            <TableCell>{t("storefront.product.availability")}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {product.variants.map((variant) => (
            <TableRow key={variant.variantId} selected={selectedIds.includes(variant.variantId)}>
              <TableCell component="th" scope="row">
                {describeVariant(product.options, variant) || t("storefront.product.standard")}
              </TableCell>
              <TableCell sx={skuColumn}>{variant.sku}</TableCell>
              <TableCell align="right">{text.price(variant)}</TableCell>
              <TableCell>{text.availability(variant)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
