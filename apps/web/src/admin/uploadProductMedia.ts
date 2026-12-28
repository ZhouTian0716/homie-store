import {
  mediaCacheControl,
  mediaFileRules,
  type Media,
  type MediaContentType,
} from "@homie/shared/schemas/product";
import axios from "axios";
import { imageToJpeg } from "../lib/imageToJpeg";
import { trpcClient } from "../lib/trpc";

const maxSide = 2000;

/** What the file picker offers. Any picture the browser can open is turned into a JPEG. */
export const acceptedMedia = "image/*,video/mp4,video/webm";

/** Uploads a picture or video straight to S3. It joins the product only when the product is saved. */
export async function uploadProductMedia(
  productId: string,
  file: File
): Promise<Pick<Media, "type" | "path">> {
  const { body, contentType } = await prepare(file);
  const { type, maxBytes } = mediaFileRules[contentType];
  if (body.size > maxBytes) {
    throw new UploadError(`${file.name} is too big. The limit is ${maxBytes / 1_000_000} MB.`);
  }
  const { url, path } = await trpcClient.admin.products.createMediaUpload.mutate({
    productId,
    contentType,
    bytes: body.size,
  });
  await axios.put(url, body, {
    headers: { "Content-Type": contentType, "Cache-Control": mediaCacheControl },
  });
  return { type, path };
}

/** An error whose message can be shown as it is. */
export class UploadError extends Error {}

async function prepare(file: File): Promise<{ body: Blob; contentType: MediaContentType }> {
  if (file.type === "video/mp4" || file.type === "video/webm") {
    return { body: file, contentType: file.type };
  }
  const image = await createImageBitmap(file).catch(() => {
    throw new UploadError(`${file.name} is not a picture, or an MP4 or WebM video.`);
  });
  const { width, height } = image;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const size = {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
  const body = await imageToJpeg(image, { x: 0, y: 0, width, height }, size);
  image.close();
  return { body, contentType: "image/jpeg" };
}
