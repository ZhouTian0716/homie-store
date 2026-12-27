import { TRPCError } from "@trpc/server";
import type { Store } from "../../db/entities.js";
import { cached } from "../../lib/cache.js";
import { getStore } from "./repository.js";

/** Used when a caller sends no X-Store-Id: the only store that is open. */
const defaultStoreId = "jewellery";

export async function getActiveStore(storeId = defaultStoreId): Promise<Store> {
  // The ID comes from a header, so check its form before it becomes a cache key.
  const store = /^[a-z0-9-]{1,40}$/.test(storeId)
    ? await cached(`store:${storeId}`, () => getStore(storeId))
    : null;
  if (store?.status !== "active") {
    throw new TRPCError({ code: "NOT_FOUND", message: "Unknown store" });
  }
  return store;
}
