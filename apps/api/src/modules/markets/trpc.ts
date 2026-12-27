import { marketInfoSchema } from "@homie/shared/schemas/catalogue";
import { localise } from "../../lib/locale.js";
import { router } from "../../trpc/init.js";
import { storeProcedure } from "../../trpc/store.js";
import { listStoreMarkets } from "./service.js";

export const marketsRouter = router({
  list: storeProcedure.output(marketInfoSchema.array()).query(async ({ ctx: { store, locale } }) =>
    (await listStoreMarkets(store)).map((market) => ({
      ...market,
      name: localise(market.name, locale),
    }))
  ),
});
