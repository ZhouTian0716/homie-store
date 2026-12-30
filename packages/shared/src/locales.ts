/**
 * Site languages. The URL starts with the locale's segment, e.g. `/en-au/...` or `/zh-cn/...`.
 * Each belongs to a market, which decides the prices, currency and products shown.
 *
 * Adding a language = add an entry here + translation files in apps/web/src/locales.
 * `enabled: false` keeps a language ready but hidden (e.g. en-US until the US market opens).
 */
export const LOCALES = {
  "en-AU": {
    segment: "en-au",
    market: "AU",
    label: "English (Australia)",
    shortLabel: "EN",
    enabled: true,
  },
  "zh-CN": { segment: "zh-cn", market: "CN", label: "简体中文", shortLabel: "中文", enabled: true },
  "en-US": {
    segment: "en-us",
    market: "US",
    label: "English (US)",
    shortLabel: "EN-US",
    enabled: false,
  },
} as const satisfies Record<
  string,
  { segment: string; market: string; label: string; shortLabel: string; enabled: boolean }
>;

export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = "en-AU";

export const ENABLED_LOCALES: readonly Locale[] = (Object.keys(LOCALES) as Locale[]).filter(
  (locale) => LOCALES[locale].enabled
);

export function isEnabledLocale(value: unknown): value is Locale {
  return typeof value === "string" && (ENABLED_LOCALES as readonly string[]).includes(value);
}

/** `en-au` → `en-AU`; unknown or disabled segments → undefined. */
export function localeFromSegment(segment: string | undefined): Locale | undefined {
  if (!segment) return undefined;
  const lower = segment.toLowerCase();
  return ENABLED_LOCALES.find((locale) => LOCALES[locale].segment === lower);
}

export function segmentFromLocale(locale: Locale): string {
  return LOCALES[locale].segment;
}

/**
 * Pick the locale for a first visit to `/`: the saved choice wins, then the browser's
 * languages (any Chinese → zh-CN, any English → en-AU), then the default.
 */
export function pickPreferredLocale(
  saved: string | null | undefined,
  browserLanguages: readonly string[]
): Locale {
  if (isEnabledLocale(saved)) return saved;

  for (const language of browserLanguages) {
    const lower = language.toLowerCase();
    const exact = ENABLED_LOCALES.find((locale) => locale.toLowerCase() === lower);
    if (exact) return exact;
    if (lower.startsWith("zh") && isEnabledLocale("zh-CN")) return "zh-CN";
    if (lower.startsWith("en")) return DEFAULT_LOCALE;
  }

  return DEFAULT_LOCALE;
}
