import { cartRouter } from "../modules/cart/trpc.js";
import { categoriesAdminRouter, categoriesRouter } from "../modules/categories/trpc.js";
import { demoTrpcRouter } from "../modules/demo/trpc.js";
import { marketsRouter } from "../modules/markets/trpc.js";
import { meRouter } from "../modules/me/trpc.js";
import { policiesAdminRouter, policiesRouter } from "../modules/policies/trpc.js";
import { productsAdminRouter, productsRouter } from "../modules/products/trpc.js";
import { storesRouter } from "../modules/stores/trpc.js";
import { usersAdminRouter } from "../modules/users/trpc.js";
import { router } from "./init.js";

/** All tRPC procedures. Add one line per module. */
export const appRouter = router({
  cart: cartRouter,
  categories: categoriesRouter,
  demo: demoTrpcRouter,
  markets: marketsRouter,
  me: meRouter,
  policies: policiesRouter,
  products: productsRouter,
  stores: storesRouter,
  /** Everything in here must use `adminProcedure`. */
  admin: router({
    categories: categoriesAdminRouter,
    policies: policiesAdminRouter,
    products: productsAdminRouter,
    users: usersAdminRouter,
  }),
});

/** The web app imports only this type, never the server code. */
export type AppRouter = typeof appRouter;
