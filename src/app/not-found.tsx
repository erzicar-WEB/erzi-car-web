import Link from "next/link";
import { EagleMark } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <EagleMark className="h-12 w-12 text-ink" />
      <h1 className="mt-6 text-[32px] font-semibold tracking-tight">Sayfa bulunamadı</h1>
      <p className="mt-2 max-w-[36ch] text-[16px] text-muted">Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">Ana sayfa</Link>
        <Link href="/urunler" className="btn-ghost">Ürünler</Link>
      </div>
    </div>
  );
}
