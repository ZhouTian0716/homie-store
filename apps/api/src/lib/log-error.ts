/** Logs an unexpected error. The caller only sees a generic message, so keep the real one here. */
export function logError(err: unknown, requestId: unknown) {
  console.error(
    JSON.stringify({
      level: "error",
      requestId,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    })
  );
}
