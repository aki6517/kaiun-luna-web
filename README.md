# 開運カレンダー【ルナ】Web（Stripe Checkout実装）

このリポジトリには、Stripe Checkout + Webhook の最小実装が入っています。

## セットアップ

```bash
npm install
cp .env.example .env.local
```

`.env.local` に以下を設定してください。

- `STRIPE_SECRET_KEY`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_MONTHLY_ID`
- `STRIPE_PRICE_YEARLY_ID`
- （任意）`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

### Stripe MCPでの事前設定（推奨）
- サンドボックスで商品1つ + 価格2つを作成
  - 月額 price
  - 年額 price
- webhook endpointを作成
  - URL: `http://localhost:3000/api/stripe/webhook`（ローカル検証時）
- 取得値を `.env.local` に反映
  - `STRIPE_PRICE_MONTHLY_ID`
  - `STRIPE_PRICE_YEARLY_ID`
  - `STRIPE_WEBHOOK_SECRET`

## 開発サーバー

```bash
npm run dev
```

- Paywall: `http://localhost:3000/paywall`
- Checkout作成API: `POST /api/checkout/session`
- Webhook受信API: `POST /api/stripe/webhook`

## Webhookローカル受信

Stripe CLIの例:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

表示された `whsec_...` を `STRIPE_WEBHOOK_SECRET` に設定してください。

## 注意

- `/paywall` では `ユーザーID` 入力が必須です。実運用ではSupabase Authの `user.id` を自動注入してください。
- `SUPABASE_SERVICE_ROLE_KEY` を設定すると、webhookで `profiles.plan_type` / `subscription_history` が更新されます。
