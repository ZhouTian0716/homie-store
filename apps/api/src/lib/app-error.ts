/** An error whose message is safe to show to the caller. Anything else becomes a generic 500. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    /** Stable code the web app can translate, e.g. `PRODUCT_NOT_FOUND`. */
    readonly code: string,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}
