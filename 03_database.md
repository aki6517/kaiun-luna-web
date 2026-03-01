# 開運カレンダー【ルナ】Webアプリ データベース設計書

## 1. 概要
- DB: Supabase PostgreSQL
- 原則: 全ユーザーデータをRLSで隔離
- 日次境界: JST基準（アプリロジックで制御）
- 課金状態: Stripe Webhookで同期

## 2. ER概要
```mermaid
erDiagram
    auth_users ||--|| profiles : has
    auth_users ||--o{ tarot_readings : has
    auth_users ||--o{ deep_dive_history : has
    auth_users ||--o{ calendar_sync_states : has
    auth_users ||--o{ normal_calendar_events : has
    auth_users ||--o{ subscription_history : has
    auth_users ||--o{ weekly_guidances : has

    tarot_readings ||--o{ deep_dive_history : relates_to
```

## 3. テーブル設計

### 3.1 `profiles`
ユーザーのプラン状態と設定。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| user_id | uuid | PK, FK(auth.users.id) | ユーザーID |
| plan_type | text | NOT NULL, default `new_moon` | `new_moon` / `full_moon` |
| onboarding_answers | jsonb | NULL | 3問回答 |
| onboarding_free_used_at | timestamptz | NULL | 無料体験実施日時 |
| category_priority | jsonb | NULL | 優先カテゴリ |
| preferred_tone | text | NOT NULL, default `holy_mother` | 応答トーン |
| stripe_customer_id | text | NULL, UNIQUE | Stripe顧客ID |
| is_google_calendar_enabled | boolean | NOT NULL, default false | 同期状態 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |
| updated_at | timestamptz | NOT NULL, default now() | 更新日時 |

インデックス:
- `idx_profiles_plan_type (plan_type)`
- `idx_profiles_google_enabled (is_google_calendar_enabled)`

---

### 3.2 `tarot_readings`
オンボ体験と日次結果。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| id | uuid | PK, default gen_random_uuid() | レコードID |
| user_id | uuid | FK(auth.users.id), NOT NULL | ユーザーID |
| reading_type | text | NOT NULL | `onboarding` / `daily` |
| reading_date | date | NOT NULL | 対象日（onboardingでも保存） |
| cards | jsonb | NOT NULL | 3枚カード情報 |
| mood_text | text | NULL | 空気感 |
| excuse_text | text | NULL | 免罪符 |
| action_text | text | NULL | 行動指針 |
| calendar_memo | text | NULL | 開運メモ短文 |
| deep_dive_count | int | NOT NULL, default 0 | 当日深掘り実行回数 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |
| updated_at | timestamptz | NOT NULL, default now() | 更新日時 |

制約:
- `CHECK (reading_type IN ('onboarding', 'daily'))`
- `CHECK (deep_dive_count >= 0 AND deep_dive_count <= 2)`
- `UNIQUE (user_id, reading_type, reading_date)`

インデックス:
- `idx_tarot_readings_user_date (user_id, reading_date desc)`
- `idx_tarot_readings_type_date (reading_type, reading_date desc)`

---

### 3.3 `deep_dive_history`
深掘り結果履歴。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| id | uuid | PK, default gen_random_uuid() | 深掘りID |
| user_id | uuid | FK(auth.users.id), NOT NULL | ユーザーID |
| reading_id | uuid | FK(tarot_readings.id), NOT NULL | 元daily |
| dive_date | date | NOT NULL | 実行日 |
| category | text | NOT NULL | `overall` / `emotion` / `action` |
| deep_dive_text | text | NOT NULL | 結果本文 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |

制約:
- `CHECK (category IN ('overall', 'emotion', 'action'))`

インデックス:
- `idx_deep_dive_user_date (user_id, dive_date desc)`
- `idx_deep_dive_reading_id (reading_id)`

---

### 3.4 `calendar_sync_states`
Google連携状態。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| user_id | uuid | PK, FK(auth.users.id) | ユーザーID |
| provider | text | NOT NULL, default `google` | 連携先 |
| access_token | text | NULL | 暗号化トークン |
| refresh_token | text | NULL | 暗号化トークン |
| token_expires_at | timestamptz | NULL | 期限 |
| scope_granted | text[] | NULL | 許可スコープ |
| google_calendar_id | text | NULL | 同期対象カレンダーID |
| sync_token | text | NULL | Google差分同期トークン |
| last_synced_at | timestamptz | NULL | 最終同期 |
| is_active | boolean | NOT NULL, default true | 有効/無効 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |
| updated_at | timestamptz | NOT NULL, default now() | 更新日時 |

