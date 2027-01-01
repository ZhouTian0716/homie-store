import type { AppRouter } from "@homie/api/trpc";
import type { ProductListInput } from "@homie/shared/schemas/product";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { isTRPCClientError } from "@trpc/client";
import { useLocale } from "../app/useLocale";
import { trpc, trpcClient } from "../lib/trpc";

// The API answers in the language and currency of the request. Both follow from the locale, so it is
// part of each query key.

export function useProductList(input: Partial<ProductListInput>) {
  const locale = useLocale();
  return useQuery({
    queryKey: [...trpc.products.list.queryKey(input), locale],
    queryFn: ({ signal }) => trpcClient.products.list.query(input, { signal, context: { locale } }),
    // Keeps the old products and filters on screen while the next ones load.
    placeholderData: keepPreviousData,
  });
}

export function useProduct(slug: string) {
  const locale = useLocale();
  return useQuery({
    queryKey: [...trpc.products.bySlug.queryKey({ slug }), locale],
    queryFn: ({ signal }) =>
      trpcClient.products.bySlug.query({ slug }, { signal, context: { locale } }),
    retry: (failures, error) => !isNotFound(error) && failures < 3,
  });
}

export const isNotFound = (error: unknown) =>
  isTRPCClientError<AppRouter>(error) && error.data?.code === "NOT_FOUND";

/** The store's name and what shoppers can do in this market, such as use the cart. */
export function useStoreInfo() {
  const locale = useLocale();
  return useQuery({
    queryKey: [...trpc.stores.get.queryKey(), locale],
    queryFn: ({ signal }) =>
      trpcClient.stores.get.query(undefined, { signal, context: { locale } }),
  });
}

export function useCategories() {
  const locale = useLocale();
  return useQuery({
    queryKey: [...trpc.categories.tree.queryKey(), locale],
    queryFn: ({ signal }) =>
      trpcClient.categories.tree.query(undefined, { signal, context: { locale } }),
  });
}
