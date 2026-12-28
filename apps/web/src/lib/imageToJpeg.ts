interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Draws part of an image at a new size. Redrawing also drops hidden photo data, such as where it
 * was taken.
 */
export function imageToJpeg(
  image: ImageBitmap,
  from: Area,
  size: { width: number; height: number }
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, size.width, size.height);
  context.drawImage(image, from.x, from.y, from.width, from.height, 0, 0, size.width, size.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not create the picture"))),
      "image/jpeg",
      0.85
    );
  });
}
