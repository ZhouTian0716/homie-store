import type { CartLine } from "@homie/shared/schemas/cart";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { addLines, countPieces, setLineQuantity } from "./cartLines";

interface CartState {
  /**
   * Which saved cart this is: one per account and market. Null until we know who is signed in, and for
   * admins, who have no cart.
   */
  key: string | null;
  /** In the order they were added. Names and prices come from the API. */
  lines: CartLine[];
}

const initialState: CartState = { key: null, lines: [] };

/** The cart on show. `cartListener` saves each change in the browser. */
export const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    /** Shows a saved cart: after loading the page, signing in or out, or switching market. */
    cartOpened: (_state, { payload }: PayloadAction<{ key: string; lines: CartLine[] }>) => payload,
    cartClosed: () => initialState,
    linesAdded: (state, { payload }: PayloadAction<CartLine[]>) => {
      state.lines = addLines(state.lines, payload);
    },
    quantitySet: (state, { payload }: PayloadAction<CartLine>) => {
      state.lines = setLineQuantity(state.lines, payload);
    },
    lineRemoved: (state, { payload }: PayloadAction<{ variantId: string }>) => {
      state.lines = state.lines.filter(({ variantId }) => variantId !== payload.variantId);
    },
    /** Undoes `lineRemoved`, in the same place. */
    lineRestored: (state, { payload }: PayloadAction<{ line: CartLine; index: number }>) => {
      const { line, index } = payload;
      if (state.lines.some(({ variantId }) => variantId === line.variantId)) return;
      state.lines.splice(index, 0, line);
    },
    cartCleared: (state) => {
      state.lines = [];
    },
  },
  selectors: {
    selectCartLines: ({ lines }) => lines,
    /** Null for a moment while the page loads. Nothing can be added until then. */
    selectCartKey: ({ key }) => key,
    selectPieceCount: ({ lines }) => countPieces(lines),
  },
});

export const {
  cartOpened,
  cartClosed,
  linesAdded,
  quantitySet,
  lineRemoved,
  lineRestored,
  cartCleared,
} = cartSlice.actions;
export const { selectCartLines, selectCartKey, selectPieceCount } = cartSlice.selectors;
