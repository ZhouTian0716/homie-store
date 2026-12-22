import { DEFAULT_LOCALE, localeFromSegment, type Locale } from '@homie/shared';
import { useParams } from 'react-router';

/** The active locale, read from the first URL segment (`/en-au/...`). */
export function useLocale(): Locale {
  const { localeSegment } = useParams();
  return localeFromSegment(localeSegment) ?? DEFAULT_LOCALE;
}
