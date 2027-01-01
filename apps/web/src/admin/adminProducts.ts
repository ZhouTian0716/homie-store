import type { AdminProduct } from "@homie/shared/schemas/product";
import { queryClient } from "../lib/queryClient";
import { trpc } from "../lib/trpc";

/**
 * All products. Opening a page within 30 seconds of a load or a save does not load them again,
 * because the list comes from an index that can lag behind for a moment after a save.
 */
export const adminProductsQuery = trpc.admin.products.list.queryOptions(undefined, {
  staleTime: 30_000,
});

/**
 * Puts a product the API just saved into that list, instead of loading it again. Does
 * nothing if the list is not loaded yet.
 */
export function showSavedProduct(saved: AdminProduct) {
  queryClient.setQueryData(
    adminProductsQuery.queryKey,
    (products) =>
      products &&
      (products.some(({ productId }) => productId === saved.productId)
        ? products.map((product) => (product.productId === saved.productId ? saved : product))
        : [saved, ...products])
  );
}
