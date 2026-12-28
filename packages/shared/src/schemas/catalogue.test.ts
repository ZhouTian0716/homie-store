import { expect, test } from "@playwright/test";
import { mediaListSchema } from "./catalogue.js";

const item = (isCover: boolean) => ({ type: "image", path: "front.jpg", isCover });
const accepts = (...covers: boolean[]) => mediaListSchema.safeParse(covers.map(item)).success;

test("a media list has exactly one cover, unless it is empty", () => {
  expect(accepts()).toBe(true);
  expect(accepts(false, true)).toBe(true);
  expect(accepts(false, false)).toBe(false);
  expect(accepts(true, true)).toBe(false);
});
