import {
  richTextImageRules,
  type RichTextImageType,
  type RichTextImageUploadInput,
} from "@homie/shared/schemas/rich-text";
import { checkSize, putFile, shrinkToJpeg } from "./uploadFile";

/**
 * Uploads an image for formatted text straight to S3 and returns its path. SVGs stay as they are,
 * so they stay sharp. `requestUpload` asks the API for the upload link.
 */
export async function uploadRichTextImage(
  file: File,
  requestUpload: (input: RichTextImageUploadInput) => Promise<{ url: string; path: string }>
): Promise<string> {
  const contentType: RichTextImageType =
    file.type === "image/svg+xml" ? "image/svg+xml" : "image/jpeg";
  const body =
    contentType === "image/svg+xml"
      ? file
      : await shrinkToJpeg(file, `${file.name} is not a picture.`);
  checkSize(file, body, richTextImageRules[contentType].maxBytes);
  const { url, path } = await requestUpload({ contentType, bytes: body.size });
  await putFile(url, body, contentType);
  return path;
}
