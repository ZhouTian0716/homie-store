import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { noStore } from "./middleware/no-store.js";
import { requestLogger } from "./middleware/request-logger.js";
import { healthRouter } from "./modules/health/routes.js";

/** The API itself. It never listens on a port: see local.ts and lambda.ts. */
export const app = express();

app.disable("x-powered-by");
app.use(requestLogger);
app.use(noStore);
app.use(express.json({ limit: "6mb" }));

const v1 = express.Router();
v1.use("/health", healthRouter);
app.use("/v1", v1);

app.use(notFoundHandler);
app.use(errorHandler);
