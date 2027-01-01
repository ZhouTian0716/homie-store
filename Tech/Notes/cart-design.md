# Cart design

> Status: **built, all 4 steps** (§10). Checkout is next (§8). Last updated: 1 January 2027.
> Covers retail shoppers (B2C) only. Quote requests are on hold until they are discussed with Jam.

## 1. Summary

- The cart works the **same for guests and signed-in customers**. Only checkout needs an account.
- There is **one cart per account and market** in each browser. Guests have their own.
- The cart lives **in the browser**: Redux while the site is open, `localStorage` between visits. Nothing is saved in our database.
- It holds only **which variant and how many**. Names, prices and availability always come fresh from the API.
- It is a wish, not a promise: it does not hold stock or fix a price. Checkout does both.

## 2. Decisions

| #   | Decision                                                                 | Why                                                                                                   |
| --- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| C1  | No cart in the database                                                  | See §3                                                                                                |
| C2  | Guests can do everything except check out                                | Shoppers see real prices before we ask for an account                                                 |
| C3  | One cart per account and market                                          | One person can have several accounts, and each market has its own prices and currency                  |
| C4  | No prices in the cart                                                    | A saved price goes out of date, and anyone can edit their own browser storage                         |
| C5  | After "Add to cart", a side panel opens: "View cart" and "Keep shopping" | Confirms what was added without leaving the product page                                              |
| C6  | Shoppers see "Only a few left" at 3 or fewer, otherwise "In stock"       | Competitors cannot simply read our stock levels                                                       |
| C7  | A variant without a price cannot be added                                | It cannot be paid for. Mostly custom designs, which come later. "Contact us" is shown instead        |
| C8  | At most 10 of one variant, and 30 different variants                     | Enough for retail, stops typing mistakes, and limits how much stock can be guessed. Easy to change: see §5 |
| C9  | Admin accounts have no cart and cannot check out                         | They belong to people who run the shop, not to shoppers                                               |

The minimum order quantity is for wholesale, so the cart ignores it.

## 3. Why not in the database?

The order is the record the business needs, and checkout creates it in the database. A cart is only a draft of one.

| We gain                                                           | We give up                                                                    |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| One way of working for guests and customers                       | The same cart on a phone and a computer                                       |
| No database reads or writes for carts, most of which are never bought | Emails about a forgotten cart                                                 |
| No personal data to protect or delete                             | Seeing in admin what shoppers add but don't buy                               |
| Works the moment the page opens, without waiting for the API      | Certainty: clearing the browser clears the cart, and Safari can delete it after 7 days without a visit |

**Think again when** customers ask for their cart on another device, or we want to send forgotten-cart emails. The saved shape in §4 can then move to the database as it is, with one record per user, store and market.

## 4. What is saved

One `localStorage` entry per account and market:

| Who              | Key                          |
| ---------------- | ---------------------------- |
| Guest, Australia | `homie-cart:guest:AU`        |
| Account, China   | `homie-cart:<Cognito sub>:CN` |

The `sub` is Cognito's permanent user ID, so the cart survives a change of email. Each store has its own web address, so browsers already keep the stores apart. Each entry looks like this:

```json
{
  "version": 1,
  "lines": [{ "variantId": "01M2VFCX…", "quantity": 2 }]
}
```

- **Lines stay in the order they were added.** Adding a variant again raises its quantity.
- **`version`** lets a later release recognise and convert an old cart.
- **Unreadable data becomes an empty cart,** never an error page. The check is a small function, not Zod: the header loads on every page, and Zod must stay out of the first download ([validation rules](../../.claude/rules/validation.md)).
- **Quantities above the limit are lowered when the cart is read.** Otherwise the API would refuse a cart saved before we lowered the limit.
- **If `localStorage` is blocked,** the cart still works until the page is closed.
- **Other open tabs follow** through the browser's `storage` event.

### Signing in and out

| What happens                  | What the cart does                                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| A guest signs in              | The guest carts of every market move into the account's carts, and the guest carts are emptied      |
| Both have the same variant    | The higher quantity stays. Adding them up would double an item that someone added twice by accident |
| Together over 30 variants     | The guest's lines are kept first, because they are the newest                                       |
| Signing out, or session ended | The guest cart shows again, normally empty. The account's cart waits in this browser                |
| An admin signs in             | No cart is shown. The guest cart stays as it is and shows again after signing out                   |
| Another account signs in      | It sees only its own cart                                                                           |
| The page is still loading     | The cart waits until we know who is signed in, so it never shows the wrong one                      |

Without the first row, a guest who signs in to check out would arrive at an empty cart.

**Knowing the account:** every page asks for the account ID and whether it is an admin (`lib/account.ts`), which is read from the saved sign-in, usually without a request. The sign-in library is large, so it stays out of the first download and loads after the page is shown. The number on the cart icon appears then. If the sign-in cannot be read, the guest cart is used, and it moves to the account later.

### Switching market

Switching language also switches market here, so a shopper who changes to Chinese sees their China cart, which can be empty. Nothing is lost: switching back shows the first cart again. An empty cart page says so if another market's cart has items, for example "Pieces in your Australia cart: 2", with a link.

## 5. Who does what

| Part             | Job                                                                       |
| ---------------- | ------------------------------------------------------------------------- |
| Redux cart slice | The cart on show, and the actions: open, close, add, set quantity, remove, restore, clear (`cart/cartSlice.ts`) |
| `localStorage`   | Written after each change, by a listener outside the reducers (`cart/cartListener.ts`, `cart/cartStorage.ts`) |
| `useCartSync`    | Opens the right cart when the account, market or another tab changes      |
| API              | Names, pictures, prices, availability and the subtotal                    |
| React Query      | Holds the API's answer. Never copied into Redux                           |

