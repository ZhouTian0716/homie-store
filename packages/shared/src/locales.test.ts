import { expect, test } from "@playwright/test";
import {
  DEFAULT_LOCALE,
  ENABLED_LOCALES,
  localeFromSegment,
  pickPreferredLocale,
  segmentFromLocale,
} from "./locales.js";

test.describe("locales", () => {
  test("enables en-AU and zh-CN only", () => {
    expect(ENABLED_LOCALES).toEqual(["en-AU", "zh-CN"]);
  });

  test("maps URL segments both ways", () => {
    expect(localeFromSegment("en-au")).toBe("en-AU");
    expect(localeFromSegment("ZH-CN")).toBe("zh-CN");
    expect(segmentFromLocale("zh-CN")).toBe("zh-cn");
  });

  test("rejects unknown and disabled segments", () => {
    expect(localeFromSegment("fr-fr")).toBeUndefined();
    expect(localeFromSegment("en-us")).toBeUndefined();
    expect(localeFromSegment(undefined)).toBeUndefined();
  });

  test.describe("pickPreferredLocale", () => {
    test("prefers a saved choice", () => {
      expect(pickPreferredLocale("zh-CN", ["en-AU"])).toBe("zh-CN");
    });

    test("ignores a saved choice that is not enabled", () => {
      expect(pickPreferredLocale("en-US", ["zh-TW"])).toBe("zh-CN");
    });

    test("uses browser languages", () => {
      expect(pickPreferredLocale(null, ["zh-CN", "en"])).toBe("zh-CN");
      expect(pickPreferredLocale(null, ["en-GB"])).toBe("en-AU");
    });

    test("falls back to the default", () => {
      expect(pickPreferredLocale(undefined, ["fr-FR"])).toBe(DEFAULT_LOCALE);
    });
  });
});
