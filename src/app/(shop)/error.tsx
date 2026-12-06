"use client";

export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x flex min-h-[50dvh] flex-col items-center justify-center text-center">
      <h1 className="text-[28px] font-semibold tracking-tight">Bir şeyler ters gitti</h1>
      <p className="mt-2 text-[16px] text-muted">Sayfa yüklenemedi. Lütfen tekrar deneyin.</p>
      <button onClick={reset} className="btn-primary mt-6">Tekrar dene</button>
    </div>
  );
}
