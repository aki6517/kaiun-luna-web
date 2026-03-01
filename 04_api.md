# 開運カレンダー【ルナ】Webアプリ API設計書

## 1. API全体方針
- クライアントは原則 `Next.js Route Handler (/api/*)` を呼び出す。
- Route Handlerが必要に応じてSupabase/Stripe/Google API/Edge Functionsを呼ぶ。
- クライアントへ秘匿キーは渡さない。

## 2. 共通仕様

### 2.1 Base URL
- App API: `https://<app-domain>/api/`
- Supabase Functions: `https://<project-ref>.supabase.co/functions/v1/`

### 2.2 認証
- Cookieセッション（Supabase Auth）を使用。
- `Authorization`ヘッダ直叩きは内部処理に限定。

### 2.3 レスポンス形式
```json
{
  "data": {},
  "error": null
}
```

エラー時:
```json
{
  "data": null,
  "error": {
    "code": "SUBSCRIPTION_REQUIRED",
    "message": "この機能は満月プラン限定です"
  }
}
```

### 2.4 主なエラーコード
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `SUBSCRIPTION_REQUIRED` (402)
- `RATE_LIMIT_EXCEEDED` (429)
- `BAD_REQUEST` (400)
- `INTERNAL_SERVER_ERROR` (500)

## 3. Route Handlers（公開API）

### 3.1 プロフィール

#### GET `/api/profile`
- 用途: プロフィール取得
- response.data:
  - `user_id`, `plan_type`, `onboarding_answers`, `is_google_calendar_enabled`

#### PATCH `/api/profile`
- 用途: 設定更新
- body:
```json
{
  "category_priority": ["work", "life", "love"],
  "preferred_tone": "holy_mother"
}
```

---

### 3.2 タロット

#### GET `/api/tarot/today?date=2026-02-28`
- 用途: 当日結果取得
- 動作:
  - 存在すれば結果返却
  - 未生成なら `generated=false` を返却

#### POST `/api/tarot/generate`
- 用途: オンボ/日次/深掘り生成
- body:
```json
{
  "type": "daily",
  "reading_date": "2026-02-28",
  "category": "overall",
  "reading_id": "uuid"
}
```
- `type`:
  - `onboarding`: 1アカウント1回
  - `daily`: 満月のみ
  - `deep_dive`: 満月のみ、1日2回

---

### 3.3 履歴

#### GET `/api/records?from=2026-02-01&to=2026-02-28&page=1`
- 用途: 履歴一覧取得
- 新月は制限付き、満月は無制限

#### GET `/api/records/:readingId/deep-dives`
- 用途: 指定readingの深掘り履歴取得

---

### 3.4 カレンダー

#### GET `/api/lucky-days?start=2026-02-01&end=2026-02-29`
- 用途: 暦データ取得

#### GET `/api/calendar/events?start=...&end=...`
- 用途: 通常予定 + 同期済み予定取得

#### POST `/api/calendar/events`
- 用途: ローカル予定作成
- body:
```json
{
  "title": "会議",
  "start_at": "2026-02-28T10:00:00+09:00",
  "end_at": "2026-02-28T11:00:00+09:00",
  "all_day": false,
  "memo": "資料確認"
}
```

#### PATCH `/api/calendar/events/:id`
- 用途: ローカル予定更新

#### DELETE `/api/calendar/events/:id`
- 用途: ローカル予定削除

#### POST `/api/calendar/sync/connect`
- 用途: Google連携開始（満月のみ）

#### POST `/api/calendar/sync/run`
- 用途: 同期実行（満月のみ）
- 動作: Google主導ミラー、必要時開運メモ追記

---

### 3.5 課金（Stripe）

#### POST `/api/checkout/session`
- 用途: Checkoutセッション作成
- body:
```json
{
  "price_id": "price_monthly_or_yearly"
}
```

#### POST `/api/checkout/portal`
- 用途: Customer Portalセッション作成

#### POST `/api/stripe/webhook`
- 用途: Stripeイベント受信
- 検証: `stripe-signature`ヘッダ必須
- 主要イベント:
  - `checkout.session.completed`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
- 処理:
  - `profiles.plan_type`更新
  - `subscription_history`記録

補足:
- Stripe MCPの利用範囲は運用自動化のみとし、本番の決済フローは本API経由で処理する。

## 4. Supabase Edge Functions（内部API）

### 4.1 `generate_tarot_reading`
- 入力: `type`, `reading_date`, `category`, `reading_id`
- 出力: `daily`または`deep_dive`結果
- ルール:
  - `daily/deep_dive`は満月限定
  - deep_diveは1日2回
  - 同日dailyは再生成しない

### 4.2 `sync_google_calendar`
- 入力: `action`, `event_id`, `memo_text` など
- 役割:
  - トークン更新
  - 差分同期
  - 開運メモ追記（冪等）

### 4.3 `run_lucky_days_monthly_job`
- 役割: `lucky_days`月次更新
- 実行: Supabase Scheduled Function

### 4.4 `generate_weekly_guidance`（Phase 2）
- 初版では無効化、Phase 2で有効化

## 5. 代表レスポンス

### 5.1 `POST /api/tarot/generate`（daily成功）
```json
{
  "data": {
    "reading_id": "uuid",
    "cards": [
      { "card_id": "fool", "position": "overall", "reversed": false },
      { "card_id": "lovers", "position": "emotion", "reversed": true },
      { "card_id": "chariot", "position": "action", "reversed": false }
    ],
    "mood_text": "今日は...",
    "excuse_text": "だから...しても大丈夫",
    "action_text": "まず...をしてみましょう",
    "calendar_memo": "直感を信じて動く日"
  },
  "error": null
}
```

### 5.2 `POST /api/tarot/generate`（課金不足）
```json
{
  "data": null,
  "error": {
    "code": "SUBSCRIPTION_REQUIRED",
    "message": "この機能は満月プラン限定です"
  }
}
```

## 6. APIセキュリティ
- 全Route Handlerでセッション検証必須
- Stripe Webhookは署名検証失敗時即401
- GoogleトークンはDB暗号化保存
- サービスロールはサーバー実行コンテキスト限定

## 7. レート制限
- `daily`: 1回/日
- `deep_dive`: 2回/日
- `sync/run`: 連続呼び出し時は短時間クールダウン

## 8. 監査ログ対象
- 課金状態変更
- Google同期の有効化/無効化
- 深掘り上限超過
- 暦更新ジョブ失敗
