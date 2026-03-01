'use client';

import { useState } from 'react';

type BillingPlan = 'monthly' | 'yearly';

export default function PaywallPage() {
  const [loadingPlan, setLoadingPlan] = useState<BillingPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');

  const startCheckout = async (plan: BillingPlan) => {
    setLoadingPlan(plan);
    setError(null);

    try {
      const res = await fetch('/api/checkout/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan,
          userId,
          email: email.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json?.data?.url) {
        throw new Error(json?.error?.message || 'Checkout session creation failed');
      }

      window.location.href = json.data.url;
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unexpected error';
      setError(message);
      setLoadingPlan(null);
    }
  };

  return (
    <main>
      <h1>満月プラン</h1>
      <p>月額または年額プランを選択し、Stripe Checkoutで決済します。</p>

      <div className="card">
        <h2>決済パラメータ</h2>
        <p>実運用ではSupabase Authの `user.id` を自動で渡してください。</p>
        <div className="field">
          <label htmlFor="user-id">ユーザーID（必須）</label>
          <input
            id="user-id"
            name="user-id"
            placeholder="auth user id"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="email">メール（任意）</label>
          <input
            id="email"
            name="email"
            placeholder="user@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <h2>月額プラン</h2>
        <p>日次タロット / 深掘り / Google同期を利用できます。</p>
        <button
          type="button"
          onClick={() => startCheckout('monthly')}
          disabled={loadingPlan !== null || !userId.trim()}
        >
          {loadingPlan === 'monthly' ? '遷移中...' : '月額で始める'}
        </button>
      </div>

      <div className="card">
        <h2>年額プラン</h2>
        <p>年額割引で満月プランを継続利用できます。</p>
        <button
          type="button"
          onClick={() => startCheckout('yearly')}
          disabled={loadingPlan !== null || !userId.trim()}
        >
          {loadingPlan === 'yearly' ? '遷移中...' : '年額で始める'}
        </button>
      </div>

      <div className="card">
        <h3>実装メモ</h3>
        <ul>
          <li>Stripe webhookは `checkout.session.completed` の metadata `user_id` を使用してプラン更新します。</li>
          <li>本番では `/paywall` に入る時点で `userId` をサーバーから注入してください。</li>
          <li>Webhookを有効にすると、決済後に `profiles.plan_type` が更新されます。</li>
        </ul>
      </div>

      {error ? (
        <div className="card" role="alert">
          <strong>エラー:</strong> {error}
        </div>
      ) : null}
    </main>
  );
}
