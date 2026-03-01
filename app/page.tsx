import Link from 'next/link';

export default function HomePage() {
  return (
    <main>
      <h1>開運カレンダー【ルナ】Web</h1>
      <p>Stripe Checkoutの実装確認用トップページです。</p>

      <div className="card">
        <h2>次に進む</h2>
        <div className="actions">
          <Link href="/paywall">
            <button type="button">Paywallを開く</button>
          </Link>
        </div>
      </div>
    </main>
  );
}
