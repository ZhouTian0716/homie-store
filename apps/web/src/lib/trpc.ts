import type { AppRouter } from "@homie/api/trpc";
import { LOCALES, type Locale } from "@homie/shared";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { apiUrl } from "../config/api";
import { getAccessToken } from "./auth";
import { queryClient } from "./queryClient";

/** For calls outside React Query, such as one step of an upload. */
export const trpcClient = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${apiUrl}/v1/trpc`,
      headers: async ({ opList }) => {
        const token = await getAccessToken();
        // Set by calls whose answer depends on the page's language and market, which the page
        // address gives together (storefront/useCatalogue.ts).
        const locale = opList[0].context.locale as Locale | undefined;
        return {
          ...(token && { authorization: `Bearer ${token}` }),
          ...(locale && { "accept-language": locale, "x-market": LOCALES[locale].market }),
        };
      },
    }),
  ],
});

/** Our own API: `useQuery(trpc.demo.get.queryOptions())`. */
export const trpc = createTRPCOptionsProxy<AppRouter>({ client: trpcClient, queryClient });
