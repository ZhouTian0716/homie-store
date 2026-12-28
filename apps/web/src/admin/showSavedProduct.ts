import type { AdminProduct } from "@homie/shared/schemas/product";
import { queryClient } from "../lib/queryClient";
import { trpc } from "../lib/trpc";

/**
 * Puts a product the API just saved into the Products table. Not a refetch: the list comes from an
 * index that can lag behind for a moment.
 */
export function showSavedProduct(saved: AdminProduct) {
  queryClient.setQueryData(trpc.admin.products.list.queryKey(), (products = []) =>
    products.some(({ productId }) => productId === saved.productId)
      ? products.map((product) => (product.productId === saved.productId ? saved : product))
      : [saved, ...products]
  );
}
