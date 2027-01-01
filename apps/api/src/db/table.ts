import { DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  paginateQuery,
  QueryCommand,
  TransactWriteCommand,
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

interface Put {
  item: Record<string, unknown>;
  /** The `updatedAt` of the version this replaces. Without it, the item must be new. */
  replaces?: string;
}

/** Saves all or nothing. False if an item already exists, or has changed since it was read. */
export async function putItems(puts: Put[]): Promise<boolean> {
  const TransactItems = puts.map(({ item, replaces }) => ({
    Put: {
      TableName: tableName(),
      Item: item,
      ...(replaces
        ? {
            ConditionExpression: "updatedAt = :replaces",
            ExpressionAttributeValues: { ":replaces": replaces },
          }
        : { ConditionExpression: "attribute_not_exists(PK)" }),
    },
  }));
  try {
    await db.send(new TransactWriteCommand({ TransactItems }));
    return true;
  } catch (error) {
    const refused =
      error instanceof TransactionCanceledException &&
      error.CancellationReasons?.some(({ Code }) => Code === "ConditionalCheckFailed");
    if (refused) return false;
    throw error;
  }
}

/** Only the first result, in the order of the sort key. */
export async function queryFirst(query: Omit<QueryCommandInput, "TableName">): Promise<unknown> {
  const { Items } = await db.send(new QueryCommand({ TableName: tableName(), ...query, Limit: 1 }));
  return Items?.[0];
}

/** All results, however many pages DynamoDB splits them into. */
export async function queryAll(query: Omit<QueryCommandInput, "TableName">): Promise<unknown[]> {
  const items: unknown[] = [];
  for await (const page of paginateQuery({ client: db }, { TableName: tableName(), ...query })) {
    items.push(...(page.Items ?? []));
  }
  return items;
}
