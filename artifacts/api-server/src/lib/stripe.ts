import Stripe from "stripe";
import { logger } from "./logger";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.startsWith("sk_test_dummy") || key === "dummy") {
    return null;
  }
  if (!_stripe) {
    _stripe = new Stripe(key);
  }
  return _stripe;
}

export function isStripeEnabled(): boolean {
  return getStripe() !== null;
}

export async function createPaymentLink(amount: number, description: string, projectId: number): Promise<{ id: string; url: string } | null> {
  const stripe = getStripe();
  if (!stripe) {
    logger.info("Stripe not configured — payment link creation skipped");
    return null;
  }
  // Create a price on the fly
  const price = await stripe.prices.create({
    unit_amount: Math.round(amount * 100), // convert to cents
    currency: "usd",
    product_data: {
      name: description,
      metadata: { projectId: String(projectId) },
    },
  });
  const link = await stripe.paymentLinks.create({
    line_items: [{ price: price.id, quantity: 1 }],
    metadata: { projectId: String(projectId) },
  });
  return { id: link.id, url: link.url };
}

export async function deactivatePaymentLink(linkId: string): Promise<void> {
  const stripe = getStripe();
  if (!stripe) return;
  await stripe.paymentLinks.update(linkId, { active: false });
}
