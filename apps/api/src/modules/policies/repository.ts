import type { PolicyId } from "@homie/shared/schemas/policy";
import {
  policyDraftSchema,
  policyVersionSchema,
  type PolicyDraft,
  type PolicyVersion,
} from "../../db/entities.js";
import { keys, toItem } from "../../db/items.js";
import { getItem, putItems, queryFirst } from "../../db/table.js";

export async function getDraft(storeId: string, id: PolicyId): Promise<PolicyDraft | null> {
  const item = await getItem(keys.policyDraft(storeId, id));
  return item ? policyDraftSchema.parse(item) : null;
}

export async function getLatestVersion(
  storeId: string,
  id: PolicyId
): Promise<PolicyVersion | null> {
  const item = await queryFirst({
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: {
      ":pk": keys.storePartition(storeId),
      ":sk": keys.policyVersionPrefix(id),
    },
    ScanIndexForward: false, // newest first
  });
  return item ? policyVersionSchema.parse(item) : null;
}

/**
 * Saves the draft, with a new published version if there is one. False if the draft has changed
 * since `replaces`, its `updatedAt` when it was read (null: there was none).
 */
export function saveDraft(
  draft: PolicyDraft,
  replaces: string | null,
  version?: PolicyVersion
): Promise<boolean> {
  return putItems([
    { item: toItem(draft), replaces: replaces ?? undefined },
    ...(version ? [{ item: toItem(version) }] : []),
  ]);
}
