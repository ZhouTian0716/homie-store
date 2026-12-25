import type { Locale } from "@homie/shared";
import { createTheme } from "@mui/material/styles";
import { enUS, zhCN, type Localization } from "@mui/material/locale";
import type {} from "@mui/material/themeCssVarsAugmentation"; // types for CSS variable themes

/** MUI's own component text (pagination, date pickers…) per site language. */
const muiLocales: Record<Locale, Localization> = {
  "en-AU": enUS,
  "en-US": enUS,
  "zh-CN": zhCN,
};

// System fonts only: no Google Fonts (blocked in China) and no large Chinese web fonts.
const sansFont = [
  "-apple-system",
  "BlinkMacSystemFont",
  '"Segoe UI"',
  '"Helvetica Neue"',
  "Arial",
  '"PingFang SC"',
  '"Hiragino Sans GB"',
  '"Microsoft YaHei"',
  '"Noto Sans SC"',
  "sans-serif",
].join(",");

const serifFont = [
  '"Iowan Old Style"',
  '"Palatino Linotype"',
  "Palatino",
  "Georgia",
  '"Songti SC"',
  '"STSong"',
  '"Noto Serif SC"',
  "serif",
].join(",");

const champagne = { light: "#a8844f", dark: "#c9a56b" };

export function createAppTheme(locale: Locale) {
  return createTheme(
    {
      // Light/dark via CSS variables: switching mode does not re-render the whole app,
      // and the choice is remembered in localStorage by MUI.
      cssVariables: { colorSchemeSelector: "class" },
      colorSchemes: {
        light: {
          palette: {
            primary: { main: "#1c1c1c", contrastText: "#ffffff" },
            secondary: { main: champagne.light },
            background: { default: "#fbfaf8", paper: "#ffffff" },
            text: { primary: "#1c1c1c", secondary: "#5f5a53" },
            divider: "rgba(28, 28, 28, 0.12)",
          },
        },
        dark: {
          palette: {
            primary: { main: "#f2efe9", contrastText: "#121212" },
            secondary: { main: champagne.dark },
            background: { default: "#111111", paper: "#1a1a1a" },
            text: { primary: "#f2efe9", secondary: "#b5aea4" },
            divider: "rgba(242, 239, 233, 0.14)",
          },
        },
      },
      shape: { borderRadius: 2 },
      typography: {
        fontFamily: sansFont,
        h1: { fontFamily: serifFont, fontWeight: 400, letterSpacing: "-0.01em" },
        h2: { fontFamily: serifFont, fontWeight: 400 },
        h3: { fontFamily: serifFont, fontWeight: 400 },
        h4: { fontFamily: serifFont, fontWeight: 400 },
        h5: { fontFamily: serifFont, fontWeight: 400 },
        overline: { letterSpacing: "0.2em" },
        button: { textTransform: "none", letterSpacing: "0.04em" },
      },
      components: {
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: { root: { borderRadius: 0, paddingInline: 24 } },
        },
        MuiAppBar: {
          defaultProps: { elevation: 0, color: "inherit" },
        },
      },
    },
    muiLocales[locale]
  );
}
