import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

import { getStripeServerClient, resolvePriceId } from '@/lib/stripe';

export const runtime = 'nodejs';

type CheckoutRequestBody = {
  plan?: 'monthly' | 'yearly';
  userId?: string;
  email?: string;
};

function buildBaseUrl(hostHeader?: string | null): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }

  if (!hostHeader) {
    return 'http://localhost:3000';
  }

  const protocol = hostHeader.includes('localhost') ? 'http' : 'https';
  return `${protocol}://${hostHeader}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutRequestBody;
    const userId = body.userId?.trim();

    if (!userId) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: 'USER_ID_REQUIRED',
            message: 'Checkout requires authenticated user id',
          },
        },
        { status: 400 }
      );
    }

    const plan = body.plan ?? 'monthly';
    const priceId = resolvePriceId(plan);

    const stripe = getStripeServerClient();
    const h = await headers();
    const baseUrl = buildBaseUrl(h.get('host'));

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/cancel`,
      customer_email: body.email,
      metadata: {
        user_id: userId,
        plan,
      },
      allow_promotion_codes: true,
    });

    return NextResponse.json({
      data: {
        url: session.url,
        id: session.id,
      },
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected error';
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'CHECKOUT_SESSION_CREATE_FAILED',
          message,
        },
      },
      { status: 500 }
    );
  }
}
