import { Alert, Breadcrumbs, Button, Container, Grid, Link, Skeleton } from "@mui/material";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, useParams } from "react-router";
import { useLocale } from "../app/useLocale";
import { ProductView } from "../storefront/components/ProductView";
import { storefrontPath } from "../storefront/storefrontPath";
import { isNotFound, useProduct } from "../storefront/useCatalogue";
import { NotFoundPage } from "./NotFoundPage";

/** One product, for anyone: no sign-in needed. */
export function ProductPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { slug = "" } = useParams();
  const { data: product, error, isPending, refetch } = useProduct(slug);

  // Opened from a card further down the list, the page would otherwise start in the middle.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

  if (isNotFound(error)) return <NotFoundPage />;

  const storefront = storefrontPath(locale);
  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 } }}>
      <Breadcrumbs aria-label={t("storefront.product.path")} sx={{ mb: 3 }}>
        <Link component={RouterLink} to={storefront} color="inherit">
          {t("storefront.title")}
        </Link>
        {product && (
          <Link
            component={RouterLink}
            to={`${storefront}?category=${product.category.slug}`}
            color="inherit"
          >
            {product.category.name}
          </Link>
        )}
      </Breadcrumbs>
      {isPending && (
        <Grid
          container
          spacing={{ xs: 3, md: 6 }}
          role="status"
          aria-label={t("storefront.product.loading")}
        >
          {["pictures", "information"].map((side) => (
            <Grid key={side} size={{ xs: 12, md: 6 }}>
              <Skeleton variant="rectangular" height="auto" sx={{ aspectRatio: "1" }} />
            </Grid>
          ))}
        </Grid>
      )}
      {error && !product && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()}>
              {t("storefront.retry")}
            </Button>
          }
        >
          {t("storefront.loadError")}
        </Alert>
      )}
      {/* The key starts again with the default choices for another product. */}
      {product && <ProductView key={product.productId} product={product} />}
    </Container>
  );
}
