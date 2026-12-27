import { z } from "zod";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure, db } from "@/server/trpc";
import { users } from "@/db/schema";
import { absoluteUrl } from "@/lib/utils";
import { getProPriceId, getUserSubscriptionPlan } from "@/config/stripe";
import { getOrCreateStripeCustomer, getStripe, hasStripe } from "@/lib/stripe";
import { getUserUsage } from "@/lib/usage";

function requireStripe() {
  if (!hasStripe()) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Stripe billing is not configured in this environment.",
    });
  }
  return getStripe();
}

export const billingRouter = createTRPCRouter({
  info: protectedProcedure.query(async ({ ctx }) => {
    const [usage, subscription] = await Promise.all([
      getUserUsage(ctx.user.id),
      getUserSubscriptionPlan(ctx.user.id),
    ]);
    return {
      usage,
      subscription,
      billingEnabled: hasStripe(),
    };
  }),

  createCheckoutSession: protectedProcedure
    .input(z.object({ interval: z.enum(["monthly", "yearly"]) }))
    .mutation(async ({ ctx, input }) => {
      const stripe = requireStripe();
      const priceId = getProPriceId(input.interval);
      if (!priceId) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "The Pro price ID is not configured.",
        });
      }

      const customerId = await getOrCreateStripeCustomer(
        ctx.user.id,
        ctx.user.email,
      );

      await db
        .update(users)
        .set({ stripeCustomerId: customerId })
        .where(eq(users.id, ctx.user.id));

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: customerId,
        line_items: [{ price: priceId, quantity: 1 }],
        allow_promotion_codes: true,
        success_url: `${absoluteUrl("/dashboard/billing")}?checkout=success`,
        cancel_url: `${absoluteUrl("/pricing")}?checkout=cancelled`,
        metadata: { userId: ctx.user.id },
        subscription_data: { metadata: { userId: ctx.user.id } },
      });

      if (!session.url) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Stripe did not return a checkout URL",
        });
      }
      return { url: session.url };
    }),

  createCustomerPortal: protectedProcedure.mutation(async ({ ctx }) => {
    const stripe = requireStripe();
    let customerId = ctx.user.stripeCustomerId;
    if (!customerId) {
      customerId = await getOrCreateStripeCustomer(ctx.user.id, ctx.user.email);
      await db
        .update(users)
        .set({ stripeCustomerId: customerId })
        .where(eq(users.id, ctx.user.id));
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: absoluteUrl("/dashboard/billing"),
    });
    return { url: session.url };
  }),
});