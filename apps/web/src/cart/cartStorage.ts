import { LOCALES } from "@homie/shared";
import type { CartLine } from "@homie/shared/schemas/cart";
import { addLines, mergeGuestLines } from "./cartLines";

/** Raise this when the saved shape changes, and convert the old one in `parseLines`. */
const version = 1;
const markets = new Set(Object.values(LOCALES).map(({ market }) => market));

/** Used while the browser blocks storage. Lasts until the page is closed. */
const memory = new Map<string, string>();

/** One cart per account and market. `accountId` is null for guests. */
export const cartKey = (accountId: string | null, market: string) =>
  `homie-cart:${accountId ?? "guest"}:${market}`;

export function readCart(key: string): CartLine[] {
  let saved = memory.get(key) ?? null;
  try {
    saved ??= localStorage.getItem(key);
  } catch {
    // Storage is blocked.
  }
  return saved ? parseLines(saved) : [];
}

export function saveCart(key: string, lines: CartLine[]) {
  const text = JSON.stringify({ version, lines });
  try {
    if (lines.length > 0) localStorage.setItem(key, text);
    else localStorage.removeItem(key);
    memory.delete(key);
  } catch {
    memory.set(key, text);
  }
}

/** At sign-in, so that what a guest chose is still there when they check out. */
export function moveGuestCarts(accountId: string) {
  for (const market of markets) {
    const guestKey = cartKey(null, market);
    const guest = readCart(guestKey);
    if (guest.length === 0) continue;
    const accountKey = cartKey(accountId, market);
    saveCart(accountKey, mergeGuestLines(readCart(accountKey), guest));
    saveCart(guestKey, []);
  }
}

/** Anything unreadable is left out. Not checked with Zod, which would slow down the first load. */
function parseLines(text: string): CartLine[] {
  try {
    const saved = JSON.parse(text) as { version?: unknown; lines?: unknown };
    if (saved.version !== version || !Array.isArray(saved.lines)) return [];
    // Adding them one by one applies the limits, which may be lower than when this was saved.
    return addLines([], saved.lines.filter(isLine));
  } catch {
    return [];
  }
}

function isLine(value: unknown): value is CartLine {
  const { variantId, quantity } = (value ?? {}) as Partial<CartLine>;
  return typeof variantId === "string" && Number.isInteger(quantity) && Number(quantity) > 0;
}
