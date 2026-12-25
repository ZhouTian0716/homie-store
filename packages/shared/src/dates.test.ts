import { expect, test } from "@playwright/test";
import { formatDate, formatDateTime, toIso } from "./dates.js";

test("turns dates into UTC ISO strings", () => {
  expect(toIso("2026-12-26T01:22:00+11:00")).toBe("2026-12-25T14:22:00.000Z");
  expect(toIso(new Date(0))).toBe("1970-01-01T00:00:00.000Z");
  expect(Date.now() - Date.parse(toIso())).toBeLessThan(5000);
  expect(() => toIso("not a date")).toThrow();
});

test("formats dates in the local time zone", () => {
  // No offset, so this is local time wherever the test runs.
  expect(formatDate("2026-12-06T01:22:00")).toBe("6 Dec 2026");
  expect(formatDateTime("2026-12-06T01:22:00")).toBe("6 Dec 2026, 1:22 am");
  expect(formatDateTime("2026-12-06T13:05:00")).toBe("6 Dec 2026, 1:05 pm");
});
