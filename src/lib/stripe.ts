import { PLANS } from '@/config/stripe';
import { db } from '@/db';
import { currentUser } from '@clerk/nextjs/server';
import Stripe from 'stripe';
import { Agent } from 'https';

const agent = new Agent({ keepAlive: true, maxSockets: 20 });

// Disable Stripe for development
const STRIPE_DISABLED = !process.env.STRIPE_SECRET_KEY || process.env.NODE_ENV === 'development';

export const stripe = STRIPE_DISABLED 
  ? null 
  : new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
      apiVersion: "2025-06-30.basil",
      typescript: true,
      httpAgent: agent,
    });


export async function getUserSubscriptionPlan() {
  const user = await currentUser();

  if (!user || !user.id) {
    return {
      ...PLANS[0],
      isSubscribed: false,
      isCanceled: false,
      stripeCurrentPeriodEnd: null,
    };
  }

  // If Stripe is disabled, always return the Pro plan for development
  if (STRIPE_DISABLED) {
    return {
      ...PLANS[1], // Pro plan
      isSubscribed: true,
      isCanceled: false,
      stripeCurrentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      stripeSubscriptionId: 'dev-subscription',
      stripeCustomerId: 'dev-customer',
    };
  }

  const dbUser = await db.user.findFirst({
    where: {
      id: user.id,
    },
  });

  if (!dbUser) {
    return {
      ...PLANS[0],
      isSubscribed: false,
      isCanceled: false,
      stripeCurrentPeriodEnd: null,
    };
  }

  const isSubscribed = Boolean(
    dbUser.stripePriceId &&
      dbUser.stripeCurrentPeriodEnd &&
      dbUser.stripeCurrentPeriodEnd.getTime() + 86_400_000 > Date.now()
  );

  const plan = isSubscribed
    ? PLANS.find((plan) => 
        plan.price.priceIds.test === dbUser.stripePriceId || 
        plan.price.priceIds.production === dbUser.stripePriceId ||
        plan.price.yearlyPriceIds?.test === dbUser.stripePriceId ||
        plan.price.yearlyPriceIds?.production === dbUser.stripePriceId
      )
    : null;

  // If not subscribed or plan is Free, skip Stripe logic
  if (!isSubscribed || (plan && plan.name === 'Free')) {
    return {
      ...(plan || PLANS[0]),
      isSubscribed: false,
      isCanceled: false,
      stripeCurrentPeriodEnd: null,
      stripeSubscriptionId: dbUser.stripeSubscriptionId,
      stripeCustomerId: dbUser.stripeCustomerId,
    };
  }

  let isCanceled = false;
  if (isSubscribed && dbUser.stripeSubscriptionId && stripe) {
    const stripePlan = await stripe.subscriptions.retrieve(
      dbUser.stripeSubscriptionId
    );
    isCanceled = stripePlan.cancel_at_period_end;
  }

  return {
    ...(plan || PLANS[0]), // If no plan found, default to Free plan
    stripeSubscriptionId: dbUser.stripeSubscriptionId,
    stripeCurrentPeriodEnd: dbUser.stripeCurrentPeriodEnd,
    stripeCustomerId: dbUser.stripeCustomerId,
    isSubscribed,
    isCanceled,
  };
}