import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  ENABLED_LOCALES,
  localeFromSegment,
  pickPreferredLocale,
  segmentFromLocale,
} from "./locales.js";

describe("locales", () => {
  it("enables en-AU and zh-CN only", () => {
    expect(ENABLED_LOCALES).toEqual(["en-AU", "zh-CN"]);
  });

  it("maps URL segments both ways", () => {
    expect(localeFromSegment("en-au")).toBe("en-AU");
    expect(localeFromSegment("ZH-CN")).toBe("zh-CN");
    expect(segmentFromLocale("zh-CN")).toBe("zh-cn");
  });

  it("rejects unknown and disabled segments", () => {
    expect(localeFromSegment("fr-fr")).toBeUndefined();
    expect(localeFromSegment("en-us")).toBeUndefined();
    expect(localeFromSegment(undefined)).toBeUndefined();
  });

  describe("pickPreferredLocale", () => {
    it("prefers a saved choice", () => {
      expect(pickPreferredLocale("zh-CN", ["en-AU"])).toBe("zh-CN");
    });

    it("ignores a saved choice that is not enabled", () => {
      expect(pickPreferredLocale("en-US", ["zh-TW"])).toBe("zh-CN");
    });

    it("uses browser languages", () => {
      expect(pickPreferredLocale(null, ["zh-CN", "en"])).toBe("zh-CN");
      expect(pickPreferredLocale(null, ["en-GB"])).toBe("en-AU");
    });

    it("falls back to the default", () => {
      expect(pickPreferredLocale(undefined, ["fr-FR"])).toBe(DEFAULT_LOCALE);
    });
  });
});
