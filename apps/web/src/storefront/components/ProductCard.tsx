import type { ProductList } from "@homie/shared/schemas/product";
import { Card, CardContent, Link, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { useLocale } from "../../app/useLocale";
import { ProductImage } from "../../components/ProductImage";
import { formatPrice } from "../../lib/formatPrice";
import { storefrontPath } from "../storefrontPath";

export function ProductCard({ product }: { product: ProductList["items"][number] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { slug, name, category, image, price, readyStock } = product;

  const priceText = () => {
    if (!price) return t("storefront.card.onRequest");
    const from = formatPrice(price.from, locale);
    return price.hasRange ? t("storefront.card.priceFrom", { price: from }) : from;
  };

  return (
    <Card component="article" variant="outlined" sx={{ height: "100%", position: "relative" }}>
      <ProductImage path={image?.path} alt={image?.description ?? name} />
      <CardContent>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {category.name}
        </Typography>
        <Typography variant="subtitle1" component="h2" sx={{ lineHeight: 1.3, mb: 1 }}>
          {/* The link covers the whole card, but screen readers only hear the name. */}
          <Link
            component={RouterLink}
            to={storefrontPath(locale, slug)}
            color="inherit"
            underline="hover"
            sx={{ "&::after": { content: '""', position: "absolute", inset: 0 } }}
          >
            {name}
          </Link>
        </Typography>
        <Typography>{priceText()}</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {t(readyStock ? "storefront.card.readyStock" : "storefront.card.madeToOrder")}
        </Typography>
      </CardContent>
    </Card>
  );
}
