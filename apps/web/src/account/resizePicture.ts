import { pictureType } from "@homie/shared/schemas/picture";

const size = 512;

/**
 * Crops to a centred square and shrinks it. Redrawing also drops hidden photo data, such as where
 * it was taken. Fails if the browser can't open the file as an image.
 */
export async function resizePicture(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, size, size);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size
  );
  image.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not create the picture"))),
      pictureType,
      0.85
    );
  });
}
