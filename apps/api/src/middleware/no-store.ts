import type { RequestHandler } from "express";

/** API responses are never cached by browsers or proxies. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};
