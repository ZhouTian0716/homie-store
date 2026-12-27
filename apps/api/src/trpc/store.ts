import { TRPCError } from "@trpc/server";
import { pickLocale } from "../lib/locale.js";
import { listStoreMarkets } from "../modules/markets/service.js";
import { getActiveStore } from "../modules/stores/service.js";
import { adminProcedure, publicProcedure } from "./init.js";

/**
 * Adds `ctx.store`, `ctx.market` and `ctx.locale`, from the X-Store-Id, X-Market and
 * Accept-Language headers. Services use these and never read headers.
 */
export const storeProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const store = await getActiveStore(ctx.storeId);
  const marketId = ctx.marketId ?? store.defaultMarket;
  const market = (await listStoreMarkets(store)).find((item) => item.marketId === marketId);
  if (!market) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown market" });
  return next({
    ctx: { store, market, locale: pickLocale(ctx.acceptLanguage, market.defaultLocale) },
  });
});

/** For admins, who see all markets and languages of a store at once. Adds `ctx.store`. */
export const adminStoreProcedure = adminProcedure.use(async ({ ctx, next }) =>
  next({ ctx: { store: await getActiveStore(ctx.storeId) } })
);
