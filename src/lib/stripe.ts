import { PLANS } from "@/config/stripe";
import { db } from "@/db";
import { currentUser } from "@clerk/nextjs/server";
import Stripe from "stripe";

const rawStripeKey = process.env.STRIPE_SECRET_KEY?.trim();
export const isStripeConfigured = Boolean(
  rawStripeKey && !rawStripeKey.includes("your_stripe_secret_key")
);

export const stripe = isStripeConfigured
  ? new Stripe(rawStripeKey!, {
      apiVersion: "2025-08-27.basil",
      typescript: true,
    })
  : null;

export function getStripePriceId(isYearly: boolean): string | null {
  const proPlan = PLANS.find((plan) => plan.slug === "pro");
  if (!proPlan) return null;

  const isProd = process.env.NODE_ENV === "production";
  const candidate = isYearly
    ? isProd
      ? proPlan.price.yearlyPriceIds?.production
      : proPlan.price.yearlyPriceIds?.test
    : isProd
    ? proPlan.price.priceIds.production
    : proPlan.price.priceIds.test;

  if (!candidate || candidate.includes("placeholder") || candidate.includes("your_")) {
    return null;
  }
  return candidate;
}

export async function getUserSubscriptionPlan() {
  let user = null;
  try {
    user = await currentUser();
  } catch {
    user = null;
  }

  if (!user?.id) {
    return {
      ...PLANS[0],
      isSubscribed: false,
      isCanceled: false,
      stripeCurrentPeriodEnd: null,
      stripeSubscriptionId: null,
      stripeCustomerId: null,
    };
  }

  const dbUser = await db.user.findFirst({
    where: { id: user.id },
  });

  if (!dbUser) {
    return {
      ...PLANS[0],
      isSubscribed: false,
      isCanceled: false,
      stripeCurrentPeriodEnd: null,
      stripeSubscriptionId: null,
      stripeCustomerId: null,
    };
  }

  const isSubscribed = Boolean(
    dbUser.stripePriceId &&
      dbUser.stripeCurrentPeriodEnd &&
      dbUser.stripeCurrentPeriodEnd.getTime() + 86_400_000 > Date.now()
  );

  const matchedPlan = isSubscribed
    ? PLANS.find(
        (plan) =>
          plan.price.priceIds.test === dbUser.stripePriceId ||
          plan.price.priceIds.production === dbUser.stripePriceId ||
          plan.price.yearlyPriceIds?.test === dbUser.stripePriceId ||
          plan.price.yearlyPriceIds?.production === dbUser.stripePriceId
      ) || PLANS[1]
    : PLANS[0];

  if (!isSubscribed || matchedPlan.name === "Free") {
    return {
      ...PLANS[0],
      isSubscribed: false,
      isCanceled: false,
      stripeCurrentPeriodEnd: null,
      stripeSubscriptionId: dbUser.stripeSubscriptionId,
      stripeCustomerId: dbUser.stripeCustomerId,
    };
  }

  let isCanceled = false;
  if (dbUser.stripeSubscriptionId && stripe) {
    try {
      const stripePlan = await stripe.subscriptions.retrieve(
        dbUser.stripeSubscriptionId
      );
      isCanceled = Boolean(stripePlan.cancel_at_period_end);
    } catch {
      isCanceled = false;
    }
  }

  return {
    ...matchedPlan,
    stripeSubscriptionId: dbUser.stripeSubscriptionId,
    stripeCurrentPeriodEnd: dbUser.stripeCurrentPeriodEnd,
    stripeCustomerId: dbUser.stripeCustomerId,
    isSubscribed: true,
    isCanceled,
  };
}
