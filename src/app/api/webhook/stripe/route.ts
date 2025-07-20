import { db } from "@/db";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { headers } from "next/headers";

export async function POST(request: Request) {
  const body = await request.text();
  const headerList = headers();
  const signature = (await headerList).get("stripe-signature") || "";

  let event: Stripe.Event;

  try {
    if (!stripe) {
      return new Response("Stripe is not configured", { status: 500 });
    }

    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return new Response(
      `Webhook Error: ${err instanceof Error ? err.message : "Unknown Error"}`,
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;

      if (!session.metadata?.userId) {
        return new Response(null, { status: 200 });
      }

      const subscriptionId = session.subscription as string;

      if (!subscriptionId) {
        return new Response(null, { status: 200 });
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      await db.user.update({
        where: { id: session.metadata.userId },
        data: {
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: subscription.customer as string,
          stripePriceId: subscription.items.data[0]?.price.id,
          stripeCurrentPeriodEnd: new Date(
            (subscription as unknown as { current_period_end: number }).current_period_end * 1000
          ),
        },
      });

      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;

      const subscriptionId = (invoice as unknown as { subscription: string }).subscription;

      if (!subscriptionId) {
        return new Response(null, { status: 200 });
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      await db.user.update({
        where: { stripeSubscriptionId: subscription.id },
        data: {
          stripePriceId: subscription.items.data[0]?.price.id,
          stripeCurrentPeriodEnd: new Date(
            (subscription as unknown as { current_period_end: number }).current_period_end * 1000
          ),
        },
      });

      break;
    }

    default:
      console.log(`[Stripe] Unhandled event type: ${event.type}`);
      break;
  }

  return new Response(null, { status: 200 });
}
