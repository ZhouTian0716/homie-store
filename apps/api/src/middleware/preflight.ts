import type { RequestHandler } from "express";

/**
 * Browsers send an OPTIONS request before most API calls and need a 2xx answer. API Gateway adds
 * the CORS headers, but its catch-all route still sends the request here (and tRPC rejects it).
 */
export const preflight: RequestHandler = (req, res, next) => {
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
};
