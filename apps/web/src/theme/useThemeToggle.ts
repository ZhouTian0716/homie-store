import { useColorScheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";

/** Starts from the device setting. Toggling switches to the other mode and remembers it. */
export function useThemeToggle() {
  const { t } = useTranslation();
  const { mode, systemMode, setMode } = useColorScheme();
  const isDark = (mode === "system" ? systemMode : mode) === "dark";
  return {
    isDark,
    label: isDark ? t("header.themeToLight") : t("header.themeToDark"),
    toggle: () => setMode(isDark ? "light" : "dark"),
  };
}
