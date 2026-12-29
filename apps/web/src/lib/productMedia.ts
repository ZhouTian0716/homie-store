import { productMediaUrl } from "../config/api";

/** Public address of a product's picture or video, from the `path` in its `media`. */
export const mediaUrl = (path: string) => {
  // console.log("mediaUrl", productMediaUrl, path);
  return productMediaUrl ? `${productMediaUrl}/${path}` : undefined;
};
