import { createClient } from '@supabase/supabase-js';

type SubscriptionEventType =
  | 'checkout_completed'
  | 'renewed'
  | 'cancelled'
  | 'expired';

function getSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRole) {
    return null;
  }

  return createClient(supabaseUrl, serviceRole, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function findUserIdByStripeCustomerId(stripeCustomerId: string) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('user_id')
    .eq('stripe_customer_id', stripeCustomerId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.user_id ?? null;
}

export async function applyPlanFromStripe(params: {
  userId: string;
  stripeCustomerId?: string;
  planType: 'new_moon' | 'full_moon';
  eventType: SubscriptionEventType;
  stripeEventId: string;
  metadata?: Record<string, unknown>;
}) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return { applied: false, reason: 'supabase_env_missing' };
  }

  const { userId, stripeCustomerId, planType, eventType, stripeEventId, metadata } = params;

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      plan_type: planType,
      stripe_customer_id: stripeCustomerId ?? null,
    })
    .eq('user_id', userId);

  if (profileError) {
    throw profileError;
  }

  const { error: historyError } = await supabase.from('subscription_history').insert({
    user_id: userId,
    provider: 'stripe',
    event_type: eventType,
    plan_type: 'full_moon',
    stripe_event_id: stripeEventId,
    event_at: new Date().toISOString(),
    metadata: metadata ?? {},
  });

  if (historyError && historyError.code !== '23505') {
    throw historyError;
  }

  return { applied: true };
}
