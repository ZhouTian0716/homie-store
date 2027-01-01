import dayjs, { type ConfigType } from "dayjs";

// All date handling for the web app and API goes here, so formats stay the same everywhere.
// Store and send dates as ISO strings in UTC (`toIso`); format them only when showing them.

/** For example "2026-12-26T01:22:00.000Z". Without a value: now. Throws if the date is invalid. */
export const toIso = (value?: ConfigType) => dayjs(value).toISOString();

// These use the time zone of the machine they run on: the visitor's own in the browser, but UTC on
// Lambda. Before showing dates from the API (such as in emails), add a time zone option.

/** For example "26 Dec 2026". */
export const formatDate = (value: ConfigType) => dayjs(value).format("D MMM YYYY");

/** For example "26 Dec 2026, 1:22 am". */
export const formatDateTime = (value: ConfigType) => dayjs(value).format("D MMM YYYY, h:mm a");

/** For shoppers, in their language: "1 January 2027" or "2027年1月1日". */
export const formatLongDate = (value: ConfigType, locale: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(dayjs(value).toDate());
