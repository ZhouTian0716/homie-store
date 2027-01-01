import { z } from "zod";
import { isEnabledLocale, type Locale } from "../locales.js";
import { richTextSchema } from "./rich-text.js";

/** The store's legal texts. A new one also needs a label in the admin portal and the footer. */
export const policyTypeSchema = z.enum(["privacy", "terms"]);
export type PolicyType = z.infer<typeof policyTypeSchema>;

/** Each language has its own text, because each belongs to a market with its own laws. */
const policyIdFields = {
  type: policyTypeSchema,
  locale: z.custom<Locale>(isEnabledLocale),
};
export const policyIdSchema = z.object(policyIdFields);
export type PolicyId = z.infer<typeof policyIdSchema>;

// ---- policies.get

export const policyInputSchema = z.object({ type: policyTypeSchema });

/** What shoppers read: the latest published version. Null if there is none yet. */
export const policySchema = z
  .object({
    title: z.string(),
    content: richTextSchema,
    publishedAt: z.iso.datetime(),
  })
  .nullable();
export type Policy = z.infer<typeof policySchema>;

// ---- admin.policies.get, save

/** The draft. It has unpublished changes if it was saved after it was published. */
export const adminPolicySchema = z.object({
  title: z.string(),
  content: richTextSchema,
  /** Null until it is first saved. */
  updatedAt: z.iso.datetime().nullable(),
  /** Null until it is first published. */
  publishedAt: z.iso.datetime().nullable(),
});
export type AdminPolicy = z.infer<typeof adminPolicySchema>;

/** What an admin fills in. */
export const policyFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: richTextSchema,
});

export const policySaveInputSchema = policyFieldsSchema.extend({
  ...policyIdFields,
  /** As it was when the page opened. The API refuses to save over a newer version. */
  updatedAt: adminPolicySchema.shape.updatedAt,
  /** False saves only the draft, which shoppers don't see. */
  publish: z.boolean(),
});
export type PolicySaveInput = z.infer<typeof policySaveInputSchema>;

// ---- admin.policies.createImageUpload

const policyImageTypeSchema = z.enum(["image/jpeg", "image/svg+xml"]);
export type PolicyImageType = z.infer<typeof policyImageTypeSchema>;

/** SVGs are uploaded as they are. The website turns every other picture into a JPEG. */
export const policyImageRules: Record<PolicyImageType, { extension: string; maxBytes: number }> = {
  "image/jpeg": { extension: "jpg", maxBytes: 5_000_000 },
  "image/svg+xml": { extension: "svg", maxBytes: 500_000 },
};

export const policyImageUploadInputSchema = z
  .object({
    contentType: policyImageTypeSchema,
    /** Exact size of the file. S3 refuses an upload of any other size. */
    bytes: z.number().int().min(1),
  })
  .refine(({ contentType, bytes }) => bytes <= policyImageRules[contentType].maxBytes, {
    path: ["bytes"],
    message: "The file is too big",
  });
export type PolicyImageUploadInput = z.infer<typeof policyImageUploadInputSchema>;