インデックス:
- `idx_calendar_sync_last_synced (last_synced_at desc)`

---

### 3.5 `normal_calendar_events`
通常予定 + Googleミラー情報。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| id | uuid | PK, default gen_random_uuid() | 予定ID |
| user_id | uuid | FK(auth.users.id), NOT NULL | ユーザーID |
| source | text | NOT NULL, default `local` | `local` / `google` |
| google_event_id | text | NULL | GoogleイベントID |
| title | text | NOT NULL | タイトル |
| start_at | timestamptz | NOT NULL | 開始日時 |
| end_at | timestamptz | NOT NULL | 終了日時 |
| all_day | boolean | NOT NULL, default false | 終日 |
| memo | text | NULL | メモ |
| sync_status | text | NOT NULL, default `synced` | `synced` / `pending` / `error` |
| etag | text | NULL | Google整合確認用 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |
| updated_at | timestamptz | NOT NULL, default now() | 更新日時 |

制約:
- `CHECK (source IN ('local', 'google'))`
- `CHECK (sync_status IN ('synced', 'pending', 'error'))`
- `CHECK (end_at >= start_at)`

インデックス:
- `idx_normal_events_user_start (user_id, start_at desc)`
- `idx_normal_events_user_source (user_id, source)`
- `idx_normal_events_google_event (google_event_id)`

---

### 3.6 `subscription_history`
Stripeイベント履歴。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| id | uuid | PK, default gen_random_uuid() | 履歴ID |
| user_id | uuid | FK(auth.users.id), NOT NULL | ユーザーID |
| provider | text | NOT NULL, default `stripe` | 課金プロバイダ |
| event_type | text | NOT NULL | `checkout_completed` / `renewed` / `cancelled` / `expired` |
| plan_type | text | NOT NULL | `full_moon` |
| stripe_event_id | text | NOT NULL, UNIQUE | StripeイベントID |
| event_at | timestamptz | NOT NULL | 発生日時 |
| metadata | jsonb | NULL | 生イベント詳細 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |

インデックス:
- `idx_subscription_history_user_event_at (user_id, event_at desc)`

---

### 3.7 `lucky_days`
全ユーザー共通暦データ。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| calendar_date | date | PK | 日付 |
| lunar_phase | text | NULL | `new_moon` / `first_quarter` / `full_moon` / `last_quarter` |
| lucky_categories | jsonb | NULL | 吉カテゴリ配列 |
| warning_categories | jsonb | NULL | 注意カテゴリ配列 |
| special_day | text | NULL | 一粒万倍日など |
| moon_age | int | NULL | 月齢 |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |

備考:
- Supabase Scheduled Functionで月次更新する。

---

### 3.8 `weekly_guidances`（Phase 2）
初版では利用しないが先行確保。

| カラム | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| id | uuid | PK, default gen_random_uuid() | ID |
| user_id | uuid | FK(auth.users.id), NOT NULL | ユーザーID |
| week_start_date | date | NOT NULL | 週開始日 |
| theme | text | NULL | テーマ |
| offense | text | NULL | 攻め |
| defense | text | NULL | 守り |
| todo_top3 | jsonb | NULL | やること |
| not_todo_top3 | jsonb | NULL | やらないこと |
| created_at | timestamptz | NOT NULL, default now() | 作成日時 |
| updated_at | timestamptz | NOT NULL, default now() | 更新日時 |

制約:
- `UNIQUE (user_id, week_start_date)`

## 4. RLSポリシー方針
- 原則: `auth.uid() = user_id`
- `lucky_days`のみ認証済みユーザー全体へ`SELECT`許可
- `subscription_history`のINSERTはWebhook処理（service role）のみ

## 5. 代表マイグレーション断片

```sql
-- plan_type
ALTER TABLE profiles
  ADD CONSTRAINT profiles_plan_type_check
  CHECK (plan_type IN ('new_moon', 'full_moon'));

-- tarot reading type
ALTER TABLE tarot_readings
  ADD CONSTRAINT tarot_readings_type_check
  CHECK (reading_type IN ('onboarding', 'daily'));

-- deep dive category
ALTER TABLE deep_dive_history
  ADD CONSTRAINT deep_dive_category_check
  CHECK (category IN ('overall', 'emotion', 'action'));
```

## 6. 運用ルール
- 月次暦更新ジョブ失敗時はSentryで通知。
- Stripe webhookは冪等処理（`stripe_event_id`で重複排除）。
- Googleイベント同期は`etag`と`sync_token`で差分取得。
