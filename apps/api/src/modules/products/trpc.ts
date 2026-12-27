import {
  adminProductSchema,
  productListInputSchema,
  productListSchema,
} from "@homie/shared/schemas/catalogue";
import { router } from "../../trpc/init.js";
import { adminStoreProcedure, storeProcedure } from "../../trpc/store.js";
import { listAdminProducts, listProducts } from "./service.js";

export const productsRouter = router({
  list: storeProcedure
    .input(productListInputSchema)
    .output(productListSchema)
    .query(({ ctx, input }) => listProducts(ctx, input)),
});

export const productsAdminRouter = router({
  list: adminStoreProcedure
    .output(adminProductSchema.array())
    .query(({ ctx }) => listAdminProducts(ctx.store)),
});
