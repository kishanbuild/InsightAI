import { db } from "@/db";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { getSessionUser, ensureUser, type SessionUser } from "@/lib/auth";
import type { User } from "@/db/schema";

export interface TRPCContext {
  session: SessionUser | null;
}

export async function createTRPCContext(): Promise<TRPCContext> {
  const session = await getSessionUser();
  return { session };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof Error ? error.cause.message : null,
      },
    };
  },
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;
export const createCallerFactory = t.createCallerFactory;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Sign in to continue",
    });
  }

  const user: User = await ensureUser(ctx.session.id, ctx.session.email);
  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
      user,
    },
  });
});

export { db };