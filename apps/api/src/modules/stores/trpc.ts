import { storeInfoSchema } from "@homie/shared/schemas/catalogue";
import { localise } from "../../lib/locale.js";
import { router } from "../../trpc/init.js";
import { storeProcedure } from "../../trpc/store.js";

const allOff = { cart: false, quote: false, customDesign: false };

export const storesRouter = router({
  get: storeProcedure.output(storeInfoSchema).query(({ ctx: { store, market, locale } }) => ({
    storeId: store.storeId,
    name: localise(store.name, locale),
    wordmark: store.branding.wordmark,
    markets: store.markets,
    defaultMarket: store.defaultMarket,
    buyingOptions: store.buyingOptions[market.marketId] ?? allOff,
    business: store.business,
    demoMode: store.demoMode,
  })),
});
