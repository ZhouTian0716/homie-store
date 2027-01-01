import type { CartLine } from "@homie/shared/schemas/cart";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocale } from "../app/useLocale";
import { trpc, trpcClient } from "../lib/trpc";

/** Current names, prices and problems of these lines. Pages must load this on demand: it is large. */
export function useCartPreview(lines: CartLine[]) {
  const locale = useLocale();
  const input = { lines };
  return useQuery({
    // The answer depends on the language and market, which both follow from the locale.
    queryKey: [...trpc.cart.preview.queryKey(input), locale],
    queryFn: ({ signal }) => trpcClient.cart.preview.query(input, { signal, context: { locale } }),
    enabled: lines.length > 0,
    // Keeps the old prices on screen while a new quantity is priced.
    placeholderData: keepPreviousData,
  });
}
