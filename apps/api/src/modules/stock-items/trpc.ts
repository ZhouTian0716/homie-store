import { stockItemSchema } from "@homie/shared/schemas/stock-item";
import { adminProcedure, router } from "../../trpc/init.js";
import { listStockItems } from "./service.js";

export const stockItemsAdminRouter = router({
  list: adminProcedure.output(stockItemSchema.array()).query(() => listStockItems()),
});
