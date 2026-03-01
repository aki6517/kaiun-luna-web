import Link from 'next/link';

export default function SuccessPage() {
  return (
    <main>
      <div className="card">
        <h1>決済が完了しました</h1>
        <p>Webhookでプラン状態が反映されるまで数秒かかる場合があります。</p>
        <Link href="/paywall">
          <button type="button" className="secondary">
            Paywallへ戻る
          </button>
        </Link>
      </div>
    </main>
  );
}
