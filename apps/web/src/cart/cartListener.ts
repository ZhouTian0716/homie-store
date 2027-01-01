import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import type { RootState } from "../state/store";
import { cartCleared, lineRemoved, lineRestored, linesAdded, quantitySet } from "./cartSlice";
import { saveCart } from "./cartStorage";

/** Saves the cart in the browser after each change. Not after opening it, which changes nothing. */
export const cartListener = createListenerMiddleware();

cartListener.startListening({
  matcher: isAnyOf(linesAdded, quantitySet, lineRemoved, lineRestored, cartCleared),
  effect: (_action, { getState }) => {
    const { key, lines } = (getState() as RootState).cart;
    if (key) saveCart(key, lines);
  },
});
