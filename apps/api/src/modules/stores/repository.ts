import { storeSchema, type Store } from "../../db/entities.js";
import { keys } from "../../db/items.js";
import { getItem } from "../../db/table.js";

export async function getStore(storeId: string): Promise<Store | null> {
  const item = await getItem(keys.store(storeId));
  return item ? storeSchema.parse(item) : null;
}