Two packages were considered. `redux-persist` was last released in 2019, and we need only a few lines, so we write them ourselves. Redux Toolkit 2.17 and React Redux 9.3 are already installed and are the latest versions.

### Limits in one place

`packages/shared/src/cart.ts` holds the numbers, used by both the website and the API. Changing one there changes it everywhere, including the messages:

```ts
export const cartLimits = {
  /** Of one variant. */
  maxQuantity: 10,
  /** Different variants in one cart. */
  maxLines: 30,
};

/** Shoppers see "Only a few left" at this many or fewer. */
export const fewLeftAt = 3;
```

It has no Zod, so pages that load first can use it too.

### New API call: `cart.preview`

A public query that saves nothing.

**Input:** lines of `variantId` and `quantity`, within the limits above.

**Output:** the subtotal of everything that can be bought, and for each line:

| Field                              | Notes                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| `variantId`, `quantity`            | As sent                                                                                |
| `product`                          | Name, slug, options in words, `availability`, `leadTimeDays`, and picture: the variant's own, else the product's. Null if it is no longer sold |
| `unitPrice`                        | In the market's currency. Null if there is no price                                    |
| `lineTotal`                        | Null if there is a problem, and then it is not in the subtotal                         |
| `problem`                          | `unavailable`, `soldOut`, `tooMany`, `noPrice` or null                                 |
| `maxQuantity`                      | Only with `tooMany`: the most that can be bought                                       |

The API does all sums, so money is worked out in one place. The same function will later price the order at checkout.

The same variant twice is refused, because each line could pass the stock check alone but not together.

### Stock on the product page

`products.bySlug` sends `availability` (`inStock`, `fewLeft`, `madeToOrder` or `soldOut`) instead of the exact stock, so the number never leaves the API. The product page allows up to the limit, and the cart says if that is too many.

This hides stock levels from a casual look, not from someone who keeps trying quantities. They can learn at most whether we have 10.

## 6. What the shopper sees

- **Product page:** "Add to cart" adds every chosen variant with its quantity. Variants without a price are left out, and a note says so. "Contact us" takes the place of the note once that page exists. Hidden if the store's `buyingOptions.cart` is off for the market.
- **Side panel:** what was just added with everything the cart has of it, any problem (§7), the subtotal of the whole cart, "View cart" and "Keep shopping". It says so if a limit kept something out.
- **Header:** a cart icon with the number of pieces. Its label says the number too, for screen readers. On phones it stays beside the menu button, so the number is always in view.
- **Cart page** (`/en-au/cart`): picture, name, options, price, quantity and remove for each line, then the subtotal. Removing offers "Undo".
- **Empty cart:** a short message and a link to the storefront.
- **Australia:** the same tax and delivery notes as the product page. No GST amount until we are registered ([payment plan](../third-party-integrations/payment.md)).
- **Checkout button:** guests go to sign-in and come back to the cart. Customers see that checkout is not open yet until it exists.
- **Admins:** no cart icon and no "Add to cart". The product page and the cart page say that admin accounts cannot buy.

All text is in English and Chinese.

## 7. When something changed

The cart never changes a line silently. It explains the problem and lets the shopper decide.

| What happened                     | What the cart does                                                         |
| --------------------------------- | -------------------------------------------------------------------------- |
| Price changed                     | Shows the current price                                                    |
| Sold out                          | Says so. Not in the subtotal                                               |
| Fewer left than chosen            | "You can buy up to 2", with a button to change it. Not in the subtotal     |
| No longer sold in this market     | Says so, with a remove button                                              |
| Product removed or unpublished    | "No longer available", with a remove button                                |
| Price removed (on request)        | Says so. Not in the subtotal                                               |
| The API cannot be reached         | Keeps the cart, and offers to try again                                    |

Checkout stays off while any line has a problem.

Stock and prices can be up to a minute old, because the catalogue is cached. That is fine for a cart. **Checkout must read them fresh** and take the stock in the same transaction that creates the order.

## 8. Handing over to checkout

1. The browser sends variant IDs, quantities and the address. Never prices.
2. The API checks the sign-in and refuses admins: hiding the buttons is not protection. It prices everything again, creates the order and holds the stock. If the total differs from what was shown, the shopper must agree first.
3. That account's cart for that market is emptied only when the order is **paid**, not when the shopper leaves for Stripe. Someone who cancels the payment still has their cart.

## 9. To confirm

| Question                                                       | Suggestion                                                                                                  | Who        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------- |
| Where does "Contact us" lead?                                  | A later module, not urgent. Until it exists, a note says the piece cannot be added                          | Joe, later |
| Must everyone have an account to pay?                          | Agreed for now. Some shoppers leave when asked to sign up, so measure it once checkout is live              | Joe, later |

## 10. Order of work

Each step works by itself and can be reviewed alone.

| Step | What                                                         | Done when                                                                   |
| ---- | ------------------------------------------------------------ | --------------------------------------------------------------------------- |
| 1 ✅ | `cart.preview`, and `availability` instead of exact stock    | API tests cover every problem in §7, and no response holds a stock number   |
| 2 ✅ | Cart slice, `localStorage`, header icon                      | The cart survives a reload, follows in a second tab, and moves from guest to account at sign-in |
| 3 ✅ | "Add to cart" and the side panel                             | Several variants can be added at once                                       |
| 4 ✅ | Cart page, and no cart for admins                            | Every problem in §7 is shown, in both languages and on a phone              |

**Browser tests:** add, change, remove and undo; reload; two tabs; broken saved data; switching market and back; a guest signing in and returning to the cart; two accounts in one browser.

With each Redux change, update the [global state guide](../../apps/web/src/state/global-state-guide.md) too.
