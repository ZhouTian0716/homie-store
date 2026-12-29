import { List, ListItemButton, ListItemText, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useCategories } from "../useCatalogue";

interface CategoryFilterProps {
  selected: string | undefined;
  onSelect: (slug: string | undefined) => void;
}

export function CategoryFilter({ selected, onSelect }: CategoryFilterProps) {
  const { t } = useTranslation();
  const { data: tree = [] } = useCategories();
  // The top level ("All jewellery") is the same as "All products", so start one level down.
  const categories = tree.flatMap((top) => (top.children.length > 0 ? top.children : top));
  const options = [{ slug: undefined, name: t("storefront.allCategories") }, ...categories];

  return (
    <>
      <Typography variant="subtitle2" component="h3">
        {t("storefront.category")}
      </Typography>
      <List dense>
        {options.map(({ slug, name }) => (
          <ListItemButton
            key={slug ?? ""}
            component="button"
            selected={slug === selected}
            aria-pressed={slug === selected}
            onClick={() => onSelect(slug)}
            sx={{ width: "100%" }}
          >
            <ListItemText primary={name} />
          </ListItemButton>
        ))}
      </List>
    </>
  );
}
