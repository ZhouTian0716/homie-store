import type { Attribute, Category } from "../src/db/entities.js";
import { seedId } from "./seed-id.js";

type Choice = [value: string, en: string, zh: string];

const option = (id: string, en: string, zh: string, choices: Choice[]): Attribute => ({
  type: "option",
  id,
  label: { en, "zh-CN": zh },
  options: choices.map(([value, label, labelZh]) => ({
    value,
    label: { en: label, "zh-CN": labelZh },
  })),
});

const createdAt = "2026-08-01T00:00:00.000Z";

function category(
  slug: string,
  name: Category["name"],
  sortOrder: number,
  parentId: string | null,
  attributes: Attribute[]
): Category {
  return {
    entityType: "Category",
    storeId: "jewellery",
    categoryId: seedId(`category:${slug}`, createdAt),
    parentId,
    slug,
    name,
    sortOrder,
    attributes,
    createdAt,
    updatedAt: createdAt,
    demo: true,
  };
}

/** Holds what all jewellery has in common. The four categories below inherit it. */
const allJewellery = category(
  "all-jewellery",
  { en: "All jewellery", "zh-CN": "全部珠宝" },
  0,
  null,
  [
    option("metal", "Metal", "金属", [
      ["sterling-silver", "925 sterling silver", "925 纯银"],
      ["18k-yellow-gold", "18K yellow gold", "18K 黄金"],
      ["18k-white-gold", "18K white gold", "18K 白金"],
      ["18k-rose-gold", "18K rose gold", "18K 玫瑰金"],
      ["platinum-950", "Platinum 950", "铂金 950"],
    ]),
    option("gemstone", "Gemstone", "宝石", [
      ["natural-diamond", "Natural diamond", "天然钻石"],
      ["none", "No stones", "无宝石"],
    ]),
    { type: "number", id: "diamondCarat", label: { en: "Total carats", "zh-CN": "总克拉数" } },
    option("collection", "Collection", "系列", [
      ["gumleaf", "Gumleaf", "桉叶系列"],
      ["tidal", "Tidal", "潮汐系列"],
    ]),
  ]
);
const parentId = allJewellery.categoryId;

export const categories = {
  allJewellery,
  necklaces: category("necklaces", { en: "Necklaces", "zh-CN": "项链" }, 1, parentId, [
    option("style", "Style", "款式", [
      ["pendant", "Pendant", "吊坠"],
      ["chain", "Chain", "链条"],
      ["statement", "Statement", "高级珠宝"],
    ]),
    option("chainLength", "Length", "链长", [
      ["40", "40 cm", "40 厘米"],
      ["45", "45 cm", "45 厘米"],
      ["50", "50 cm", "50 厘米"],
    ]),
  ]),
  rings: category("rings", { en: "Rings", "zh-CN": "戒指" }, 2, parentId, [
    option("style", "Style", "款式", [
      ["solitaire", "Solitaire", "单钻"],
      ["multi-stone", "Multi-stone", "多钻"],
      ["band", "Band", "素圈"],
      ["cocktail", "Cocktail", "个性戒"],
    ]),
    option("ringSize", "Ring size", "戒指尺寸", [
      ["5", "US 5 (AU J½)", "美码 5（澳码 J½）"],
      ["6", "US 6 (AU L½)", "美码 6（澳码 L½）"],
      ["7", "US 7 (AU N½)", "美码 7（澳码 N½）"],
      ["8", "US 8 (AU P½)", "美码 8（澳码 P½）"],
    ]),
  ]),
  bracelets: category("bracelets", { en: "Bracelets", "zh-CN": "手链" }, 3, parentId, [
    option("style", "Style", "款式", [
      ["tennis", "Tennis", "网球手链"],
      ["chain", "Chain", "链条"],
      ["bangle", "Bangle and cuff", "手镯"],
    ]),
    option("braceletSize", "Wrist size", "手围", [
      ["16", "16 cm", "16 厘米"],
      ["17", "17 cm", "17 厘米"],
      ["18", "18 cm", "18 厘米"],
    ]),
  ]),
  earrings: category("earrings", { en: "Earrings", "zh-CN": "耳环" }, 4, parentId, [
    option("style", "Style", "款式", [
      ["stud", "Studs", "耳钉"],
      ["hoop", "Hoops", "耳圈"],
      ["drop", "Drops", "耳坠"],
    ]),
    option("fitting", "Fitting", "佩戴方式", [
      ["pierced", "Pierced", "耳针"],
      ["clip-on", "Clip-on", "耳夹"],
    ]),
  ]),
};
export type CategoryKey = Exclude<keyof typeof categories, "allJewellery">;
