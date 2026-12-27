import { initTRPC, TRPCError } from "@trpc/server";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { z } from "zod";
import { getUser, isStillSignedIn } from "../lib/auth.js";

/** Available to every procedure as `ctx`. */
export function createContext({ req, res }: CreateExpressContextOptions) {
  const [scheme, token] = req.get("Authorization")?.split(" ") ?? [];
  return {
    requestId: res.locals.requestId as string,
    /** Not checked yet: only `customerProcedure` and `adminProcedure` do that. */
    accessToken: scheme === "Bearer" ? token : undefined,
    // As sent, not checked yet: `storeProcedure` does that.
    storeId: req.get("X-Store-Id"),
    marketId: req.get("X-Market"),
    acceptLanguage: req.get("Accept-Language"),
  };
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

/** Anyone, signed in or not. */
export const publicProcedure = t.procedure;

/** Any signed-in user. Adds `ctx.user`. */
export const customerProcedure = t.procedure.use(async ({ ctx, next }) => {
  const { accessToken } = ctx;
  const user = accessToken ? await getUser(accessToken) : null;
  if (!accessToken || !user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in first" });
  }
  return next({ ctx: { user, accessToken } });
});

/** Members of the Cognito `admin` group. */
export const adminProcedure = customerProcedure.use(async ({ ctx, next }) => {
  if (!ctx.user.isAdmin) throw new TRPCError({ code: "FORBIDDEN", message: "Admins only" });
  if (!(await isStillSignedIn(ctx.accessToken))) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in again" });
  }
  return next();
});
