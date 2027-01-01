import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { cartListener } from "../cart/cartListener";
import { cartSlice } from "../cart/cartSlice";

/**
 * State that several unrelated parts of the site share, such as the cart.
 *
 * Add a slice with `combineSlices(cartSlice, newSlice)`. Keep the rest where it is: API data in React Query,
 * filters in the page address, form fields in React Hook Form, one page's state in `useState`.
 */
const rootReducer = combineSlices(cartSlice);

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefault) => getDefault().prepend(cartListener.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
