# 開運カレンダー【ルナ】Webデザインシステム

## 1. デザインコンセプト
- テーマ: 月明かりとタロットの調和
- 体験目標:
  - 神秘的だが読みやすい
  - 優しく背中を押す
  - 日常UIとして使い続けやすい

## 2. カラートークン

### 2.1 Core
- `--color-bg-night: #1A1B2E`
- `--color-bg-moonlight: #F5F3F0`
- `--color-primary: #6B4E8E`
- `--color-secondary: #9B7FB8`
- `--color-accent-gold: #D4AF37`
- `--color-accent-rose: #C89A9B`
- `--color-accent-teal: #7FB3B8`

### 2.2 Semantic
- `--color-success: #8B9A5B`
- `--color-warning: #D4A574`
- `--color-error: #C85C5C`
- `--color-info: #7FB3B8`

### 2.3 Text
- Light:
  - `--color-text-primary: #1A1B2E`
  - `--color-text-secondary: #6B6B7A`
- Dark:
  - `--color-text-primary: #F5F3F0`
  - `--color-text-secondary: #A0A0B0`

## 3. タイポグラフィ

### 3.1 フォント
- Display: `Cormorant Garamond`, serif
- Body: `Noto Serif JP`, serif
- UI補助: `Noto Sans JP`, sans-serif

### 3.2 サイズ
- `--font-display-lg: 2.125rem`
- `--font-display-md: 1.75rem`
- `--font-headline: 1.375rem`
- `--font-body-lg: 1.0625rem`
- `--font-body: 0.9375rem`
- `--font-body-sm: 0.8125rem`
- `--font-caption: 0.6875rem`

## 4. スペーシング・角丸・影
- 8px基準:
  - `--space-1: 4px`
  - `--space-2: 8px`
  - `--space-3: 16px`
  - `--space-4: 24px`
  - `--space-5: 32px`
  - `--space-6: 48px`
- 角丸:
  - `--radius-sm: 12px`
  - `--radius-md: 16px`
  - `--radius-pill: 9999px`
- 影:
  - `--shadow-card: 0 8px 24px rgba(26,27,46,0.22)`
  - `--shadow-glow-gold: 0 0 20px rgba(212,175,55,0.45)`

## 5. 背景レイヤー
- ベース: 縦グラデーション（Night -> Purple）
- オーバーレイ: 微細ノイズ（opacity 5-8%）
- 装飾: 月シルエット/小さな星パーティクル（過剰にしない）

## 6. コンポーネント仕様

### 6.1 Button
- Primary:
  - 背景: `--color-primary`
  - 文字: 白
  - 角丸: `--radius-pill`
- Secondary:
  - 背景: 透明
  - 枠: `--color-primary`
  - 文字: `--color-primary`
- Accent:
  - 背景: `--color-accent-gold`
  - 文字: `--color-bg-night`

### 6.2 Card
- Tarot Card Container:
  - 背景: `linear-gradient(145deg, #6B4E8E, #9B7FB8)`
  - 角丸: `--radius-md`
  - 影: `--shadow-card`
- Info Card:
  - 背景: 白（dark時は`#2A2B3E`）
  - 角丸: `--radius-sm`

### 6.3 Input
- 背景: 白（dark時`#2A2B3E`）
- 枠: `1px solid #9B7FB8`
- Focus: ゴールドグロー

### 6.4 Chip（吉日/注意日）
- Lucky: success色
- Warning: warning色
- Neutral: secondary text色

## 7. モーション
- 方針: ハイインパクトは初回表示のみ、通常操作は軽く
- 標準duration:
  - quick: `120ms`
  - normal: `220ms`
  - reveal: `400ms`
- easing: `cubic-bezier(0.4, 0, 0.2, 1)`

### 7.1 主要アニメーション
- ページ初期表示:
  - 背景フェード -> カードスライドアップ -> 要素スタッガー表示
- タロット3枚表示:
  - 0.15s間隔で順次表示
- CTAタップ:
  - scale 0.98 -> 1.0

## 8. レイアウト
- モバイル最優先（幅375基準）
- コンテンツ最大幅:
  - Mobile: `100%`
  - Tablet/PC: `max-width: 720px; margin: 0 auto`
- タブバー固定（下部）
- 主要余白: 16px / 24px

## 9. アクセシビリティ
- コントラスト: WCAG AA準拠
- 最小タップ領域: 44x44px
- フォント拡大時の崩れを防止
- カラー依存を避け、アイコン/テキストも併用

## 10. 実装ルール（Web）
- デザイントークンは `:root` 変数で定義
- ダークモードは `data-theme="dark"` 切替
- コンポーネントは `Button`, `Card`, `Chip`, `BottomTab` を共通化
- 画面固有スタイルより共通トークン優先
