import { marketSchema, type Market } from "../../db/entities.js";
import { keys } from "../../db/items.js";
import { getItem } from "../../db/table.js";

export async function getMarket(marketId: string): Promise<Market | null> {
  const item = await getItem(keys.market(marketId));
  return item ? marketSchema.parse(item) : null;
}
