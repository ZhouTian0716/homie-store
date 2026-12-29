import { defaultPageSize } from "@homie/shared/schemas/product";
import { Alert, Box, Button, Container, Pagination, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { FilterDrawer } from "../storefront/components/FilterDrawer";
import { ProductGrid } from "../storefront/components/ProductGrid";
import { SortSelect } from "../storefront/components/SortSelect";
import { StoreFilters } from "../storefront/components/StoreFilters";
import { useProductList } from "../storefront/useCatalogue";
import { useStorefrontParams } from "../storefront/useStorefrontParams";

/** Every product on sale, for anyone: no sign-in needed. */
export function StoreFrontPage() {
  const { t } = useTranslation();
  const params = useStorefrontParams();
  const { category, filters, sort, page, setSort, setPage } = params;
  const start = (page - 1) * defaultPageSize;
  const { data, isError, isPlaceholderData, refetch } = useProductList({
    category,
    filters,
    sort,
    cursor: start,
    limit: defaultPageSize,
  });
  const shown = data?.items.length ?? 0;
  const pageCount = Math.ceil((data?.total ?? 0) / defaultPageSize);
  const filterPanel = <StoreFilters facets={data?.facets ?? []} params={params} />;

  const turnPage = (next: number) => {
    setPage(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, md: 6 } }}>
      <Typography
        variant="h3"
        component="h1"
        sx={{ mb: 4, fontSize: { xs: "2rem", md: "2.5rem" } }}
      >
        {t("storefront.title")}
      </Typography>
      <Box sx={{ display: "flex", gap: 5, alignItems: "flex-start" }}>
        <Box
          component="aside"
          aria-label={t("storefront.filters")}
          sx={{ display: { xs: "none", md: "block" }, width: 240, flexShrink: 0 }}
        >
          {filterPanel}
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={2}
            useFlexGap
            sx={{ flexWrap: "wrap", alignItems: "center", mb: 3 }}
          >
            <FilterDrawer>{filterPanel}</FilterDrawer>
            <Typography role="status" variant="body2" sx={{ color: "text.secondary", flexGrow: 1 }}>
              {data &&
                shown > 0 &&
                t("storefront.showing", { from: start + 1, to: start + shown, total: data.total })}
            </Typography>
            <SortSelect value={sort} onChange={setSort} />
          </Stack>

          {isError ? (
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
          ) : (
            <ProductGrid products={data?.items} isUpdating={isPlaceholderData} />
          )}
          {data && shown === 0 && (
            <Typography sx={{ color: "text.secondary", py: 8, textAlign: "center" }}>
              {t("storefront.empty")}
            </Typography>
          )}

          {pageCount > 1 && (
            <Pagination
              aria-label={t("storefront.pages")}
              count={pageCount}
              page={page}
              onChange={(_, next) => turnPage(next)}
              sx={{ display: "flex", justifyContent: "flex-end", mt: 4 }}
            />
          )}
        </Box>
      </Box>
    </Container>
  );
}
