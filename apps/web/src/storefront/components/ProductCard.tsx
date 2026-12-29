import type { ProductList } from "@homie/shared/schemas/product";
import { Card, CardContent, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useLocale } from "../../app/useLocale";
import { ProductImage } from "../../components/ProductImage";
import { formatPrice } from "../../lib/formatPrice";

export function ProductCard({ product }: { product: ProductList["items"][number] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { name, category, image, price, readyStock } = product;

  const priceText = () => {
    if (!price) return t("storefront.card.onRequest");
    const from = formatPrice(price.from, locale);
    return price.hasRange ? t("storefront.card.priceFrom", { price: from }) : from;
  };

  return (
    <Card component="article" variant="outlined" sx={{ height: "100%" }}>
      <ProductImage path={image?.path} alt={image?.description ?? name} />
      <CardContent>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {category.name}
        </Typography>
        <Typography variant="subtitle1" component="h2" sx={{ lineHeight: 1.3, mb: 1 }}>
          {name}
        </Typography>
        <Typography>{priceText()}</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {t(readyStock ? "storefront.card.readyStock" : "storefront.card.madeToOrder")}
        </Typography>
      </CardContent>
    </Card>
  );
}
