import { imageToJpeg } from "../lib/imageToJpeg";

const size = 512;

/** Crops to a centred square and shrinks it. Fails if the browser can't open the file as an image. */
export async function resizePicture(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const x = (image.width - side) / 2;
  const y = (image.height - side) / 2;
  const picture = await imageToJpeg(
    image,
    { x, y, width: side, height: side },
    { width: size, height: size }
  );
  image.close();
  return picture;
}
