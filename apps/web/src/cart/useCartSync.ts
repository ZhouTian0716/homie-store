import { LOCALES } from "@homie/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocale } from "../app/useLocale";
import { accountQuery } from "../lib/account";
import { useAppDispatch } from "../state/hooks";
import { cartClosed, cartOpened } from "./cartSlice";
import { cartKey, moveGuestCarts, readCart } from "./cartStorage";

/** Shows the cart of the current account and market, and follows changes made in other tabs. */
export function useCartSync() {
  const dispatch = useAppDispatch();
  const { market } = LOCALES[useLocale()];
  const { data, isError } = useQuery(accountQuery);
  const isKnown = data !== undefined || isError;
  // If the sign-in cannot be read, a guest cart is better than none. It moves over later.
  const accountId = data?.id ?? null;
  const isAdmin = data?.isAdmin ?? false;

  useEffect(() => {
    if (!isKnown) return;
    if (isAdmin) {
      // No cart. What a guest chose in this browser stays there for the next shopper.
      dispatch(cartClosed());
      return;
    }
    if (accountId) moveGuestCarts(accountId);
    const key = cartKey(accountId, market);
    const open = () => dispatch(cartOpened({ key, lines: readCart(key) }));
    open();
    // Browsers only send this to the other tabs. The key is null when everything was cleared.
    const follow = (event: StorageEvent) => {
      if (event.key === key || event.key === null) open();
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [isKnown, isAdmin, accountId, market, dispatch]);
}
