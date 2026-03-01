# 開運カレンダー【ルナ】Webアプリ 実装計画 / Issue分解

## 1. 方針
- 本ドキュメントは `01_requirements.md` 〜 `05_sitemap.md`, `08_design_system.md` を実装タスクへ分解したもの。
- 優先順位は「依存関係を先に解消する」順序で固定。
- 1 Issue = 1つの成果物責務に限定する。

## 2. マイルストーン
- M1: 基盤完成（Issue 01-05）
- M2: コア機能完成（Issue 06-12）
- M3: 品質・公開準備完成（Issue 13-16）

## 3. 依存関係サマリ
- Issue 01 -> 02,03,04,05
- Issue 04 -> 06,07,08,09,10
- Issue 05 -> 10,11,12
- Issue 06 -> 11
- Issue 07 -> 12
- Issue 08 -> 12,14
- Issue 09 -> 10,14
- Issue 10 -> 11,14
- Issue 11 -> 13
- Issue 12 -> 13
- Issue 14 -> 13,16

## 4. GitHub Issue一覧

## Issue 01: [基盤] Next.jsプロジェクト初期構築

### 概要
Webアプリ実装の土台を作る。Next.js App Router, TypeScript, Tailwind, ESLint, Prettier, 環境変数設計を整備。

### 実装内容
- [ ] Next.js App Routerプロジェクト初期化
- [ ] TypeScript strict設定
- [ ] Tailwind導入とグローバルCSS設定
- [ ] ESLint/Prettier設定
- [ ] `.env.example` 作成（Supabase/Stripe/Google/Sentry/PostHog）
- [ ] ディレクトリ構成を `02_architecture.md` に合わせる

### 関連ドキュメント
- `01_requirements.md`
- `02_architecture.md`
- `08_design_system.md`

### 完了条件
- [ ] `npm run lint` が通る
- [ ] `npm run build` が通る
- [ ] 初期ページがVercel Previewで表示できる

### テスト観点
- ローカル起動確認
- ビルドエラーがないこと

---

## Issue 02: [基盤] 監視・分析基盤の導入（Sentry + PostHog）

### 概要
運用監視と行動分析の最小セットを導入する。

### 実装内容
- [ ] Sentry SDK導入（client/server/route handler）
- [ ] PostHog SDK導入（主要イベント送信ヘルパー作成）
- [ ] エラー境界・共通ログユーティリティ作成
- [ ] 本番/開発で送信切替

### 関連ドキュメント
- `01_requirements.md`
- `02_architecture.md`

### 完了条件
- [ ] テストエラーがSentryに到達する
- [ ] テストイベントがPostHogに到達する

### テスト観点
- Route Handler例外ログ
- 画面イベント送信確認

---

## Issue 03: [UI基盤] デザインシステム実装（トークン/共通コンポーネント）

### 概要
`08_design_system.md` のWeb向けトークンと共通コンポーネントを実装する。

### 実装内容
- [ ] CSS Variables（color/space/radius/typography）定義
- [ ] `Button`, `Card`, `Chip`, `BottomTab` 実装
- [ ] ダークモード切替土台（`data-theme`）
- [ ] 画面共通レイアウト（モバイル最優先）

### 関連ドキュメント
- `08_design_system.md`
- `05_sitemap.md`

### 完了条件
- [ ] Story的な確認ページまたはコンポーネント確認画面がある
- [ ] Today/Calendarへ使い回せる共通部品が揃う

### テスト観点
- モバイル幅375で崩れない
- ボタン/カードの状態遷移

---

## Issue 04: [DB] Supabaseスキーマ・RLS実装

### 概要
`03_database.md` に基づき、初期スキーマとRLSをマイグレーション化する。

### 実装内容
- [ ] `profiles`, `tarot_readings`, `deep_dive_history`, `calendar_sync_states`, `normal_calendar_events`, `subscription_history`, `lucky_days`, `weekly_guidances` 作成
- [ ] CHECK/UNIQUE/INDEX定義
- [ ] `updated_at` trigger作成
- [ ] RLS policy作成
- [ ] service roleのみ可能な操作を整理

### 関連ドキュメント
- `03_database.md`
- `04_api.md`

### 完了条件
- [ ] Supabase migration適用成功
- [ ] 想定クエリでRLSが正しく効く

### テスト観点
- 他ユーザーのデータが読めない
- 自ユーザーのCRUDが通る

---

## Issue 05: [認証] 匿名開始 + Google昇格フロー

### 概要
匿名開始からGoogle連携昇格までを実装し、データ引き継ぎを成立させる。

### 実装内容
- [ ] 匿名ログイン導線実装
- [ ] Google OAuth連携導線実装
- [ ] コールバック処理実装
- [ ] 昇格後のセッション継続確認
- [ ] 初回プロフィール自動作成

