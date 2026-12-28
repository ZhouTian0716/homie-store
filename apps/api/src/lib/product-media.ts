/**
 * One folder per product. Always build paths here. Everything in the bucket is public to view,
 * through CloudFront (infra/lib/media-stack.ts).
 *
 *   stores/<storeId>/products/<productId>/<fileId>.<ext>
 */
export const productMediaFolder = (storeId: string, productId: string) =>
  `stores/${storeId}/products/${productId}/`;
