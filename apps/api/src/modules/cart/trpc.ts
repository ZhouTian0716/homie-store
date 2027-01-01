import { cartPreviewInputSchema, cartPreviewSchema } from "@homie/shared/schemas/cart";
import { router } from "../../trpc/init.js";
import { storeProcedure } from "../../trpc/store.js";
import { previewCart } from "./service.js";

export const cartRouter = router({
  preview: storeProcedure
    .input(cartPreviewInputSchema)
    .output(cartPreviewSchema)
    .query(({ ctx, input }) => previewCart(ctx, input.lines)),
});
