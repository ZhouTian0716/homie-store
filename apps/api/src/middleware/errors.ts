import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../lib/app-error.js";

export const notFoundHandler: RequestHandler = () => {
  throw new AppError(404, "NOT_FOUND", "Route not found");
};

/** Every error leaves the API as `{ error: { code, message, details? } }`. */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const error = toAppError(err);
  if (error.status >= 500) {
    // The caller only sees a generic message, so keep the real one in the logs.
    console.error(
      JSON.stringify({
        level: "error",
        requestId: res.locals.requestId,
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      })
    );
  }

  const { code, message, details } = error;
  res.status(error.status).json({ error: { code, message, details } });
};

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  // Errors from express.json(): malformed or oversized bodies.
  const status = err instanceof Error && "status" in err ? err.status : undefined;
  if (status === 413) return new AppError(413, "PAYLOAD_TOO_LARGE", "Request body is too large");
  if (typeof status === "number" && status >= 400 && status < 500) {
    return new AppError(status, "BAD_REQUEST", "The request could not be read");
  }

  return new AppError(500, "INTERNAL_ERROR", "Internal server error");
}
