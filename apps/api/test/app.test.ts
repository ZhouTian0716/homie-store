import { expect } from "@playwright/test";
import express from "express";
import { app } from "../src/app.js";
import { handler } from "../src/lambda.js";
import { AppError } from "../src/lib/app-error.js";
import { errorHandler } from "../src/middleware/errors.js";
import { test } from "./console.js";
import { invoke } from "./invoke.js";

test.describe("API", () => {
  test("exports a Lambda handler", () => {
    expect(typeof handler).toBe("function");
  });

  test("answers the health check and is never cached", async () => {
    const res = await invoke(app, "GET", "/v1/health");
    expect(res.statusCode).toBe(200);
    expect(res.json).toEqual({ status: "ok" });
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers).not.toHaveProperty("x-powered-by");
  });

  test("returns the standard error shape for unknown routes", async () => {
    const res = await invoke(app, "GET", "/nope");
    expect(res.statusCode).toBe(404);
    expect(res.json).toEqual({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });

  test("accepts the browser's CORS preflight for tRPC calls", async () => {
    const res = await invoke(app, "OPTIONS", "/v1/trpc/demo.quote");
    expect(res.statusCode).toBe(204);
  });

  test("rejects malformed JSON with a 400", async () => {
    const res = await invoke(app, "POST", "/v1/health", {
      body: "{oops",
      headers: { "content-type": "application/json", "content-length": "5" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json).toMatchObject({ error: { code: "BAD_REQUEST" } });
  });

  test("logs the request without tokens or query strings", async ({ logged }) => {
    await invoke(app, "GET", "/v1/health", {
      headers: { authorization: "Bearer secret-token" },
      query: "email=someone@example.com",
    });
    await expect.poll(() => logged.log.length).toBe(1);
    const line = logged.log[0] ?? "";
    expect(JSON.parse(line)).toMatchObject({
      requestId: "request-1",
      method: "GET",
      path: "/v1/health",
      status: 200,
    });
    expect(line).not.toMatch(/secret-token|someone/);
  });
});

test.describe("errorHandler", () => {
  const failing = express();
  failing.get("/unexpected", () => {
    throw new Error("db password is hunter2");
  });
  failing.get("/expected", () => {
    throw new AppError(409, "OUT_OF_STOCK", "Not enough stock", { available: 2 });
  });
  failing.use(errorHandler);

  test("hides unexpected errors from the caller but logs them", async ({ logged }) => {
    const res = await invoke(failing, "GET", "/unexpected");
    expect(res.statusCode).toBe(500);
    expect(res.json).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
    expect(logged.error[0]).toContain("hunter2");
  });

  test("returns AppError details", async () => {
    const res = await invoke(failing, "GET", "/expected");
    expect(res.statusCode).toBe(409);
    expect(res.json).toEqual({
      error: { code: "OUT_OF_STOCK", message: "Not enough stock", details: { available: 2 } },
    });
  });
});
