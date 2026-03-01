import Stripe from 'stripe';

let stripeClient: Stripe | null = null;

export function getStripeServerClient(): Stripe {
  if (stripeClient) {
    return stripeClient;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error('Missing STRIPE_SECRET_KEY');
  }

  stripeClient = new Stripe(secretKey);

  return stripeClient;
}

export function resolvePriceId(plan: string): string {
  if (plan === 'monthly') {
    const monthly = process.env.STRIPE_PRICE_MONTHLY_ID;
    if (!monthly) throw new Error('Missing STRIPE_PRICE_MONTHLY_ID');
    return monthly;
  }

  if (plan === 'yearly') {
    const yearly = process.env.STRIPE_PRICE_YEARLY_ID;
    if (!yearly) throw new Error('Missing STRIPE_PRICE_YEARLY_ID');
    return yearly;
  }

  throw new Error(`Unsupported plan: ${plan}`);
}
