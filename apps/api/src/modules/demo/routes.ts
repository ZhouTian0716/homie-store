import { Router } from "express";
import { getDemoItem } from "./service.js";

/** Plain REST version, for callers that don't use tRPC. */
export const demoRouter = Router();

demoRouter.get("/demo-data", (_req, res) => {
  res.json(getDemoItem());
});
