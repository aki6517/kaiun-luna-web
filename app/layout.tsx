import type { Metadata } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: '開運カレンダー【ルナ】Web',
  description: 'Stripe Checkout integration sample for Luna web app',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
