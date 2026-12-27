import { db } from "@/db";
import { users } from "@/db/schema";
import { PLAN_LIMITS, type PlanName } from "@/lib/pdf-limits";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";

export const PLANS = PLAN_LIMITS;

export const FREE_PLAN = {
  name: "Free",
  slug: "free" as PlanName,
  price: { monthly: 0, yearly: 0 },
  quota: PLAN_LIMITS.free.pdfs,
  pages: PLAN_LIMITS.free.pagesPerPdf,
  sizeMB: PLAN_LIMITS.free.maxFileSizeMB,
};

export const PRO_PLAN = {
  name: "Pro",
  slug: "pro" as PlanName,
  price: { monthly: 12, yearly: 96 },
  quota: PLAN_LIMITS.pro.pdfs,
  pages: PLAN_LIMITS.pro.pagesPerPdf,
  sizeMB: PLAN_LIMITS.pro.maxFileSizeMB,
};

export type BillingInterval = "monthly" | "yearly";

export function getProPriceId(interval: BillingInterval): string | null {
  const test = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_");
  if (interval === "monthly") {
    return (
      (test
        ? process.env.STRIPE_PRO_MONTHLY_PRICE_ID_TEST
        : undefined) ??
      process.env.STRIPE_PRO_MONTHLY_PRICE_ID ??
      null
    );
  }
  return (
    (test ? process.env.STRIPE_PRO_YEARLY_PRICE_ID_TEST : undefined) ??
    process.env.STRIPE_PRO_YEARLY_PRICE_ID ??
    null
  );
}

export function priceIdToPlan(priceId: string | null | undefined): PlanName {
  if (!priceId) return "free";
  const configured = [
    process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
    process.env.STRIPE_PRO_YEARLY_PRICE_ID,
    process.env.STRIPE_PRO_MONTHLY_PRICE_ID_TEST,
    process.env.STRIPE_PRO_YEARLY_PRICE_ID_TEST,
  ].filter(Boolean);
  return configured.includes(priceId) ? "pro" : "free";
}

export interface SubscriptionPlan {
  plan: PlanName;
  isPro: boolean;
  isSubscribed: boolean;
  isCanceled: boolean;
  currentPeriodEnd: Date | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  stripePriceId: string | null;
}

/** Resolve the caller's plan from the persisted Stripe subscription state. */
export async function getUserSubscriptionPlan(
  userId: string,
): Promise<SubscriptionPlan> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const fallback: SubscriptionPlan = {
    plan: "free",
    isPro: false,
    isSubscribed: false,
    isCanceled: false,
    currentPeriodEnd: null,
    stripeCustomerId: user?.stripeCustomerId ?? null,
    stripeSubscriptionId: null,
    stripePriceId: null,
  };

  if (!user?.stripePriceId || !user.stripeCurrentPeriodEnd) return fallback;

  const periodEnd = new Date(user.stripeCurrentPeriodEnd);
  const isActive = periodEnd.getTime() + 24 * 60 * 60 * 1000 > Date.now();
  if (!isActive) return fallback;

  const plan = priceIdToPlan(user.stripePriceId);
  const isCanceled = Boolean(
    user.stripeSubscriptionId && periodEnd.getTime() < Date.now(),
  );

  return {
    plan,
    isPro: plan === "pro",
    isSubscribed: true,
    isCanceled,
    currentPeriodEnd: periodEnd,
    stripeCustomerId: user.stripeCustomerId,
    stripeSubscriptionId: user.stripeSubscriptionId,
    stripePriceId: user.stripePriceId,
  };
}

/** Stripe "basil" stores the period end on subscription items. */
export function getSubscriptionPeriodEnd(
  subscription: Stripe.Subscription,
): Date | null {
  const legacy = (subscription as unknown as { current_period_end?: number })
    .current_period_end;
  const itemPeriodEnd = subscription.items?.data?.[0]?.current_period_end;
  const seconds = legacy ?? itemPeriodEnd;
  return typeof seconds === "number" ? new Date(seconds * 1000) : null;
}

export function getSubscriptionPriceId(
  subscription: Stripe.Subscription,
): string | null {
  return subscription.items?.data?.[0]?.price?.id ?? null;
}