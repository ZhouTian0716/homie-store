import { DEFAULT_LOCALE } from "@homie/shared";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enCommon from "./locales/en/common.json";
import zhCNCommon from "./locales/zh-CN/common.json";

/**
 * UI text. Each language has one folder per base language or locale; regional locales fall back
 * to their base language (en-AU → en, en-US → en), so `en` holds all English text and a regional
 * folder is only needed where wording differs.
 */
export const resources = {
  en: { common: enCommon },
  "zh-CN": { common: zhCNCommon },
} as const;

export const defaultNS = "common";

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LOCALE,
  fallbackLng: "en",
  defaultNS,
  ns: [defaultNS],
  interpolation: { escapeValue: false }, // React already escapes output
  react: { useSuspense: false },
});

export default i18n;
