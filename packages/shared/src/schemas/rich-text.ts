import { z } from "zod";

// Formatted text, as the JSON of the Tiptap editor. This lists everything a document may contain, so
// a new editor extension (apps/web/src/rich-text/extensions.ts) also needs its names added here.

// Plain CSS names, so what is pasted or saved can be compared with these lists as it is. The colours
// are readable on both the light and the dark page.
export const richTextFonts = ["serif", "monospace"] as const;
export const richTextSizes = ["14px", "18px", "22px"] as const;
export const richTextColors = [
  "gray",
  "crimson",
  "darkgoldenrod",
  "seagreen",
  "royalblue",
] as const;

/** Web, email and phone links, and pages of this site. Never `javascript:`. */
export const linkHrefSchema = z
  .string()
  .max(2000)
  .regex(/^(https?:\/\/|mailto:|tel:|\/)/i);

/** The settings of any node or mark. Others are dropped. */
const attrsSchema = z.object({
  textAlign: z.enum(["left", "center", "right", "justify"]).nullish(),
  /** Headings. Level 1 is the title, which is not part of the text. */
  level: z.int().min(2).max(4).optional(),
  /** Numbered lists: the first number. */
  start: z.int().optional(),
  /** Links. */
  href: linkHrefSchema.optional(),
  /** Images: path in the product media bucket, not a full address, because the domain can change. */
  path: z
    .string()
    .regex(/^stores\/[a-z0-9-]+\/(policies|products\/[A-Z0-9]+)\/[a-z0-9-]+\.(jpg|svg)$/)
    .optional(),
  alt: z.string().max(300).nullish(),
  width: z.number().positive().nullish(),
  height: z.number().positive().nullish(),
  /** Table cells. */
  colspan: z.int().min(1).max(100).optional(),
  rowspan: z.int().min(1).max(1000).optional(),
  colwidth: z.number().array().nullish(),
  /** Text style. The editor can leave these empty after pasting, which means none. */
  fontFamily: z.enum([...richTextFonts, ""]).nullish(),
  fontSize: z.enum([...richTextSizes, ""]).nullish(),
  color: z.enum([...richTextColors, ""]).nullish(),
});

const markSchema = z.object({
  type: z.enum(["bold", "italic", "underline", "strike", "link", "textStyle"]),
  attrs: attrsSchema.optional(),
});

const nodeSchema = z.object({
  type: z.enum([
    "paragraph",
    "heading",
    "text",
    "hardBreak",
    "horizontalRule",
    "blockquote",
    "bulletList",
    "orderedList",
    "listItem",
    "image",
    "table",
    "tableRow",
    "tableHeader",
    "tableCell",
  ]),
  attrs: attrsSchema.optional(),
  text: z.string().optional(),
  marks: markSchema.array().optional(),
  get content() {
    return nodeSchema.array().optional();
  },
});
export type RichTextNode = z.infer<typeof nodeSchema>;

/**
 * In characters of JSON. A character takes up to 3 bytes, so this always fits in a DynamoDB item,
 * which can hold 400 KB.
 */
const maxLength = 130_000;

export const richTextSchema = z
  .object({ type: z.literal("doc"), content: nodeSchema.array().min(1) })
  .refine((content) => JSON.stringify(content).length <= maxLength, {
    message: "The text is too long",
  });
export type RichText = z.infer<typeof richTextSchema>;

export const emptyRichText: RichText = { type: "doc", content: [{ type: "paragraph" }] };

// ---- Uploading images for formatted text

const richTextImageTypeSchema = z.enum(["image/jpeg", "image/svg+xml"]);
export type RichTextImageType = z.infer<typeof richTextImageTypeSchema>;

/** SVGs are uploaded as they are. The website turns every other picture into a JPEG. */
export const richTextImageRules: Record<
  RichTextImageType,
  { extension: string; maxBytes: number }
> = {
  "image/jpeg": { extension: "jpg", maxBytes: 5_000_000 },
  "image/svg+xml": { extension: "svg", maxBytes: 500_000 },
};

export const richTextImageUploadInputSchema = z
  .object({
    contentType: richTextImageTypeSchema,
    /** Exact size of the file. S3 refuses an upload of any other size. */
    bytes: z.number().int().min(1),
  })
  .refine(({ contentType, bytes }) => bytes <= richTextImageRules[contentType].maxBytes, {
    path: ["bytes"],
    message: "The file is too big",
  });
export type RichTextImageUploadInput = z.infer<typeof richTextImageUploadInputSchema>;
