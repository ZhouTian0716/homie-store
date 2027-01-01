import { ENABLED_LOCALES, LOCALES } from "@homie/shared";
import { Translate } from "@mui/icons-material";
import { Button, Menu, MenuItem } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "../app/useLocale";
import { useSwitchLocale } from "../app/useSwitchLocale";

/** A button with a menu of the languages. */
export function LanguageSwitcher() {
  const { t } = useTranslation();
  const locale = useLocale();
  const switchLocale = useSwitchLocale();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  return (
    <>
      <Button
        color="inherit"
        startIcon={<Translate fontSize="small" />}
        aria-label={t("header.language")}
        aria-haspopup="menu"
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ minWidth: 0, px: 1.5 }}
      >
        {LOCALES[locale].shortLabel}
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        {ENABLED_LOCALES.map((option) => (
          <MenuItem
            key={option}
            selected={option === locale}
            lang={option}
            onClick={() => {
              setAnchor(null);
              switchLocale(option);
            }}
          >
            {LOCALES[option].label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