### 関連ドキュメント
- `01_requirements.md`
- `02_architecture.md`
- `05_sitemap.md`

### 完了条件
- [ ] 匿名開始できる
- [ ] Google連携後もデータが保持される

### テスト観点
- 匿名->Google遷移後に履歴が消えない
- 未ログイン保護ページアクセス制御

---

## Issue 06: [Tarot] `generate_tarot_reading` Edge Function実装

### 概要
onboarding/daily/deep_dive生成を1関数で実装し、プラン制御と上限管理をサーバー側で強制する。

### 実装内容
- [ ] Edge Function雛形作成
- [ ] JWT検証実装
- [ ] `type=onboarding/daily/deep_dive` 分岐
- [ ] `new_moon/full_moon` 判定
- [ ] deep_dive 1日2回制限
- [ ] 同日daily再生成防止
- [ ] DB保存処理
- [ ] エラーコード整備（402/429）

### 関連ドキュメント
- `01_requirements.md`
- `03_database.md`
- `04_api.md`

### 完了条件
- [ ] 3モードすべて期待レスポンスを返す
- [ ] 制限超過時に正しいエラーが返る

### テスト観点
- onboarding 2回目が拒否される
- new_moonでdaily/deep_dive拒否
- deep_dive 3回目が429

---

## Issue 07: [暦] `lucky_days` 月次更新ジョブ実装

### 概要
Supabase Scheduled Functionで`lucky_days`を月次自動更新する。

### 実装内容
- [ ] `run_lucky_days_monthly_job` 作成
- [ ] 月次データ生成ロジック
- [ ] UPSERT処理
- [ ] 実行ログ/Sentry通知
- [ ] スケジュール設定（毎月1日 00:10 JST）

### 関連ドキュメント
- `01_requirements.md`
- `02_architecture.md`
- `03_database.md`

### 完了条件
- [ ] 手動実行で翌月分投入される
- [ ] スケジュール実行設定が有効

### テスト観点
- 既存日付重複時の冪等性
- 異常時に通知される

---

## Issue 08: [同期] Google Calendar同期 Edge Function実装

### 概要
満月ユーザー向けにGoogle主導ミラー同期を実装する。

### 実装内容
- [ ] OAuthトークン更新処理
- [ ] Googleイベント差分取得（sync token）
- [ ] `normal_calendar_events` へのミラー保存
- [ ] 開運メモ追記API（冪等）
- [ ] `calendar_sync_states` 更新

### 関連ドキュメント
- `01_requirements.md`
- `03_database.md`
- `04_api.md`

### 完了条件
- [ ] 同期実行でGoogleイベントが反映される
- [ ] メモ追記が重複しない

### テスト観点
- token refresh成功/失敗
- sync token失効時の再同期

---

## Issue 09: [課金運用] Stripe設定 + MCP運用Runbook整備

### 概要
月額/年額商品のStripe設定を完了し、MCPで運用自動化できる手順を文書化する。

### 実装内容
- [ ] Stripe product/price作成（月額・年額）
- [ ] Webhook endpoint設定（環境別）
- [ ] Stripe MCP運用手順書作成
- [ ] price_id管理ルール定義

### 関連ドキュメント
- `01_requirements.md`
- `02_architecture.md`

### 完了条件
- [ ] テスト環境で商品/価格が参照可能
- [ ] MCP手順で設定確認できる

### テスト観点
- price_idの環境混在防止
- webhook再送テスト可能

---

## Issue 10: [課金API] Checkout / Portal / Webhook実装

### 概要
Stripe決済の本番フローをRoute Handlerで構築する。

### 実装内容
- [ ] `POST /api/checkout/session`
- [ ] `POST /api/checkout/portal`
- [ ] `POST /api/stripe/webhook`
- [ ] webhook署名検証
- [ ] `profiles.plan_type` 更新処理
- [ ] `subscription_history` 記録

### 関連ドキュメント
- `01_requirements.md`
- `03_database.md`
- `04_api.md`

### 完了条件
- [ ] テスト購入で`full_moon`反映
- [ ] 解約イベントで`new_moon`反映

### テスト観点
- webhook重複受信時の冪等性
- 署名不正リクエスト拒否

---

## Issue 11: [UI] Today画面 + オンボ体験 + Paywall実装

### 概要
Today画面の中核体験を実装する。未生成CTAと生成済み表示を切り替え、オンボ無料1回を統合する。

### 実装内容
- [ ] `/app/today` 実装
- [ ] 未生成時「今日の運勢を見る」表示
- [ ] daily生成呼び出し
- [ ] 生成結果表示（3枚 + テキスト）
- [ ] onboarding 3問UI + 無料体験1回
- [ ] `/app/paywall` 実装

