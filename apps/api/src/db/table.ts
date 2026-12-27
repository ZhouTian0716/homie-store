import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  paginateQuery,
  type QueryCommandInput,
} from "@aws-sdk/lib-dynamodb";

/** Only repositories (and the seed script) use this. */
export const db = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: process.env.AWS_REGION ?? "ap-southeast-2" }),
  { marshallOptions: { removeUndefinedValues: true } }
);

function tableName() {
  const name = process.env.TABLE_NAME;
  if (!name) throw new Error("TABLE_NAME is not set");
  return name;
}

export async function getItem(key: { PK: string; SK: string }): Promise<unknown> {
  const { Item } = await db.send(new GetCommand({ TableName: tableName(), Key: key }));
  return Item;
}

/** All results, however many pages DynamoDB splits them into. */
export async function queryAll(query: Omit<QueryCommandInput, "TableName">): Promise<unknown[]> {
  const items: unknown[] = [];
  for await (const page of paginateQuery({ client: db }, { TableName: tableName(), ...query })) {
    items.push(...(page.Items ?? []));
  }
  return items;
}
