import type { Locale } from "@homie/shared";
import type { CategoryNode } from "@homie/shared/schemas/catalogue";
import type { Attribute, Category } from "../../db/entities.js";
import { localise } from "../../lib/locale.js";

export function buildTree(
  categories: Category[],
  locale: Locale,
  parentId: string | null = null
): CategoryNode[] {
  return categories
    .filter((category) => category.parentId === parentId)
    .map((category) => ({
      categoryId: category.categoryId,
      slug: category.slug,
      name: localise(category.name, locale),
      children: buildTree(categories, locale, category.categoryId),
    }));
}

/** A category and everything below it. */
export function withSubcategories(categories: Category[], top: Category): Category[] {
  const children = categories.filter(({ parentId }) => parentId === top.categoryId);
  return [top, ...children.flatMap((child) => withSubcategories(categories, child))];
}

/** A category's attributes: those inherited from its parents first, then its own. */
export function attributesOf(categories: Category[], categoryId: string | null): Attribute[] {
  const category = categories.find((item) => item.categoryId === categoryId);
  return category ? [...attributesOf(categories, category.parentId), ...category.attributes] : [];
}
