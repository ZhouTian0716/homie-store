import type { AppRouter } from "@homie/api/trpc";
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
      headers: async () => {
        const token = await getAccessToken();
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

/** Our own API: `useQuery(trpc.demo.get.queryOptions())`. */
export const trpc = createTRPCOptionsProxy<AppRouter>({ client: trpcClient, queryClient });
