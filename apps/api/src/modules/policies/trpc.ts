import {
  adminPolicySchema,
  policyIdSchema,
  policyInputSchema,
  policySaveInputSchema,
  policySchema,
} from "@homie/shared/schemas/policy";
import { mediaUploadSchema } from "@homie/shared/schemas/product";
import { richTextImageUploadInputSchema } from "@homie/shared/schemas/rich-text";
import { router } from "../../trpc/init.js";
import { adminStoreProcedure, storeProcedure } from "../../trpc/store.js";
import { createImageUpload, getAdminPolicy, getPolicy, savePolicy } from "./service.js";

export const policiesRouter = router({
  get: storeProcedure
    .input(policyInputSchema)
    .output(policySchema)
    .query(({ ctx, input }) => getPolicy(ctx, input.type)),
});

export const policiesAdminRouter = router({
  get: adminStoreProcedure
    .input(policyIdSchema)
    .output(adminPolicySchema)
    .query(({ ctx, input }) => getAdminPolicy(ctx.store, input)),
  save: adminStoreProcedure
    .input(policySaveInputSchema)
    .output(adminPolicySchema)
    .mutation(({ ctx, input }) => savePolicy(ctx.store, input)),
  createImageUpload: adminStoreProcedure
    .input(richTextImageUploadInputSchema)
    .output(mediaUploadSchema)
    .mutation(({ ctx, input }) => createImageUpload(ctx.store, input)),
});
