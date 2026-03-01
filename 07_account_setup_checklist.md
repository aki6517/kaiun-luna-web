# 開運カレンダー【ルナ】Web版 セットアップチェックリスト

## 1. リポジトリ方針（推奨）
- 方針: スマホ版とWeb版は別GitHubリポジトリ
- 推奨リポジトリ名: `kaiun-luna-web`
- 可視性: `private`
- 主要ブランチ: `main`
- 保護ルール:
  - PR必須
  - CI成功必須
  - 直接push禁止

## 2. 先に用意するアカウント
- GitHub: Web版リポジトリ管理
- Vercel: Webデプロイ（Preview/Production）
- Supabase: DB/Auth/Edge Functions
- Stripe: 課金（月額/年額、Webhook）
- Google Cloud: Calendar API + OAuth
- Sentry: エラー監視
- PostHog: 行動分析
- ドメイン/DNS管理: 本番公開用

## 3. 推奨プロジェクト命名
- GitHub repo: `kaiun-luna-web`
- Vercel project: `kaiun-luna-web`
- Supabase project:
  - `kaiun-luna-web-dev`
  - `kaiun-luna-web-stg`
  - `kaiun-luna-web-prod`
- Stripe:
  - Product: `Luna Full Moon Monthly`
  - Product: `Luna Full Moon Yearly`
- GCP project:
  - `kaiun-luna-web-prod`

## 4. 30分セットアップ手順

### Step 1: GitHub（約5分）
- 新規repo `kaiun-luna-web` を作成
- このローカルを新repoへ接続

```bash
cd /Users/nishiyamaakihiro/Desktop/開運カレンダーWebアプリ
git remote set-url origin https://github.com/<your-org-or-user>/kaiun-luna-web.git
git push -u origin main
```

### Step 2: Vercel（約5分）
- GitHub連携で `kaiun-luna-web` をImport
- Environmentを `Preview` / `Production` 作成
- 先に空でよいので環境変数キーだけ登録

### Step 2.5: ドメイン分離（LPとアプリを分ける）
- 現在 `app.kaiun-calendar.com` がLPプロジェクトについている場合は移管する
- 手順:
  1. Webアプリ用プロジェクトをVercelで作成（例: `kaiun-app`）
  2. Webアプリ用プロジェクトの `Settings > Domains` で `app.kaiun-calendar.com` を追加
  3. 「既存プロジェクトから移管する」確認が出たら承認
  4. LPプロジェクト (`kaiun-lp`) には `kaiun-calendar.com` と `www.kaiun-calendar.com` のみ残す
- 移管後はWebアプリ側に以下を設定:
  - `NEXT_PUBLIC_APP_URL=https://app.kaiun-calendar.com`

### Step 3: Supabase（約7分）
- `dev` プロジェクト作成
- `03_database.md` をもとに初期migration適用
- API URL / anon key / service role keyを控える

### Step 4: Stripe（約5分）
- 月額/年額のProduct + Price作成
- Webhook endpoint作成（`/api/stripe/webhook`）
- `price_id` と `webhook signing secret` を控える
- Stripe MCPを使う場合:
  - 接続先: `https://mcp.stripe.com`
  - サンドボックスで上記を作成
  - 本番公開時に本番モードで同じ構成を再作成

### Step 5: Google Cloud（約5分）
- Calendar APIを有効化
- OAuth同意画面作成
- OAuth Client（Web）作成
- Redirect URIに `https://<domain>/auth/callback` を登録

### Step 6: Sentry/PostHog（約3分）
- 各プロジェクト作成
- DSN / API key を控える

## 5. 初期環境変数キー
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_PRICE_MONTHLY_ID`
- `STRIPE_PRICE_YEARLY_ID`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `SENTRY_DSN`
- `POSTHOG_KEY`
- `NEXT_PUBLIC_POSTHOG_KEY`

## 6. 最初の動作確認
- 匿名ログインが通る
- `/app/today` が表示される
- Stripe Checkoutへ遷移できる（テストモード）
- Google OAuth開始画面まで遷移できる
