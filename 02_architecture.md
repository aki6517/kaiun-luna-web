# 開運カレンダー【ルナ】Webアプリ アーキテクチャ設計書

## 1. システム全体構成

```mermaid
flowchart LR
  U[User Browser / PWA] --> N[Next.js App on Vercel]
  N --> S[(Supabase Postgres)]
  N --> E[Supabase Edge Functions]
  N --> ST[Stripe API]
  N --> G[Google Calendar API]
  ST --> W[Stripe Webhook]
  W --> N
  E --> S
  E --> G
  N --> SE[Sentry]
  N --> PH[PostHog]
```

## 2. 技術スタック
- Frontend / BFF: Next.js 15 (App Router) + TypeScript
- UI: Tailwind CSS + CSS Variables（デザイントークン）
- Auth / DB / Serverless: Supabase（Auth, Postgres, Edge Functions）
- Billing: Stripe Checkout + Customer Portal + Webhook
- Calendar: Google Calendar API
- Hosting: Vercel
- Monitoring: Sentry
- Analytics: PostHog

## 3. アーキテクチャ方針
- クライアント主導表示 + サーバー保護APIのハイブリッド構成
- 機密処理はRoute HandlerまたはEdge Functionに限定する。
- プラン制御はサーバー側で強制し、UIは補助表示とする。
- 日次判定はJST固定で統一する。

## 4. レイヤー構造

### 4.1 Presentation Layer（Next.js）
- `app/(auth)`:
  - ログイン導線、Google連携完了画面
- `app/(protected)/today`:
  - CTA表示、daily結果、deep_dive起点
- `app/(protected)/calendar`:
  - 月表示、暦表示、予定表示
- `app/(protected)/records`:
  - 履歴閲覧・検索
- `app/(protected)/settings`:
  - 課金、同期、法務導線

### 4.2 Application Layer（Server Actions / Route Handlers）
- 認証セッション判定
- Stripeセッション作成
- Google OAuth開始/完了処理
- Edge Function呼び出しの仲介
- 監査ログ送信

### 4.3 Domain / Service Layer
- PlanGuard（新月/満月権限制御）
- TarotService（daily/deep_dive）
- CalendarSyncService（Google主導ミラー）
- BillingService（Checkout/Webhook反映）

### 4.4 Data Layer
- Supabase Postgres + RLS
- ユーザーごとのデータ完全分離
- 参照共通データ（`lucky_days`）は認証済み全体参照

## 5. 主要データフロー

### 5.1 匿名開始 -> Google昇格
1. 匿名ログインで`auth.users`作成
2. `profiles`初期化（`plan_type=new_moon`）
3. Google連携完了時に同一ユーザーへidentityを追加
4. 既存匿名データを引き継いだまま昇格完了

### 5.2 Today生成
1. Today画面表示時、当日`daily`有無を照会
2. 未生成ならCTAを表示
3. CTA押下で`generate_tarot_reading(type=daily)`実行
4. DB保存後、同日アクセスは保存済み結果を返す

### 5.3 Stripe課金
1. `/api/checkout/session`でCheckout URL発行
2. Stripe決済完了
3. `stripe_webhook`でイベント受信
4. `profiles.plan_type`を`full_moon`へ更新
5. `subscription_history`へ記録

### 5.4 Google同期（満月のみ）
1. Google OAuthで認可コード交換
2. `calendar_sync_states`へトークン保存
3. 同期実行時にGoogleイベント取得
4. DBへミラー更新
5. 必要時のみGoogleイベントへ開運メモ追記（冪等）

## 6. 認証・認可設計
- 認証:
  - Supabase匿名認証
  - Google OAuth連携（昇格）
- 認可:
  - RLS（`auth.uid() = user_id`）
  - サーバー側PlanGuardで有料機能制限
- プラン強制:
  - `daily/deep_dive/sync`はサーバー側で`full_moon`確認

## 7. 監視・ログ設計
- Sentry:
  - クライアント例外
  - Route Handler例外
  - Edge Function失敗
- PostHog:
  - `onboarding_completed`
  - `daily_cta_clicked`
  - `deep_dive_requested`
  - `checkout_started`
  - `checkout_completed`
  - `google_sync_enabled`

## 8. デプロイ・環境分離
- 環境: `dev`, `staging`, `prod`
- すべて新規プロジェクトとして分離作成
- Vercel:
  - PRごとにPreview
  - `main`マージで本番デプロイ
- Supabase:
  - 環境別Project Ref
  - マイグレーションでスキーマ同期
- Stripe:
  - Test / Live分離
  - Webhook endpointを環境別に構成
  - Stripe MCPは運用自動化（商品/価格設定、設定確認）に限定し、アプリ本番処理には組み込まない

## 9. ディレクトリ設計（想定）

```txt
.
├── app/
│   ├── (auth)/
│   ├── (protected)/
│   │   ├── today/
│   │   ├── calendar/
│   │   ├── records/
│   │   └── settings/
│   └── api/
│       ├── checkout/
│       ├── stripe/webhook/
│       ├── tarot/
│       └── calendar/
├── components/
├── features/
│   ├── auth/
│   ├── tarot/
│   ├── billing/
│   └── calendar/
├── lib/
│   ├── supabase/
│   ├── stripe/
│   ├── google/
│   └── telemetry/
├── supabase/
│   ├── migrations/
│   └── functions/
└── docs/
```

## 10. セキュリティ考慮
- Stripe webhookは署名検証必須。
- OAuth tokenはサーバー保管（暗号化）し、ブラウザへ返さない。
- Edge FunctionはJWT検証必須。
- 重要操作は監査ログを残す（課金状態更新、同期有効化、深掘り上限超過）。

## 11. パフォーマンス考慮
- 暦データは月単位で取得・キャッシュ。
- Todayの当日結果はサーバーキャッシュ + DBキャッシュで再生成を防止。
- 画像アセットはCDN配信し、PWAで再利用。

## 12. バッチ・定期実行
- `run_lucky_days_monthly_job` をSupabase Scheduled Functionで毎月実行。
- 実行タイミング: 毎月1日 00:10 JST。
- 更新失敗時はSentry通知 + リトライ運用。
