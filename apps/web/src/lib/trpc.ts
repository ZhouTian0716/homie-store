import type { AppRouter } from "@homie/api/trpc";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { apiUrl } from "../config/api";
import { queryClient } from "./queryClient";

const client = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: `${apiUrl}/v1/trpc` })],
});

/** Our own API: `useQuery(trpc.demo.get.queryOptions())`. */
export const trpc = createTRPCOptionsProxy<AppRouter>({ client, queryClient });
