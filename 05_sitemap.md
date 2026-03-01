# 開運カレンダー【ルナ】Webアプリ サイトマップ

## 1. ページ一覧

### 1.1 認証系
- パス: `/login`
- 説明: 匿名開始 / Google連携開始
- 認証: 不要

- パス: `/auth/callback`
- 説明: Google OAuthコールバック処理
- 認証: 不要（内部処理後に保護画面へ遷移）

### 1.2 アプリ本体（認証必須）
- パス: `/app/today`
- 説明: 今日の運勢表示（未生成時はCTA）
- 認証: 必要

- パス: `/app/calendar`
- 説明: 月表示、暦チップ、予定表示
- 認証: 必要

- パス: `/app/records`
- 説明: 過去のdaily/deep_dive履歴
- 認証: 必要

- パス: `/app/settings`
- 説明: プラン管理、Google同期、法務導線
- 認証: 必要

- パス: `/app/paywall`
- 説明: 満月プラン案内、Stripe Checkout誘導
- 認証: 必要

### 1.3 法務ページ
- パス: `/legal/terms-of-service.html`
- 説明: 利用規約
- 認証: 不要

- パス: `/legal/privacy-policy.html`
- 説明: プライバシーポリシー
- 認証: 不要

- パス: `/legal/help.html`
- 説明: ヘルプ・FAQ
- 認証: 不要

## 2. 主要遷移

### 2.1 新規ユーザー
`/login` -> 匿名開始 -> `/app/today` -> オンボ体験 -> `/app/paywall` -> `/app/today`

### 2.2 既存ユーザー
`/login` -> `/app/today`

### 2.3 課金遷移
`/app/paywall` -> Stripe Checkout -> 戻り先 `/app/settings` -> 満月反映

### 2.4 Google同期遷移（満月のみ）
`/app/settings` -> Google連携開始 -> `/auth/callback` -> `/app/settings` -> `/app/calendar`

### 2.5 タブ遷移
`/app/today` <-> `/app/calendar` <-> `/app/records` <-> `/app/settings`

## 3. 認証必須ページ
- `/app/today`
- `/app/calendar`
- `/app/records`
- `/app/settings`
- `/app/paywall`

## 4. アクセス制御
- 新月プラン:
  - `/app/today` の生成系は不可（CTA押下時にpaywall遷移）
  - `/app/settings` のGoogle同期設定はロック表示
- 満月プラン:
  - すべて利用可能
