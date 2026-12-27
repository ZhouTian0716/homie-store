import { categorySchema, type Category } from "../../db/entities.js";
import { keys } from "../../db/items.js";
import { queryAll } from "../../db/table.js";

export async function listCategories(storeId: string): Promise<Category[]> {
  const items = await queryAll({
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: { ":pk": keys.storePartition(storeId), ":sk": keys.categoryPrefix },
  });
  return categorySchema
    .array()
    .parse(items)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
