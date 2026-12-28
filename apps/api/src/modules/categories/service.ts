import type { Locale } from "@homie/shared";
import type { AdminCategory, CategoryNode } from "@homie/shared/schemas/catalogue";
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

/** The ID of the first value that is not among the choices, if there is one. */
export function findInvalidValue(
  attributes: Attribute[],
  values: Record<string, string | number>
): string | undefined {
  const isValid = (id: string, value: string | number) => {
    const attribute = attributes.find((item) => item.id === id);
    if (attribute?.type === "option") return attribute.options.some((o) => o.value === value);
    return attribute?.type === "number" && typeof value === "number";
  };
  return Object.entries(values).find(([id, value]) => !isValid(id, value))?.[0];
}

export function toAdminCategories(categories: Category[]): AdminCategory[] {
  return categories.map(({ categoryId, name }) => ({
    categoryId,
    name: name.en,
    attributes: attributesOf(categories, categoryId).map((attribute) => ({
      id: attribute.id,
      label: attribute.label.en,
      type: attribute.type,
      options:
        attribute.type === "option"
          ? attribute.options.map(({ value, label }) => ({ value, label: label.en }))
          : [],
    })),
  }));
}
