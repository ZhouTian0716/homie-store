import { demoTrpcRouter } from "../modules/demo/trpc.js";
import { meRouter } from "../modules/me/trpc.js";
import { stockItemsAdminRouter } from "../modules/stock-items/trpc.js";
import { usersAdminRouter } from "../modules/users/trpc.js";
import { router } from "./init.js";

/** All tRPC procedures. Add one line per module. */
export const appRouter = router({
  demo: demoTrpcRouter,
  me: meRouter,
  /** Everything in here must use `adminProcedure`. */
  admin: router({
    stockItems: stockItemsAdminRouter,
    users: usersAdminRouter,
  }),
});

/** The web app imports only this type, never the server code. */
export type AppRouter = typeof appRouter;
