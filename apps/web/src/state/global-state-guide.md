# Global state guide

How this website uses Redux Toolkit. Add every Redux-related decision and feature here.

**Status:** holds the shopping cart.

## When to use it

Use Redux only for state that **unrelated parts of the site share** and that **no other tool already holds**.

| State                                       | Where it belongs            |
| ------------------------------------------- | --------------------------- |
| Products, prices, stock, policies           | React Query                 |
| Storefront filters, sorting and page number | Page address                |
| Forms                                       | React Hook Form             |
| One page's own state                        | `useState` or a custom hook |
| Shopping cart                               | Redux                       |

Never copy API data into Redux. The copy goes out of date, and then there are two versions to keep in step.

**Example:** the variants chosen on a product page stay in `storefront/useSelection.ts`. Only that page uses them, and they start again for each product. "Add to cart" sends them to Redux, because the header and the cart page need them too.

## What is set up

| File                   | What it does                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| `store.ts`             | The store, and the types `RootState` and `AppDispatch`                |
| `hooks.ts`             | `useAppSelector` and `useAppDispatch`, which know our types           |
| `app/AppProviders.tsx` | Makes the store available to the whole site, including `admin-portal` |

- The folder is called `state` because "store" already means the jewellery shop in this project.
- The Redux DevTools browser extension works in development, and is off in production builds.

## Adding state

A slice is one piece of state with the actions that change it. Use the cart as the example: `cart/cartSlice.ts`.

1. Create the slice next to the feature it belongs to, with its state, actions (`reducers`) and `selectors`. Name actions after what happened: `linesAdded`, not `setLines`.
2. Add it in `store.ts`: `combineSlices(cartSlice, newSlice)`.
3. Use it in a component:

   ```tsx
   const pieceCount = useAppSelector(selectPieceCount);
   const dispatch = useAppDispatch();

   dispatch(quantitySet({ variantId, quantity: 2 }));
   ```

4. If a change must also do something outside Redux, such as saving, add a listener like `cart/cartListener.ts`.

## Rules

- Use `useAppSelector` and `useAppDispatch`, not the plain hooks from `react-redux`.
- Changing `state` directly is fine inside `createSlice` reducers, because Redux Toolkit makes a safe copy. Nowhere else.
- Reducers only work out the next state: no API calls, `localStorage`, dates or random values.
- Store only plain data that can be written as JSON.
- Store the least possible, and work out the rest in selectors, such as totals and counts.

## Shopping cart

Why it works this way is in [cart-design.md](../../../../Tech/Notes/cart-design.md).

| File in `cart/`   | What it does                                                                      |
| ----------------- | --------------------------------------------------------------------------------- |
| `cartSlice.ts`    | The cart on show: its key and its lines (variant ID and quantity)                 |
| `cartLines.ts`    | The rules for adding, changing and joining lines, with the limits                 |
| `cartListener.ts` | Saves the cart in `localStorage` after each change                                |
| `cartStorage.ts`  | Reads and writes saved carts, one per account and market. Ignores anything broken |
| `useCartSync.ts`  | Opens the right cart when the account, market or another tab changes              |

- `key` is null for a moment after the page loads, until we know who is signed in, and always for admins, who have no cart. Check `selectCartKey` before letting anyone add something, and `useCanBuy` (`lib/account.ts`) before showing anything about buying.
- `cartOpened` shows a saved cart and is not saved again. Otherwise two open tabs would keep answering each other.
- Names, prices and availability come from the API through React Query (`cart.preview`). Never put them in the slice.

## Changes

| Date       | Change                                          |
| ---------- | ----------------------------------------------- |
| 2027-01-01 | Redux Toolkit installed and connected. No state |
| 2027-01-01 | Cart designed: browser only, no server copy     |
| 2027-01-01 | Cart slice, saving and syncing added            |
| 2027-01-01 | "Add to cart" on the product page uses the cart |
| 2027-01-01 | Cart page: undo a removal. Admins have no cart  |
