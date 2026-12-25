import { QueryClient } from "@tanstack/react-query";

/** One cache for all server data, whether it is fetched with tRPC or axios. */
export const queryClient = new QueryClient();
