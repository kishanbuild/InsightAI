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
    // Stripe webhook verification with timeout protection
    event = await Promise.race([
      Promise.resolve(
        stripe.webhooks.constructEvent(
          body,
          signature,
          process.env.STRIPE_WEBHOOK_SECRET!
        )
      ) as Promise<Stripe.Event>,
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Stripe webhook verification timed out")),
          5000
        )
      ),
    ]);
  } catch (err) {
    return new Response(
      `Webhook Error: ${err instanceof Error ? err.message : "Unknown Error"}`,
      { status: 400 }
    );
  }

  // Use a switch for event type for scalability
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (!session.metadata?.userId) return new Response(null, { status: 200 });
      const subscription = await stripe.subscriptions.retrieve(
        session.subscription as string
      );
      await db.user.update({
        where: { id: session.metadata.userId },
        data: {
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: subscription.customer as string,
          stripePriceId: subscription.items.data[0]?.price.id,
          stripeCurrentPeriodEnd: new Date(
            subscription.current_period_end * 1000
          ),
        },
      });
      break;
    }
    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = invoice.subscription as string;

      if (!subscriptionId) return new Response(null, { status: 200 });

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      await db.user.update({
        where: { stripeSubscriptionId: subscription.id },
        data: {
          stripePriceId: subscription.items.data[0]?.price.id,
          stripeCurrentPeriodEnd: new Date(
            subscription.current_period_end * 1000
          ),
        },
      });
      break;
    }
    default:
      // Log and ignore other events for now
      console.log(`[Stripe] Unhandled event type: ${event.type}`);
      break;
  }

  return new Response(null, { status: 200 });
}
