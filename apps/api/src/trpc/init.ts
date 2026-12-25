import { initTRPC } from "@trpc/server";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { z } from "zod";

/** Available to every procedure as `ctx`. The signed-in user goes here once there is a login. */
export function createContext({ res }: CreateExpressContextOptions) {
  return { requestId: res.locals.requestId as string };
}

const t = initTRPC.context<typeof createContext>().create({
  // Otherwise tRPC adds stack traces to responses unless NODE_ENV is "production".
  isDev: false,
  errorFormatter({ shape, error }) {
    const invalidInput = error.code === "BAD_REQUEST" && error.cause instanceof z.ZodError;
    let message = shape.message;
    if (error.code === "INTERNAL_SERVER_ERROR") message = "Internal server error";
    if (invalidInput) message = "Invalid input";
    return {
      ...shape,
      message,
      data: {
        ...shape.data,
        fieldErrors: invalidInput ? z.flattenError(error.cause as z.ZodError).fieldErrors : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;
