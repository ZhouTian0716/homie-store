import { cartLimits } from "@homie/shared/cart";
import { configureStore } from "@reduxjs/toolkit";
import { expect, test } from "@playwright/test";
import { addLines, findLimit, mergeGuestLines } from "./cartLines";
import { cartListener } from "./cartListener";
import {
  cartCleared,
  cartClosed,
  cartOpened,
  cartSlice,
  lineRemoved,
  lineRestored,
  linesAdded,
  quantitySet,
  selectPieceCount,
} from "./cartSlice";
import { cartKey, moveGuestCarts, readCart, saveCart } from "./cartStorage";

const line = (variantId: string, quantity = 1) => ({ variantId, quantity });
const many = (count: number, prefix = "v") =>
  Array.from({ length: count }, (_, index) => line(`${prefix}${index}`));
const { maxLines, maxQuantity } = cartLimits;

/** Stands in for the browser's storage. `blocked` throws, as private windows can. */
function fakeStorage({ blocked = false } = {}) {
  const items = new Map<string, string>();
  const check = () => {
    if (blocked) throw new Error("Storage is blocked");
  };
  globalThis.localStorage = {
    getItem: (key: string) => (check(), items.get(key) ?? null),
    setItem: (key: string, value: string) => (check(), void items.set(key, value)),
    removeItem: (key: string) => (check(), void items.delete(key)),
  } as Storage;
  return items;
}

test.describe("lines", () => {
  test("adding a variant again raises its quantity, up to the limit, and keeps its place", () => {
    const lines = addLines([line("a", 2), line("b")], [line("a", 3), line("c")]);
    expect(lines).toEqual([line("a", 5), line("b"), line("c")]);
    expect(addLines(lines, [line("a", maxQuantity)])[0]).toEqual(line("a", maxQuantity));
  });

  test("a full cart takes no new variants, but more of what it has", () => {
    const lines = addLines(many(maxLines), [line("new"), line("v0", 2)]);
    expect(lines).toHaveLength(maxLines);
    expect(lines[0]).toEqual(line("v0", 3));
  });

  test("says which limit keeps something out", () => {
    expect(findLimit([line("a", 2)], [line("a", 3), line("b")])).toBeNull();
    expect(findLimit([line("a", 2)], [line("a", maxQuantity)])).toBe("maxQuantity");
    expect(findLimit(many(maxLines), [line("v0")])).toBeNull();
    expect(findLimit(many(maxLines), [line("v0"), line("new")])).toBe("maxLines");
  });

  test("a guest's cart joins the account's, with the higher quantity", () => {
    expect(mergeGuestLines([line("a", 2), line("b", 3)], [line("b"), line("c")])).toEqual([
      line("a", 2),
      line("b", 3),
      line("c"),
    ]);
    const merged = mergeGuestLines(many(maxLines), many(2, "guest"));
    expect(merged).toHaveLength(maxLines);
    expect(merged[0]?.variantId).toBe("v2"); // the two oldest are gone
    expect(merged.at(-1)?.variantId).toBe("guest1");
  });
});

test.describe("saving", () => {
  const key = cartKey(null, "AU");

  test("each change is saved, but opening a cart is not", () => {
    const items = fakeStorage();
    const store = configureStore({
      reducer: { cart: cartSlice.reducer },
      middleware: (getDefault) => getDefault().prepend(cartListener.middleware),
    });
    store.dispatch(cartOpened({ key, lines: [line("a")] }));
    expect(items.size).toBe(0);

    store.dispatch(linesAdded([line("b", 2)]));
    expect(readCart(key)).toEqual([line("a"), line("b", 2)]);
    store.dispatch(quantitySet(line("b", 5)));
    store.dispatch(quantitySet(line("unknown", 5)));
    store.dispatch(lineRemoved({ variantId: "a" }));
    expect(readCart(key)).toEqual([line("b", 5)]);
    expect(selectPieceCount(store.getState())).toBe(5);
    const restored = { line: line("a"), index: 0 };
    store.dispatch(lineRestored(restored));
    store.dispatch(lineRestored(restored)); // already there
    expect(readCart(key)).toEqual([line("a"), line("b", 5)]);
    // Closing only stops showing the cart. It stays saved.
    store.dispatch(cartClosed());
    expect(selectPieceCount(store.getState())).toBe(0);
    expect(readCart(key)).toHaveLength(2);
    store.dispatch(cartOpened({ key, lines: readCart(key) }));
    store.dispatch(cartCleared());
    expect(items.size).toBe(0);
  });

  test("anything unreadable is left out", () => {
    const items = fakeStorage();
    const read = (text: string) => {
      items.set(key, text);
      return readCart(key);
    };
    for (const text of ["{oops", "null", "[]", '{"version":2,"lines":[]}', '{"version":1}']) {
      expect(read(text)).toEqual([]);
    }
    const lines = [
      null,
      { variantId: 1, quantity: 1 },
      line("a", 0),
      line("b", 1.5),
      line("c", 999),
    ];
    expect(read(JSON.stringify({ version: 1, lines }))).toEqual([line("c", maxQuantity)]);
  });

  test("at sign-in, the guest carts of every market move to the account", () => {
    const items = fakeStorage();
    saveCart(cartKey(null, "AU"), [line("a")]);
    saveCart(cartKey(null, "CN"), [line("b")]);
    saveCart(cartKey("user-1", "AU"), [line("c")]);
    moveGuestCarts("user-1");
    expect(readCart(cartKey("user-1", "AU"))).toEqual([line("c"), line("a")]);
    expect(readCart(cartKey("user-1", "CN"))).toEqual([line("b")]);
    expect([...items.keys()].filter((item) => item.includes("guest"))).toEqual([]);
  });

  test("works until the page closes if the browser blocks storage", () => {
    fakeStorage({ blocked: true });
    saveCart(key, [line("a", 2)]);
    expect(readCart(key)).toEqual([line("a", 2)]);
  });
});
