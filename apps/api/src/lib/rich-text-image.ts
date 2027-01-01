import { mediaCacheControl } from "@homie/shared/schemas/product";
import { richTextImageRules, type RichTextImageUploadInput } from "@homie/shared/schemas/rich-text";
import { randomUUID } from "node:crypto";
import { createUploadUrl } from "./storage.js";

/** A link for the browser to upload one image for formatted text with, into `folder`. */
export async function createRichTextImageUpload(
  folder: string,
  { contentType, bytes }: RichTextImageUploadInput
) {
  const path = `${folder}${randomUUID()}.${richTextImageRules[contentType].extension}`;
  const url = await createUploadUrl({
    bucket: "PRODUCT_MEDIA_BUCKET",
    path,
    contentType,
    cacheControl: mediaCacheControl,
    bytes,
  });
  return { path, url };
}
