import type { ProductList } from "@homie/shared/schemas/product";
import { Button, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { StorefrontParams } from "../useStorefrontParams";
import { CategoryFilter } from "./CategoryFilter";
import { FacetFilter } from "./FacetFilter";

/** Groups that start open. The rest open on click, so the list stays short. */
const openGroups = 2;

interface StoreFiltersProps {
  facets: ProductList["facets"];
  params: StorefrontParams;
}

export function StoreFilters({ facets, params }: StoreFiltersProps) {
  const { t } = useTranslation();
  const { category, filters, setCategory, toggleFilter, clearFilters } = params;
  const hasChoice = category !== undefined || Object.keys(filters).length > 0;

  return (
    <>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center", minHeight: 40, mb: 1 }}
      >
        <Typography variant="h6" component="h2">
          {t("storefront.filters")}
        </Typography>
        {hasChoice && (
          <Button size="small" color="inherit" onClick={clearFilters} sx={{ px: 1 }}>
            {t("storefront.clearFilters")}
          </Button>
        )}
      </Stack>
      <CategoryFilter selected={category} onSelect={setCategory} />
      {facets.map((facet, index) => (
        <FacetFilter
          key={facet.id}
          facet={facet}
          selected={filters[facet.id] ?? []}
          onToggle={(value) => toggleFilter(facet.id, value)}
          defaultExpanded={index < openGroups || facet.id in filters}
        />
      ))}
    </>
  );
}
