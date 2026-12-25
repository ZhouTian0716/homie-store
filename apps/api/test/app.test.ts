import express from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { handler } from "../src/lambda.js";
import { AppError } from "../src/lib/app-error.js";
import { errorHandler } from "../src/middleware/errors.js";
import { invoke } from "./invoke.js";

const log = vi.spyOn(console, "log");
const logError = vi.spyOn(console, "error");

beforeEach(() => {
  log.mockImplementation(() => {});
  logError.mockImplementation(() => {});
});
afterEach(() => vi.clearAllMocks());

describe("API", () => {
  it("exports a Lambda handler", () => {
    expect(handler).toBeTypeOf("function");
  });

  it("answers the health check and is never cached", async () => {
    const res = await invoke(app, "GET", "/v1/health");
    expect(res.statusCode).toBe(200);
    expect(res.json).toEqual({ status: "ok" });
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers).not.toHaveProperty("x-powered-by");
  });

  it("returns the standard error shape for unknown routes", async () => {
    const res = await invoke(app, "GET", "/nope");
    expect(res.statusCode).toBe(404);
    expect(res.json).toEqual({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });

  it("rejects malformed JSON with a 400", async () => {
    const res = await invoke(app, "POST", "/v1/health", {
      body: "{oops",
      headers: { "content-type": "application/json", "content-length": "5" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json).toMatchObject({ error: { code: "BAD_REQUEST" } });
  });

  it("logs the request without tokens or query strings", async () => {
    await invoke(app, "GET", "/v1/health", {
      headers: { authorization: "Bearer secret-token" },
      query: "email=someone@example.com",
    });
    await vi.waitFor(() => expect(log).toHaveBeenCalledOnce());
    const line = String(log.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toMatchObject({
      requestId: "request-1",
      method: "GET",
      path: "/v1/health",
      status: 200,
    });
    expect(line).not.toMatch(/secret-token|someone/);
  });
});

describe("errorHandler", () => {
  const failing = express();
  failing.get("/unexpected", () => {
    throw new Error("db password is hunter2");
  });
  failing.get("/expected", () => {
    throw new AppError(409, "OUT_OF_STOCK", "Not enough stock", { available: 2 });
  });
  failing.use(errorHandler);

  it("hides unexpected errors from the caller but logs them", async () => {
    const res = await invoke(failing, "GET", "/unexpected");
    expect(res.statusCode).toBe(500);
    expect(res.json).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
    expect(String(logError.mock.calls[0]?.[0])).toContain("hunter2");
  });

  it("returns AppError details", async () => {
    const res = await invoke(failing, "GET", "/expected");
    expect(res.statusCode).toBe(409);
    expect(res.json).toEqual({
      error: { code: "OUT_OF_STOCK", message: "Not enough stock", details: { available: 2 } },
    });
  });
});
