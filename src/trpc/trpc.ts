import { TRPCError, initTRPC } from '@trpc/server';
import { auth, currentUser } from '@clerk/nextjs/server';

const t = initTRPC.create({
  isServer: true,
  allowOutsideOfServer: false,
});
const middleware = t.middleware;

const isAuth = middleware(async (opts) => {
  const { userId } = await auth();

  if (!userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }

  // Optionally: load full user object
  const user = await currentUser();

  return opts.next({
    ctx: {
      userId,
      user,
    },
  });
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const privateProcedure = t.procedure.use(isAuth);