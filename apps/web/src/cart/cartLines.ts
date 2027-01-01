import { cartLimits } from "@homie/shared/cart";
import type { CartLine } from "@homie/shared/schemas/cart";

/** From 1 to the limit. */
const clampQuantity = (quantity: number) =>
  Math.min(Math.max(Math.trunc(quantity), 1), cartLimits.maxQuantity);

/** Two of the same ring count as two. */
export const countPieces = (lines: CartLine[]) =>
  lines.reduce((total, { quantity }) => total + quantity, 0);

/** Adds to what is there. A variant that is already in the cart gets a higher quantity. */
export function addLines(lines: CartLine[], added: CartLine[]): CartLine[] {
  const quantities = new Map(lines.map(({ variantId, quantity }) => [variantId, quantity]));
  for (const { variantId, quantity } of added) {
    const current = quantities.get(variantId);
    if (current === undefined && quantities.size >= cartLimits.maxLines) continue;
    quantities.set(variantId, clampQuantity((current ?? 0) + quantity));
  }
  return [...quantities].map(([variantId, quantity]) => ({ variantId, quantity }));
}

/** A name from `cartLimits`. */
export type CartLimit = keyof typeof cartLimits;

/** Which limit stops some of this from being added, if any. */
export function findLimit(lines: CartLine[], added: CartLine[]): CartLimit | null {
  const result = addLines(lines, added);
  if (countPieces(result) === countPieces(lines) + countPieces(added)) return null;
  const ids = new Set(result.map(({ variantId }) => variantId));
  return added.every(({ variantId }) => ids.has(variantId)) ? "maxQuantity" : "maxLines";
}

/**
 * Joins a guest's cart with the account's at sign-in. Of the same variant, the higher quantity
 * stays: adding them up would double what someone added twice by accident. If there are too many
 * lines, the account's oldest ones go.
 */
export function mergeGuestLines(account: CartLine[], guest: CartLine[]): CartLine[] {
  const saved = new Map(account.map(({ variantId, quantity }) => [variantId, quantity]));
  const guestIds = new Set(guest.map(({ variantId }) => variantId));
  return [
    ...account.filter(({ variantId }) => !guestIds.has(variantId)),
    ...guest.map(({ variantId, quantity }) => ({
      variantId,
      quantity: Math.max(quantity, saved.get(variantId) ?? 0),
    })),
  ].slice(-cartLimits.maxLines);
}

/** Changes one line. Does nothing if the variant is not in the cart. */
export const setLineQuantity = (lines: CartLine[], { variantId, quantity }: CartLine) =>
  lines.map((line) =>
    line.variantId === variantId ? { variantId, quantity: clampQuantity(quantity) } : line
  );
