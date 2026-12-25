import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { createContext, publicProcedure, router } from "../src/trpc/init.js";
import { invoke } from "./invoke.js";

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

function post(path: string, input: unknown) {
  const body = JSON.stringify(input);
  return invoke(app, "POST", path, {
    body,
    headers: { "content-type": "application/json", "content-length": String(body.length) },
  });
}

describe("tRPC", () => {
  it("answers a query, and the REST route returns the same item", async () => {
    const trpc = await invoke(app, "GET", "/v1/trpc/demo.get");
    const rest = await invoke(app, "GET", "/v1/demo/demo-data");
    expect(trpc.statusCode).toBe(200);
    expect(trpc.headers["cache-control"]).toBe("no-store");
    expect(trpc.json).toEqual({ result: { data: rest.json } });
  });

  it("runs a mutation", async () => {
    const res = await post("/v1/trpc/demo.quote", { quantity: 3 });
    expect(res.json).toEqual({ result: { data: { quantity: 3, total: 369 } } });
  });

  it("rejects input that breaks the shared schema", async () => {
    const res = await post("/v1/trpc/demo.quote", { quantity: 0 });
    expect(res.statusCode).toBe(400);
    expect(res.json).toMatchObject({
      error: {
        message: "Invalid input",
        data: { code: "BAD_REQUEST", fieldErrors: { quantity: [expect.any(String)] } },
      },
    });
  });

  it("hides unexpected errors from the caller", async () => {
    const failing = express();
    const failingRouter = router({
      boom: publicProcedure.query(() => {
        throw new Error("db password is hunter2");
      }),
    });
    failing.use(createExpressMiddleware({ router: failingRouter, createContext }));
    const res = await invoke(failing, "GET", "/boom");
    expect(res.statusCode).toBe(500);
    expect(res.body).toContain("Internal server error");
    expect(res.body).not.toMatch(/hunter2|stack/);
  });
});
