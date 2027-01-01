import { mediaFileRules, type Media, type MediaContentType } from "@homie/shared/schemas/product";
import { trpcClient } from "../lib/trpc";
import { checkSize, putFile, shrinkToJpeg } from "./uploadFile";

/** What the file picker offers. Any picture the browser can open is turned into a JPEG. */
export const acceptedMedia = "image/*,video/mp4,video/webm";

/** Uploads a picture or video straight to S3. It joins the product only when the product is saved. */
export async function uploadProductMedia(
  productId: string,
  file: File
): Promise<Pick<Media, "type" | "path">> {
  const { body, contentType } = await prepare(file);
  const { type, maxBytes } = mediaFileRules[contentType];
  checkSize(file, body, maxBytes);
  const { url, path } = await trpcClient.admin.products.createMediaUpload.mutate({
    productId,
    contentType,
    bytes: body.size,
  });
  await putFile(url, body, contentType);
  return { type, path };
}

async function prepare(file: File): Promise<{ body: Blob; contentType: MediaContentType }> {
  if (file.type === "video/mp4" || file.type === "video/webm") {
    return { body: file, contentType: file.type };
  }
  const body = await shrinkToJpeg(file, `${file.name} is not a picture, or an MP4 or WebM video.`);
  return { body, contentType: "image/jpeg" };
}
