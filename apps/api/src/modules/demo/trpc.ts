import { demoItemSchema, demoQuoteInputSchema, demoQuoteSchema } from "@homie/shared/schemas/demo";
import { publicProcedure, router } from "../../trpc/init.js";
import { getDemoItem, quoteDemoItem } from "./service.js";

export const demoTrpcRouter = router({
  // query = reads data (GET)
  get: publicProcedure.output(demoItemSchema).query(() => getDemoItem()),
  // mutation = does something (POST). Invalid input is rejected before this code runs.
  quote: publicProcedure
    .input(demoQuoteInputSchema)
    .output(demoQuoteSchema)
    .mutation(({ input }) => quoteDemoItem(input)),
});
