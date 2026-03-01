import Link from 'next/link';

export default function CancelPage() {
  return (
    <main>
      <div className="card">
        <h1>決済をキャンセルしました</h1>
        <p>必要なら再度プランを選択して決済を進めてください。</p>
        <Link href="/paywall">
          <button type="button">Paywallへ戻る</button>
        </Link>
      </div>
    </main>
  );
}
