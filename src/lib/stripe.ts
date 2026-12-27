import Stripe from "stripe";

let client: Stripe | null = null;

export function hasStripe(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  if (!client) {
    client = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
      typescript: true,
      appInfo: {
        name: "InsightAI",
        version: "1.0.0",
      },
    });
  }
  return client;
}

export async function getOrCreateStripeCustomer(
  userId: string,
  email: string,
): Promise<string> {
  const stripe = getStripe();
  const existing = await stripe.customers.list({ email, limit: 1 });
  if (existing.data[0]) {
    return existing.data[0].id;
  }
  const customer = await stripe.customers.create({
    email,
    metadata: { userId },
  });
  return customer.id;
}