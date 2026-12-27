import { db } from "@/db";
import { users } from "@/db/schema";
import {
  getSubscriptionPeriodEnd,
  getSubscriptionPriceId,
} from "@/config/stripe";
import { getStripe, hasStripe } from "@/lib/stripe";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";

export const dynamic = "force-dynamic";

async function syncSubscription(
  subscription: Stripe.Subscription,
  userId?: string | null,
) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer?.id;
  const priceId = getSubscriptionPriceId(subscription);
  const periodEnd = getSubscriptionPeriodEnd(subscription);
  const active =
    subscription.status === "active" ||
    subscription.status === "trialing" ||
    subscription.status === "past_due";

  const values = {
    stripeSubscriptionId: active ? subscription.id : null,
    stripePriceId: active ? priceId : null,
    stripeCurrentPeriodEnd: active ? periodEnd : null,
    stripeCustomerId: customerId ?? undefined,
  };

  if (userId) {
    await db.update(users).set(values).where(eq(users.id, userId));
    return;
  }
  if (customerId) {
    await db
      .update(users)
      .set(values)
      .where(eq(users.stripeCustomerId, customerId));
  }
}

async function findUserIdForCheckout(session: Stripe.Checkout.Session) {
  if (session.metadata?.userId) return session.metadata.userId;
  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;
  if (!customerId) return null;
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.stripeCustomerId, customerId))
    .limit(1);
  return user?.id ?? null;
}

export async function POST(request: Request) {
  if (!hasStripe() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return Response.json(
      { error: "Stripe webhook is not configured" },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Missing Stripe signature" }, { status: 400 });
  }

  const stripe = getStripe();
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error("[stripe] signature verification failed", error);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (!session.subscription) break;
        const subscription = await stripe.subscriptions.retrieve(
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id,
        );
        const userId = await findUserIdForCheckout(session);
        await syncSubscription(subscription, userId);
        break;
      }
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const parentSubscription =
          invoice.parent?.subscription_details?.subscription;
        const legacySubscription = (
          invoice as unknown as { subscription?: string | Stripe.Subscription }
        ).subscription;
        const subscriptionRef = parentSubscription ?? legacySubscription;
        if (!subscriptionRef) break;
        const subscription = await stripe.subscriptions.retrieve(
          typeof subscriptionRef === "string"
            ? subscriptionRef
            : subscriptionRef.id,
        );
        await syncSubscription(subscription);
        break;
      }
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId =
          typeof subscription.customer === "string"
            ? subscription.customer
            : subscription.customer?.id;
        if (customerId) {
          await db
            .update(users)
            .set({
              stripeSubscriptionId: null,
              stripePriceId: null,
              stripeCurrentPeriodEnd: null,
            })
            .where(eq(users.stripeCustomerId, customerId));
        }
        break;
      }
      case "customer.subscription.updated": {
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      }
      default:
        break;
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error("[stripe] webhook handler failed", error);
    return Response.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}

export function GET() {
  return Response.json({ error: "Method not allowed" }, { status: 405 });
}