import type { Market, Store } from "../../db/entities.js";
import { cached } from "../../lib/cache.js";
import { getMarket } from "./repository.js";

/** The markets a store sells in, without any that are switched off. */
export async function listStoreMarkets(store: Store): Promise<Market[]> {
  const markets = await Promise.all(
    store.markets.map((id) => cached(`market:${id}`, () => getMarket(id)))
  );
  return markets.filter((market) => market !== null).filter(({ enabled }) => enabled);
}
