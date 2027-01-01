import {
  adminProductDetailSchema,
  adminProductSchema,
  contentImageUploadInputSchema,
  mediaUploadInputSchema,
  mediaUploadSchema,
  productCreateInputSchema,
  productDetailSchema,
  productListInputSchema,
  productListSchema,
  productUpdateInputSchema,
  variantCreateInputSchema,
  variantUpdateInputSchema,
} from "@homie/shared/schemas/product";
import { z } from "zod";
import { router } from "../../trpc/init.js";
import { adminStoreProcedure, storeProcedure } from "../../trpc/store.js";
import {
  createContentImageUpload,
  createMediaUpload,
  createProduct,
  createVariant,
  getAdminProduct,
  listAdminProducts,
  updateProduct,
  updateVariant,
} from "./admin-service.js";
import { getProductBySlug, listProducts } from "./service.js";

export const productsRouter = router({
  list: storeProcedure
    .input(productListInputSchema)
    .output(productListSchema)
    .query(({ ctx, input }) => listProducts(ctx, input)),
  bySlug: storeProcedure
    .input(z.object({ slug: z.string().max(100) }))
    .output(productDetailSchema)
    .query(({ ctx, input }) => getProductBySlug(ctx, input.slug)),
});

export const productsAdminRouter = router({
  list: adminStoreProcedure
    .output(adminProductSchema.array())
    .query(({ ctx }) => listAdminProducts(ctx.store)),
  get: adminStoreProcedure
    .input(z.object({ productId: z.string() }))
    .output(adminProductDetailSchema)
    .query(({ ctx, input }) => getAdminProduct(ctx.store, input.productId)),
  create: adminStoreProcedure
    .input(productCreateInputSchema)
    .output(adminProductSchema)
    .mutation(({ ctx, input }) => createProduct(ctx.store, input)),
  update: adminStoreProcedure
    .input(productUpdateInputSchema)
    .output(adminProductSchema)
    .mutation(({ ctx, input }) => updateProduct(ctx.store, input)),
  createVariant: adminStoreProcedure
    .input(variantCreateInputSchema)
    .output(adminProductSchema)
    .mutation(({ ctx, input }) => createVariant(ctx.store, input)),
  updateVariant: adminStoreProcedure
    .input(variantUpdateInputSchema)
    .output(adminProductSchema)
    .mutation(({ ctx, input }) => updateVariant(ctx.store, input)),
  createMediaUpload: adminStoreProcedure
    .input(mediaUploadInputSchema)
    .output(mediaUploadSchema)
    .mutation(({ ctx, input }) => createMediaUpload(ctx.store, input)),
  createContentImageUpload: adminStoreProcedure
    .input(contentImageUploadInputSchema)
    .output(mediaUploadSchema)
    .mutation(({ ctx, input }) => createContentImageUpload(ctx.store, input)),
});
