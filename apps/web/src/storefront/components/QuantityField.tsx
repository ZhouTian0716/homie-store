import { Add, Remove } from "@mui/icons-material";
import { IconButton, Stack, TextField, Tooltip } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface QuantityFieldProps {
  /** For screen readers. Says what the quantity is of if there are several on the page. */
  label: string;
  value: number;
  max: number;
  onChange: (quantity: number) => void;
}

/** A whole number from 1 to `max`, typed or changed one at a time. */
export function QuantityField({ label, value, max, onChange }: QuantityFieldProps) {
  const { t } = useTranslation();
  /** What is being typed. It can be empty for a moment, unlike the quantity. */
  const [draft, setDraft] = useState<string>();

  const type = (text: string) => {
    const digits = text.replace(/\D/g, "");
    const quantity = Math.min(Number(digits), max);
    setDraft(digits && String(quantity));
    if (quantity > 0) onChange(quantity);
  };

  return (
    <Stack
      role="group"
      aria-label={label}
      direction="row"
      spacing={1}
      sx={{ alignItems: "center" }}
    >
      {/* The span lets the tooltip work while the button is disabled. */}
      <Tooltip title={t("storefront.product.less")}>
        <span>
          <IconButton
            aria-label={t("storefront.product.less")}
            disabled={value <= 1}
            onClick={() => onChange(value - 1)}
          >
            <Remove />
          </IconButton>
        </span>
      </Tooltip>
      <TextField
        size="small"
        value={draft ?? value}
        onChange={(event) => type(event.target.value)}
        onBlur={() => setDraft(undefined)}
        slotProps={{
          htmlInput: {
            "aria-label": label,
            inputMode: "numeric",
            sx: { width: 48, textAlign: "center" },
          },
        }}
      />
      <Tooltip title={t("storefront.product.more")}>
        <span>
          <IconButton
            aria-label={t("storefront.product.more")}
            disabled={value >= max}
            onClick={() => onChange(value + 1)}
          >
            <Add />
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}
