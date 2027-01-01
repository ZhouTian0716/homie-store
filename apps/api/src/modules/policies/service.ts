import type { Locale } from "@homie/shared";
import {
  type AdminPolicy,
  type Policy,
  type PolicyId,
  type PolicySaveInput,
  type PolicyType,
} from "@homie/shared/schemas/policy";
import {
  emptyRichText,
  type RichText,
  type RichTextImageUploadInput,
} from "@homie/shared/schemas/rich-text";
import { TRPCError } from "@trpc/server";
import type { PolicyDraft, Store } from "../../db/entities.js";
import { policyMediaFolder } from "../../lib/policy-media.js";
import { createRichTextImageUpload } from "../../lib/rich-text-image.js";
import { getDraft, getLatestVersion, saveDraft } from "./repository.js";

/** What shoppers read. */
export async function getPolicy(
  { store, locale }: { store: Store; locale: Locale },
  type: PolicyType
): Promise<Policy> {
  const version = await getLatestVersion(store.storeId, { type, locale });
  if (!version) return null;
  const { title, content, publishedAt } = version;
  return { title, content: parseContent(content), publishedAt };
}

/** The draft, or an empty one if nobody has saved it yet. */
export async function getAdminPolicy({ storeId }: Store, id: PolicyId): Promise<AdminPolicy> {
  const draft = await getDraft(storeId, id);
  return draft
    ? toAdminPolicy(draft)
    : { title: "", content: emptyRichText, updatedAt: null, publishedAt: null };
}

/** Saves the draft, and with `publish` also shows it to shoppers. Older versions are kept. */
export async function savePolicy(
  { storeId }: Store,
  { type, locale, title, content, updatedAt, publish }: PolicySaveInput
): Promise<AdminPolicy> {
  const current = await getDraft(storeId, { type, locale });
  const now = new Date().toISOString();
  const fields = { storeId, type, locale, title, content: JSON.stringify(content) };
  const draft: PolicyDraft = {
    createdAt: now,
    publishedAt: null,
    ...current,
    ...fields,
    entityType: "PolicyDraft",
    updatedAt: now,
    ...(publish && { publishedAt: now }),
  };
  const saved = await saveDraft(
    draft,
    updatedAt,
    publish
      ? { entityType: "PolicyVersion", ...fields, publishedAt: now, createdAt: now, updatedAt: now }
      : undefined
  );
  if (!saved) {
    throw new TRPCError({
      code: "CONFLICT",
      message:
        "Someone else changed this policy after you opened it. Copy your changes, then reload the page.",
    });
  }
  return toAdminPolicy(draft);
}

export const createImageUpload = ({ storeId }: Store, input: RichTextImageUploadInput) =>
  createRichTextImageUpload(policyMediaFolder(storeId), input);

// The procedures' output schemas check what this returns.
const parseContent = (content: string) => JSON.parse(content) as RichText;

const toAdminPolicy = ({ title, content, updatedAt, publishedAt }: PolicyDraft): AdminPolicy => ({
  title,
  content: parseContent(content),
  updatedAt,
  publishedAt,
});