### 関連ドキュメント
- `01_requirements.md`
- `04_api.md`
- `05_sitemap.md`
- `08_design_system.md`

### 完了条件
- [ ] 初回ユーザーが体験完了できる
- [ ] 同日再訪で結果再表示になる

### テスト観点
- CTA表示条件
- onboarding 2回目不可
- new_moonで有料導線表示

---

## Issue 12: [UI] Calendar画面 + 予定CRUD + 同期連携実装

### 概要
月間カレンダー、暦表示、通常予定CRUD、満月限定同期導線を実装する。

### 実装内容
- [ ] `/app/calendar` 実装
- [ ] 月表示 + lucky_daysチップ
- [ ] 予定CRUD UI（local）
- [ ] 同期状態表示
- [ ] 同期実行ボタン（満月のみ）
- [ ] 同期ロックUI（新月）

### 関連ドキュメント
- `01_requirements.md`
- `03_database.md`
- `04_api.md`
- `05_sitemap.md`

### 完了条件
- [ ] local予定を追加/更新/削除できる
- [ ] 満月ユーザーのみ同期実行できる

### テスト観点
- 月跨ぎ表示
- 同期後データ整合
- 新月ロック表示

---

## Issue 13: [UI] Records画面実装

### 概要
daily/deep_dive履歴の閲覧・検索を提供する。

### 実装内容
- [ ] `/app/records` 実装
- [ ] 日付範囲・キーワード検索
- [ ] deep_dive展開表示
- [ ] 新月の表示制限対応

### 関連ドキュメント
- `01_requirements.md`
- `04_api.md`
- `05_sitemap.md`

### 完了条件
- [ ] 満月で無制限履歴閲覧できる
- [ ] 新月で制限が反映される

### テスト観点
- 大量履歴時の表示性能
- ページネーション整合

---

## Issue 14: [UI] Settings画面実装（プラン/同期/法務）

### 概要
設定画面に課金導線、購読管理、Google同期設定、法務導線を統合する。

### 実装内容
- [ ] `/app/settings` 実装
- [ ] 現在プラン表示
- [ ] Checkout遷移ボタン
- [ ] Portal遷移ボタン
- [ ] Google連携ON/OFF
- [ ] 法務リンク配置

### 関連ドキュメント
- `01_requirements.md`
- `04_api.md`
- `05_sitemap.md`

### 完了条件
- [ ] 課金・同期・法務導線が1画面で利用可能
- [ ] 新月/満月でUI状態が切替わる

### テスト観点
- プラン変化の即時反映
- 同期失敗時のエラーハンドリング

---

## Issue 15: [品質] PWA対応とパフォーマンス最適化

### 概要
PWA要件と体感速度目標を満たすための最適化を行う。

### 実装内容
- [ ] `manifest.webmanifest` 作成
- [ ] Service Worker導入
- [ ] アイコン/スプラッシュ設定
- [ ] 静的アセットキャッシュ戦略
- [ ] 主要画面のLCP改善

### 関連ドキュメント
- `01_requirements.md`
- `02_architecture.md`

### 完了条件
- [ ] ホーム画面追加可能
- [ ] オフライン時に最低限のUIが表示される
- [ ] 主要画面の体感速度目標を満たす

### テスト観点
- iOS SafariでPWA挙動確認
- Android ChromeでPWA挙動確認

---

## Issue 16: [品質] E2Eテスト・リリース判定

### 概要
受け入れ基準をE2Eで検証し、初版公開可否を判定する。

### 実装内容
- [ ] E2Eシナリオ作成（Playwright想定）
- [ ] 主要フロー自動化
- [ ] リリースチェックリスト作成
- [ ] 既知不具合一覧整理

### 関連ドキュメント
- `01_requirements.md`
- `04_api.md`

### 完了条件
- [ ] 受け入れシナリオが全通過
- [ ] 重大バグ0件
- [ ] リリース判定記録を残す

### テスト観点
- 匿名開始->オンボ->Today
- Stripe購入->満月反映
- 満月でGoogle同期成功
- JST日次切替の表示整合

## 5. 実装順（そのまま着手順）
1. Issue 01
2. Issue 02
3. Issue 03
4. Issue 04
5. Issue 05
6. Issue 06
7. Issue 07
8. Issue 08
9. Issue 09
10. Issue 10
11. Issue 11
12. Issue 12
13. Issue 13
14. Issue 14
15. Issue 15
16. Issue 16

## 6. ラベル推奨
- `type:feature`
- `type:infra`
- `type:backend`
- `type:frontend`
- `type:qa`
- `priority:p0`
- `priority:p1`
- `priority:p2`

## 7. 補足
- 週の方針（weekly guidance）はPhase 2の別マイルストーンで管理する。
- Stripe MCPは運用自動化用途のみで、アプリ実行フローの依存先にはしない。
