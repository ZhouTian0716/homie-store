# Global state guide

How this website uses Redux Toolkit. Add every Redux-related decision and feature here.

**Status:** set up, but holds no state yet. The shopping cart will be the first to use it.

## When to use it

Use Redux only for state that **unrelated parts of the site share** and that **no other tool already holds**.

| State                                       | Where it belongs            |
| ------------------------------------------- | --------------------------- |
| Products, prices, stock, policies           | React Query                 |
| Storefront filters, sorting and page number | Page address                |
| Forms                                       | React Hook Form             |
| One page's own state                        | `useState` or a custom hook |
| Shopping cart (planned)                     | Redux                       |

Never copy API data into Redux. The copy goes out of date, and then there are two versions to keep in step.

**Example:** the variants chosen on a product page stay in `storefront/useSelection.ts`. Only that page uses them, and they start again for each product. "Add to cart" will send them to Redux, because the header and the cart page need them too.

## What is set up

| File                   | What it does                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| `store.ts`             | The store, and the types `RootState` and `AppDispatch`                |
| `hooks.ts`             | `useAppSelector` and `useAppDispatch`, which know our types           |
| `app/AppProviders.tsx` | Makes the store available to the whole site, including `admin-portal` |

- The folder is called `state` because "store" already means the jewellery shop in this project.
- `combineSlices()` works without any slices, so nothing had to be made up to start the store.
- The Redux DevTools browser extension works in development, and is off in production builds.

## Adding state

A slice is one piece of state with the actions that change it. The names below are only an example.

1. Create the slice next to the feature it belongs to, for example `cart/cartSlice.ts`:

   ```ts
   import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

   interface CartState {
     /** Variant ID → quantity. */
     quantities: Record<string, number>;
   }

   const initialState: CartState = { quantities: {} };

   export const cartSlice = createSlice({
     name: "cart",
     initialState,
     reducers: {
       quantitySet: (state, action: PayloadAction<{ variantId: string; quantity: number }>) => {
         const { variantId, quantity } = action.payload;
         state.quantities[variantId] = quantity;
       },
     },
     selectors: {
       selectItemCount: ({ quantities }) =>
         Object.values(quantities).reduce((total, quantity) => total + quantity, 0),
     },
   });

   export const { quantitySet } = cartSlice.actions;
   export const { selectItemCount } = cartSlice.selectors;
   ```

2. Add it in `store.ts`: `const rootReducer = combineSlices(cartSlice);`

3. Use it in a component:

   ```tsx
   const itemCount = useAppSelector(selectItemCount);
   const dispatch = useAppDispatch();

   dispatch(quantitySet({ variantId, quantity: 2 }));
   ```

## Rules

- Use `useAppSelector` and `useAppDispatch`, not the plain hooks from `react-redux`.
- Changing `state` directly is fine inside `createSlice` reducers, because Redux Toolkit makes a safe copy. Nowhere else.
- Reducers only work out the next state: no API calls, `localStorage`, dates or random values.
- Store only plain data that can be written as JSON.
- Store the least possible, and work out the rest in selectors, such as totals and counts.

## Plan: shopping cart

Agreed, not built yet. The full design is in [cart-design.md](../../../../Tech/Notes/cart-design.md).

- The cart works the same for guests and signed-in customers. It is not saved in the database.
- Redux holds only variant IDs and quantities. Names, prices and availability come fresh from the API through React Query.
- There is one cart per account and market. Redux holds the one on show. A guest's cart moves into the account's at sign-in.
- A listener outside the reducers saves it in `localStorage` after each change.

## Changes

| Date       | Change                                          |
| ---------- | ----------------------------------------------- |
| 2027-01-01 | Redux Toolkit installed and connected. No state |
| 2027-01-01 | Cart designed: browser only, no server copy     |
