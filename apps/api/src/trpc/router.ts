import { demoTrpcRouter } from "../modules/demo/trpc.js";
import { router } from "./init.js";

/** All tRPC procedures. Add one line per module. */
export const appRouter = router({
  demo: demoTrpcRouter,
});

/** The web app imports only this type, never the server code. */
export type AppRouter = typeof appRouter;
