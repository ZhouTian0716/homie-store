import { MenuItem, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import { sortOptions, type Sort } from "../useStorefrontParams";

interface SortSelectProps {
  value: Sort;
  onChange: (sort: Sort) => void;
}

export function SortSelect({ value, onChange }: SortSelectProps) {
  const { t } = useTranslation();
  return (
    <TextField
      select
      size="small"
      id="storefront-sort"
      label={t("storefront.sort.label")}
      value={value}
      onChange={(event) => onChange(event.target.value as Sort)}
      sx={{ minWidth: 180 }}
    >
      {sortOptions.map((option) => (
        <MenuItem key={option} value={option}>
          {t(`storefront.sort.${option}`)}
        </MenuItem>
      ))}
    </TextField>
  );
}
