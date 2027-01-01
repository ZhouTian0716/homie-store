import { localeFromSegment, segmentFromLocale } from "@homie/shared";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { useLayoutEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, useLocation, useParams } from "react-router";
import { useCartSync } from "../cart/useCartSync";
import { AppFooter } from "../components/AppFooter";
import { AppHeader } from "../components/AppHeader";
import { DemoNotice } from "../components/DemoNotice";
import { createAppTheme } from "../theme/theme";
import { getPreferredLocale, savePreferredLocale } from "./localePreference";

/** A component of its own, so a change of account does not redraw the whole page. */
function CartSync() {
  useCartSync();
  return null;
}

/**
 * Everything under `/:localeSegment`. Sets the UI language, MUI's component language and
 * `<html lang>` from the URL. An unknown first segment (e.g. `/rings`) is treated as a page
 * path and redirected to the visitor's preferred language (`/en-au/rings`).
 */
export function LocaleLayout() {
  const { localeSegment } = useParams();
  const { pathname, search, hash } = useLocation();
  const { i18n } = useTranslation();
  const locale = localeFromSegment(localeSegment);

  // A layout effect runs before the browser paints, so the old language never flashes.
  useLayoutEffect(() => {
    if (!locale) return;
    if (i18n.language !== locale) void i18n.changeLanguage(locale);
    savePreferredLocale(locale);
    document.documentElement.lang = locale;
  }, [locale, i18n]);

  const theme = useMemo(() => (locale ? createAppTheme(locale) : undefined), [locale]);

  if (!locale || !theme) {
    const preferred = segmentFromLocale(getPreferredLocale());
    return <Navigate to={`/${preferred}${pathname}${search}${hash}`} replace />;
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <CartSync />
      <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <DemoNotice />
        <AppHeader />
        <Box component="main" sx={{ flexGrow: 1 }}>
          <Outlet />
        </Box>
        <AppFooter />
      </Box>
    </ThemeProvider>
  );
}
