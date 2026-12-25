import { getCurrentInvoke } from "@codegenie/serverless-express";
import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";

/**
 * One JSON log line per request. Never log headers, query strings or bodies: they can hold login
 * tokens and customer details.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = Date.now();
  const { method, path } = req;
  const requestId: string = getCurrentInvoke().event?.requestContext?.requestId ?? randomUUID();
  res.locals.requestId = requestId;

  res.on("finish", () => {
    console.log(
      JSON.stringify({
        level: "info",
        requestId,
        method,
        path,
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
      })
    );
  });
  next();
};
