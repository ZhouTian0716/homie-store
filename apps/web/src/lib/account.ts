import { queryOptions, useQuery } from "@tanstack/react-query";
import { auth } from "../config/api";

export interface Account {
  /** Cognito's permanent user ID. */
  id: string;
  /** Only decides what to show. The API checks access itself. */
  isAdmin: boolean;
}

/**
 * Who is signed in, or null for guests. In its own file because every page needs it: the sign-in
 * library is large, so it loads only after the page is shown.
 */
export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: async (): Promise<Account | null> =>
    auth ? (await import("./auth")).getAccount() : null,
  retry: false,
  networkMode: "always", // the saved sign-in can be read without a connection
});

/** Admins run the shop, so they have no cart and cannot buy. True until we know who it is. */
export const useCanBuy = () => !useQuery(accountQuery).data?.isAdmin;
