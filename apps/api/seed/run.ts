import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, paginateScan, PutCommand } from "@aws-sdk/lib-dynamodb";
import { parseArgs } from "node:util";
import { toItem } from "../src/db/items.js";
import { db } from "../src/db/table.js";
import { buildSeed } from "./build.js";

/**
 * Fills an environment's table with the demo catalogue:
 *
 *   pnpm seed:dev             adds what is missing, and leaves existing records alone
 *   pnpm seed:dev --reset     deletes the seeded records first, then adds them all again
 *   pnpm seed:dev --dry-run   only counts
 *
 * `--reset` finds seeded records by their `demo` field, so anything else in the table stays.
 */
const { values } = parseArgs({
  options: {
    env: { type: "string" },
    reset: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    yes: { type: "boolean", default: false },
  },
});
const { env, reset } = values;
if (env !== "dev" && env !== "prod") throw new Error("Pass --env dev or --env prod");
if (env === "prod" && reset && !values.yes) {
  throw new Error("This deletes the demo records in PROD, with any edits to them. Add --yes.");
}

const TableName = `homie-store-${env}`; // infra/lib/data-stack.ts
const records = buildSeed();
const counts: Record<string, number> = {};
for (const { entityType } of records) counts[entityType] = (counts[entityType] ?? 0) + 1;
console.log(`${TableName}: ${records.length} records`, counts);

if (!values["dry-run"]) {
  if (reset) console.log(`Deleted ${await deleteSeeded()} seeded records`);
  const added = await addMissing();
  console.log(`Added ${added}, already there: ${records.length - added}`);
}

async function deleteSeeded() {
  const found: Record<string, unknown>[] = [];
  const pages = paginateScan(
    { client: db },
    {
      TableName,
      FilterExpression: "demo = :true",
      ExpressionAttributeValues: { ":true": true },
      ProjectionExpression: "PK, SK",
      ConsistentRead: true,
    }
  );
  for await (const page of pages) found.push(...(page.Items ?? []));
  await inBatches(found, (Key) => db.send(new DeleteCommand({ TableName, Key })));
  return found.length;
}

async function addMissing() {
  let added = 0;
  await inBatches(records, async (record) => {
    try {
      await db.send(
        new PutCommand({
          TableName,
          Item: toItem(record),
          ConditionExpression: "attribute_not_exists(PK)",
        })
      );
      added++;
    } catch (error) {
      if (!(error instanceof ConditionalCheckFailedException)) throw error;
    }
  });
  return added;
}

async function inBatches<T>(items: T[], run: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += 25) await Promise.all(items.slice(i, i + 25).map(run));
}
