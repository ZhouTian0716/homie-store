import { combineSlices, configureStore } from "@reduxjs/toolkit";

/**
 * State that several unrelated parts of the site share, such as the cart. Empty until then.
 *
 * Add a slice with `combineSlices(cartSlice)`. Keep the rest where it is: API data in React Query,
 * filters in the page address, form fields in React Hook Form, one page's state in `useState`.
 */
const rootReducer = combineSlices();

export const store = configureStore({ reducer: rootReducer });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
