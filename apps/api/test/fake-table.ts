import { DynamoDBDocumentClient, GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { toItem } from "../src/db/items.js";
import type { Entity } from "../src/db/entities.js";
import { clearCache } from "../src/lib/cache.js";

const realSend = DynamoDBDocumentClient.prototype.send;

/** Answers the API's reads from a list of records, using the real keys. Two items per page. */
export function fakeTable(records: Entity[]) {
  process.env.TABLE_NAME = "test-table";
  clearCache();
  const items = records.map((record): Record<string, unknown> => toItem(record));
  const reads: string[] = [];

  DynamoDBDocumentClient.prototype.send = (async (command: unknown) => {
    if (command instanceof GetCommand) {
      const { PK, SK } = command.input.Key ?? {};
      reads.push(`get ${PK}`);
      return { Item: items.find((item) => item.PK === PK && item.SK === SK) };
    }
    if (command instanceof QueryCommand) {
      const { IndexName = "", ExpressionAttributeValues: values = {} } = command.input;
      const start = (command.input.ExclusiveStartKey?.at as number | undefined) ?? 0;
      reads.push(`query ${values[":pk"]}`);
      const found = items.filter(
        (item) =>
          item[`${IndexName}PK`] === values[":pk"] &&
          String(item[`${IndexName}SK`]).startsWith((values[":sk"] as string | undefined) ?? "")
      );
      const end = start + 2;
      return {
        Items: found.slice(start, end),
        LastEvaluatedKey: end < found.length ? { at: end } : undefined,
      };
    }
    throw new Error("Unexpected command");
  }) as typeof realSend;
  return { reads };
}

export function restoreTable() {
  DynamoDBDocumentClient.prototype.send = realSend;
  delete process.env.TABLE_NAME;
  clearCache();
}
