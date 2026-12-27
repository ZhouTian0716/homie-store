import { ENABLED_LOCALES, type Locale } from "@homie/shared";
import type { Text } from "../db/entities.js";

/** The first language in an Accept-Language header that we have, or the fallback. */
export function pickLocale(acceptLanguage: string | undefined, fallback: Locale): Locale {
  for (const part of acceptLanguage?.split(",") ?? []) {
    const wanted = part.split(";")[0]?.trim().toLowerCase();
    if (!wanted) continue;
    const match =
      ENABLED_LOCALES.find((locale) => locale.toLowerCase() === wanted) ??
      ENABLED_LOCALES.find((locale) => language(locale) === wanted.split("-")[0]);
    if (match) return match;
  }
  return fallback;
}

/** `en-US` → its own wording if there is any → `en`. */
export function localise(text: Text, locale: Locale): string {
  const texts: Partial<Record<string, string>> = text;
  return texts[locale] ?? texts[language(locale)] ?? text.en;
}

const language = (locale: string) => locale.split("-")[0] ?? locale;
