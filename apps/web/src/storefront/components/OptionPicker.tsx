import type { ProductDetail } from "@homie/shared/schemas/product";
import { Box, ToggleButton, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

interface OptionPickerProps {
  option: ProductDetail["options"][number];
  selected: string | undefined;
  /** Sold-out choices can still be opened, to see their price and pictures. */
  isSoldOut: (value: string) => boolean;
  onSelect: (value: string) => void;
}

/** Buttons for one thing to choose, such as ring size. */
export function OptionPicker({ option, selected, isSoldOut, onSelect }: OptionPickerProps) {
  const { t } = useTranslation();
  const { label, choices } = option;

  return (
    <div>
      <Typography variant="subtitle2" component="h2" sx={{ mb: 1 }}>
        {label}
      </Typography>
      <Box role="group" aria-label={label} sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {choices.map(({ value, label: text }) => (
          <ToggleButton
            key={value}
            value={value}
            size="small"
            color="secondary"
            selected={value === selected}
            onChange={() => onSelect(value)}
            sx={{ px: 2, textTransform: "none", color: "text.primary" }}
          >
            {isSoldOut(value) ? `${text} (${t("storefront.product.soldOut")})` : text}
          </ToggleButton>
        ))}
      </Box>
    </div>
  );
}
