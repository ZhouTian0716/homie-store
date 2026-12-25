import { pickPreferredLocale, type Locale } from "@homie/shared";

const STORAGE_KEY = "homie.locale";

export function savePreferredLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Storage can be blocked (private mode); the URL still carries the language.
  }
}

export function getPreferredLocale(): Locale {
  let saved: string | null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    saved = null; // storage blocked
  }
  return pickPreferredLocale(saved, navigator.languages ?? [navigator.language]);
}
