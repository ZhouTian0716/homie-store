import { TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { toItem } from "../src/db/items.js";
import type { Entity } from "../src/db/entities.js";
import { clearCache } from "../src/lib/cache.js";

const realSend = DynamoDBDocumentClient.prototype.send;

/** Stands in for the table, with a list of records and the real keys. Two items per page. */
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
    if (command instanceof TransactWriteCommand) {
      const puts = (command.input.TransactItems ?? []).map(({ Put }) => {
        const saved = Put?.Item ?? {};
        const index = items.findIndex((item) => item.PK === saved.PK && item.SK === saved.SK);
        const replaces = Put?.ExpressionAttributeValues?.[":replaces"] as string | undefined;
        return { saved, index, allowed: items[index]?.updatedAt === replaces };
      });
      if (!puts.every(({ allowed }) => allowed)) {
        throw new TransactionCanceledException({
          message: "Transaction cancelled",
          $metadata: {},
          CancellationReasons: [{ Code: "ConditionalCheckFailed" }],
        });
      }
      for (const { saved, index } of puts) items.splice(index < 0 ? items.length : index, 1, saved);
      return {};
    }
    if (command instanceof QueryCommand) {
      const { IndexName = "", ExpressionAttributeValues: values = {} } = command.input;
      const sortKey = values[":sk"] as string | undefined;
      const isPrefix = command.input.KeyConditionExpression?.includes("begins_with");
      const start = (command.input.ExclusiveStartKey?.at as number | undefined) ?? 0;
      reads.push(`query ${values[":pk"]}`);
      const found = items.filter(
        (item) =>
          item[`${IndexName}PK`] === values[":pk"] &&
          (isPrefix
            ? String(item[`${IndexName}SK`]).startsWith(sortKey ?? "")
            : sortKey === undefined || item[`${IndexName}SK`] === sortKey)
      );
      if (command.input.ScanIndexForward === false) {
        found.sort((a, b) =>
          String(b[`${IndexName}SK`]).localeCompare(String(a[`${IndexName}SK`]))
        );
      }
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
