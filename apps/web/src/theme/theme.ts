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

const CUSTOM_PICK_COLORS = {
  MoonLight: { light: "#F4F5F2", dark: "#BFC5C9" },
  MistyBlue: { light: "#96B6C5", dark: "#526F82" },
  CreamWhite: { light: "#F5EEDC", dark: "#B8AA91" },
  PearlSilver: { light: "#D9DDE0", dark: "#858D96" },
};

// const champagne = { light: "#a8844f", dark: "#c9a56b" };
const champagne = { light: "#a8844f", dark: "#c9a56b" };

/** Primary (buttons) and secondary (accents) per mode: deeper shades on light pages, lighter on dark. */
const brandColors = {
  champagne: {
    light: { primary: "#1c1c1c", secondary: champagne.light },
    dark: { primary: "#f2efe9", secondary: champagne.dark },
  },
  moonLightMistyBlue: {
    light: {
      primary: CUSTOM_PICK_COLORS.MoonLight.dark,
      secondary: CUSTOM_PICK_COLORS.MistyBlue.dark,
    },
    dark: {
      primary: CUSTOM_PICK_COLORS.MoonLight.light,
      secondary: CUSTOM_PICK_COLORS.MistyBlue.light,
    },
  },
};

/** Trial. Switch back with `brandColors.champagne`. */
const colors = brandColors.moonLightMistyBlue;

export function createAppTheme(locale: Locale) {
  return createTheme(
    {
      // Light/dark via CSS variables: switching mode does not re-render the whole app,
      // and the choice is remembered in localStorage by MUI.
      cssVariables: { colorSchemeSelector: "class" },
      colorSchemes: {
        light: {
          palette: {
            // MUI picks black or white text to go on top of each colour.
            primary: { main: colors.light.primary },
            secondary: { main: colors.light.secondary },
            background: { default: "#fbfaf8", paper: "#ffffff" },
            text: { primary: "#1c1c1c", secondary: "#5f5a53" },
            divider: "rgba(28, 28, 28, 0.12)",
          },
        },
        dark: {
          palette: {
            primary: { main: colors.dark.primary },
            secondary: { main: colors.dark.secondary },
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
