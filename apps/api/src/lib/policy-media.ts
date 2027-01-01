/**
 * Images in policies. They share the product media bucket, so everyone can view them through
 * CloudFront (infra/lib/media-stack.ts).
 *
 *   stores/<storeId>/policies/<fileId>.<ext>
 */
export const policyMediaFolder = (storeId: string) => `stores/${storeId}/policies/`;
