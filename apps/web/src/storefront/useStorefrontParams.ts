import type { ProductListInput } from "@homie/shared/schemas/product";
import { useSearchParams } from "react-router";

export const sortOptions = [
  "newest",
  "priceAsc",
  "priceDesc",
] as const satisfies ProductListInput["sort"][];
export type Sort = (typeof sortOptions)[number];

/**
 * What the shopper chose, kept in the page address so it can be shared and survives a reload:
 * `?category=rings&filter=metal:platinum-950&filter=ringSize:6&sort=priceAsc&page=2`
 */
export function useStorefrontParams() {
  const [params, setParams] = useSearchParams();

  const filters: Record<string, string[]> = {};
  for (const entry of params.getAll("filter")) {
    const [id, value] = entry.split(":");
    if (id && value) filters[id] = [...(filters[id] ?? []), value];
  }

  /** Every change except turning the page goes back to page 1. */
  const update = (edit: (next: URLSearchParams) => void) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("page");
      edit(next);
      return next;
    });

  return {
    category: params.get("category") ?? undefined,
    filters,
    sort: sortOptions.find((option) => option === params.get("sort")) ?? "newest",
    page: Math.max(1, Math.floor(Number(params.get("page"))) || 1),

    /** Also clears the filters: a ring size means nothing for necklaces. */
    setCategory: (slug: string | undefined) =>
      update((next) => {
        next.delete("filter");
        if (slug) next.set("category", slug);
        else next.delete("category");
      }),
    toggleFilter: (id: string, value: string) =>
      update((next) => {
        const entry = `${id}:${value}`;
        if (next.has("filter", entry)) next.delete("filter", entry);
        else next.append("filter", entry);
      }),
    clearFilters: () =>
      update((next) => {
        next.delete("filter");
        next.delete("category");
      }),
    setSort: (sort: Sort) => update((next) => next.set("sort", sort)),
    setPage: (page: number) => update((next) => next.set("page", String(page))),
  };
}
export type StorefrontParams = ReturnType<typeof useStorefrontParams>;
