import { NextResponse } from 'next/server';
import Stripe from 'stripe';

import { getStripeServerClient } from '@/lib/stripe';
import { applyPlanFromStripe, findUserIdByStripeCustomerId } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

type PlanState = 'new_moon' | 'full_moon';

type SubscriptionEventType =
  | 'checkout_completed'
  | 'renewed'
  | 'cancelled'
  | 'expired';

function resolvePlanAndEvent(event: Stripe.Event): {
  planType: PlanState;
  eventType: SubscriptionEventType;
} | null {
  switch (event.type) {
    case 'checkout.session.completed':
      return { planType: 'full_moon', eventType: 'checkout_completed' };
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      if (subscription.status === 'active' || subscription.status === 'trialing') {
        return { planType: 'full_moon', eventType: 'renewed' };
      }
      if (subscription.status === 'canceled' || subscription.status === 'unpaid') {
        return { planType: 'new_moon', eventType: 'cancelled' };
      }
      return null;
    }
    case 'customer.subscription.deleted':
      return { planType: 'new_moon', eventType: 'expired' };
    default:
      return null;
  }
}

function extractUserId(event: Stripe.Event): string | null {
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const metaUserId = session.metadata?.user_id;
    return metaUserId || null;
  }

  return null;
}

function extractCustomerId(event: Stripe.Event): string | undefined {
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    return typeof session.customer === 'string' ? session.customer : undefined;
  }

  if (
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const subscription = event.data.object as Stripe.Subscription;
    return typeof subscription.customer === 'string' ? subscription.customer : undefined;
  }

  return undefined;
}

export async function POST(request: Request) {
  try {
    const signature = request.headers.get('stripe-signature');
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!signature || !webhookSecret) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: 'WEBHOOK_CONFIG_MISSING',
            message: 'Missing stripe-signature header or STRIPE_WEBHOOK_SECRET',
          },
        },
        { status: 400 }
      );
    }

    const payload = await request.text();
    const stripe = getStripeServerClient();
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid signature';
      return NextResponse.json(
        {
          data: null,
          error: {
            code: 'INVALID_WEBHOOK_SIGNATURE',
            message,
          },
        },
        { status: 400 }
      );
    }

    const mapping = resolvePlanAndEvent(event);
    if (!mapping) {
      return NextResponse.json({ data: { received: true, ignored: true }, error: null });
    }

    const stripeCustomerId = extractCustomerId(event);
    let userId = extractUserId(event);

    if (!userId && stripeCustomerId) {
      userId = await findUserIdByStripeCustomerId(stripeCustomerId);
    }

    if (!userId) {
      return NextResponse.json({
        data: {
          received: true,
          skipped: true,
          reason: 'user_id_not_found_in_metadata',
          event_type: event.type,
        },
        error: null,
      });
    }

    const applyResult = await applyPlanFromStripe({
      userId,
      stripeCustomerId,
      planType: mapping.planType,
      eventType: mapping.eventType,
      stripeEventId: event.id,
      metadata: {
        event_type: event.type,
      },
    });

    return NextResponse.json({
      data: {
        received: true,
        event_id: event.id,
        applied: applyResult.applied,
        reason: 'reason' in applyResult ? applyResult.reason : undefined,
      },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected webhook error';
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'WEBHOOK_PROCESS_FAILED',
          message,
        },
      },
      { status: 500 }
    );
  }
}
