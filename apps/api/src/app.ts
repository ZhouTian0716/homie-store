import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import { logError } from "./lib/log-error.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { noStore } from "./middleware/no-store.js";
import { preflight } from "./middleware/preflight.js";
import { requestLogger } from "./middleware/request-logger.js";
import { demoRouter } from "./modules/demo/routes.js";
import { healthRouter } from "./modules/health/routes.js";
import { createContext } from "./trpc/init.js";
import { appRouter } from "./trpc/router.js";

/** The API itself. It never listens on a port: see local.ts and lambda.ts. */
export const app = express();

app.disable("x-powered-by");
app.use(requestLogger);
app.use(noStore);
app.use(preflight);
app.use(express.json({ limit: "6mb" }));

const v1 = express.Router();
v1.use("/health", healthRouter);
v1.use("/demo", demoRouter);
v1.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
    onError: ({ error, ctx }) => {
      if (error.code === "INTERNAL_SERVER_ERROR") logError(error.cause ?? error, ctx?.requestId);
    },
  })
);
app.use("/v1", v1);

app.use(notFoundHandler);
app.use(errorHandler);
