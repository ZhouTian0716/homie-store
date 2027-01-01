import { mediaCacheControl } from "@homie/shared/schemas/product";
import axios from "axios";
import { imageToJpeg } from "../lib/imageToJpeg";

const maxSide = 2000;

/** An error whose message can be shown as it is. */
export class UploadError extends Error {}

/** Sends a file straight to S3, with a link signed by the API. */
export const putFile = (url: string, body: Blob, contentType: string) =>
  axios.put(url, body, {
    headers: { "Content-Type": contentType, "Cache-Control": mediaCacheControl },
  });

export function checkSize({ name }: File, { size }: Blob, maxBytes: number) {
  if (size > maxBytes) {
    throw new UploadError(`${name} is too big. The limit is ${maxBytes / 1_000_000} MB.`);
  }
}

/** Turns any picture the browser can open into a JPEG, made smaller if it is very large. */
export async function shrinkToJpeg(file: File, notAPicture: string): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new UploadError(notAPicture);
  });
  const { width, height } = image;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const size = {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
  const body = await imageToJpeg(image, { x: 0, y: 0, width, height }, size);
  image.close();
  return body;
}
