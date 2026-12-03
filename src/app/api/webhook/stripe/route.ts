import { db } from "@/db";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";
import type Stripe from "stripe";

function extractPeriodEndDate(subscription: Stripe.Subscription): Date {
  const itemPeriodEnd = subscription.items.data[0]?.current_period_end;
  const legacyPeriodEnd = (subscription as unknown as { current_period_end?: number })
    .current_period_end;
  const epochSeconds = itemPeriodEnd ?? legacyPeriodEnd;

  if (typeof epochSeconds === "number" && Number.isFinite(epochSeconds)) {
    return new Date(epochSeconds * 1000);
  }
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !webhookSecret || webhookSecret.includes("your_webhook_secret")) {
    return new Response("Stripe webhooks are not configured", { status: 503 });
  }

  const body = await request.text();
  const headerList = await headers();
  const signature = headerList.get("stripe-signature") || "";

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    return new Response(
      `Webhook Error: ${err instanceof Error ? err.message : "Invalid signature"}`,
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;

      if (!userId || !subscriptionId) {
        return new Response(null, { status: 200 });
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const periodEnd = extractPeriodEndDate(subscription);
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;
      const priceId = subscription.items.data[0]?.price.id ?? null;

      await db.user.updateMany({
        where: { id: userId },
        data: {
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: customerId,
          stripePriceId: priceId,
          stripeCurrentPeriodEnd: periodEnd,
        },
      });
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const subRef =
        invoice.parent?.subscription_details?.subscription ??
        (invoice as unknown as { subscription?: string }).subscription;
      const subscriptionId = typeof subRef === "string" ? subRef : subRef?.id;

      if (!subscriptionId) {
        return new Response(null, { status: 200 });
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const periodEnd = extractPeriodEndDate(subscription);
      const priceId = subscription.items.data[0]?.price.id ?? null;

      await db.user.updateMany({
        where: { stripeSubscriptionId: subscription.id },
        data: {
          stripePriceId: priceId,
          stripeCurrentPeriodEnd: periodEnd,
        },
      });
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await db.user.updateMany({
        where: { stripeSubscriptionId: subscription.id },
        data: {
          stripeSubscriptionId: null,
          stripePriceId: null,
          stripeCurrentPeriodEnd: null,
        },
      });
      break;
    }

    default:
      break;
  }

  return new Response(null, { status: 200 });
}
