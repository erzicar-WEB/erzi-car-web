"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveCampaign, savePricing } from "@/app/actions/admin";
import { formatPrice } from "@/lib/format";
import { campaignActive, type CampaignSettings, type PricingSettings } from "@/lib/pricing";

// Türkiye sabit UTC+3; tarih alanları İstanbul saatiyle gösterilir ve kaydedilir.
const toLocal = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 3 * 3600e3).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? `${v}:00+03:00` : null);

export function PricingForm({ pricing, campaign }: { pricing: PricingSettings; campaign: CampaignSettings }) {
  const router = useRouter();
  const [p, setP] = useState({ standard: String(pricing.standard), metal_add: String(pricing.metal_add), carpet: String(pricing.carpet), cod_fee: String(pricing.cod_fee), pickup_discount: String(pricing.pickup_discount ?? 150) });
  const [c, setC] = useState({ ...campaign, amount: String(campaign.amount), starts_at: toLocal(campaign.starts_at), ends_at: toLocal(campaign.ends_at) });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      setMsg({ ok: r.ok, text: r.ok ? ok : r.error ?? "Hata" });
      if (r.ok) router.refresh();
    });

  const n = (v: string) => Number(v) || 0;
  const disc = n(c.amount);
  const live = campaignActive({ ...c, amount: disc, starts_at: fromLocal(c.starts_at), ends_at: fromLocal(c.ends_at) });
  const ex = [
    ["Standart (plastik topuk)", n(p.standard)],
    ["Metal topuklu", n(p.standard) + n(p.metal_add)],
    ["Halılı + metal topuk", n(p.carpet)],
  ] as const;

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-[var(--radius-card)] border border-line p-5">
        <h2 className="text-[16px] font-semibold">Fiyat kuralları</h2>
        <p className="mt-1 text-[13px] text-muted">Tüm desenler ve renkler aynı fiyattadır. Kargo her zaman ücretsiz. Kaydedince ürün fiyatları otomatik güncellenir; ürüne özel fiyat girilmiş ürünler kendi fiyatını korur. Eski siparişler değişmez.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {([
            ["standard", "Standart set (₺)"],
            ["metal_add", "Metal topuk farkı (₺)"],
            ["carpet", "Halılı set (₺, metal topuk dahil)"],
            ["pickup_discount", "Depodan teslim indirimi (₺ / sipariş)"],
          ] as const).map(([k, label]) => (
            <label key={k} className="block">
              <span className="label">{label}</span>
              <input inputMode="numeric" className="input" value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value.replace(/\D/g, "") })} />
            </label>
          ))}
        </div>
        <button disabled={pending} onClick={() => confirm("Tüm ürün fiyatları yeni kurallara göre güncellenecek. Onaylıyor musunuz?") && run(() => savePricing(p), "Fiyatlar güncellendi")} className="btn-primary mt-4 h-11 px-6">
          Fiyatları kaydet
        </button>
      </section>

      <section className="rounded-[var(--radius-card)] border border-line p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold">Kampanya</h2>
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${live ? "bg-[#e6f6ea] text-ok" : "bg-surface text-muted"}`}>{live ? "Şu anda geçerli" : "Geçerli değil"}</span>
        </div>
        <p className="mt-1 text-[13px] text-muted">Bitiş tarihinde fiyatlar otomatik olarak normale döner.</p>
        <div className="mt-4 space-y-3">
          <label className="block"><span className="label">Kampanya adı</span><input className="input" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></label>
          <label className="block"><span className="label">İndirim tutarı (₺ / set)</span><input inputMode="numeric" className="input" value={c.amount} onChange={(e) => setC({ ...c, amount: e.target.value.replace(/\D/g, "") })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="label">Başlangıç (İstanbul)</span><input type="datetime-local" className="input" value={c.starts_at} onChange={(e) => setC({ ...c, starts_at: e.target.value })} /></label>
            <label className="block"><span className="label">Bitiş (İstanbul)</span><input type="datetime-local" className="input" value={c.ends_at} onChange={(e) => setC({ ...c, ends_at: e.target.value })} /></label>
          </div>
          <label className="flex items-center gap-2.5 text-[14.5px]"><input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={c.active} onChange={(e) => setC({ ...c, active: e.target.checked })} /> Kampanya açık</label>
          <label className="flex items-start gap-2.5 text-[14.5px]">
            <input type="checkbox" className="mt-0.5 h-5 w-5 accent-[var(--color-brand)]" checked={c.history_verified} onChange={(e) => setC({ ...c, history_verified: e.target.checked })} />
            <span>
              İndirim öncesi 30 günlük en düşük fiyat doğrulandı
              <span className="block text-[12.5px] text-muted">İşaretlenmezse kampanya fiyatı uygulanır ama sitede üstü çizili fiyat ve “indirim” ifadesi gösterilmez (Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği).</span>
            </span>
          </label>
        </div>
        <button disabled={pending} onClick={() => run(() => saveCampaign({ ...c, starts_at: fromLocal(c.starts_at), ends_at: fromLocal(c.ends_at) }), "Kampanya kaydedildi")} className="btn-primary mt-4 h-11 px-6">
          Kampanyayı kaydet
        </button>
      </section>

      <section className="rounded-[var(--radius-card)] border border-line p-5 xl:col-span-2">
        <h2 className="text-[16px] font-semibold">Önizleme (1 set)</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[14px]">
            <thead className="text-left text-[12.5px] text-muted"><tr><th className="py-2">Tip</th><th>Normal</th><th>Kampanya</th><th>Kargo ile</th><th>Depodan (1 set)</th></tr></thead>
            <tbody className="divide-y divide-line">
              {ex.map(([label, normal]) => {
                const now = live ? Math.max(0, normal - Math.min(disc, normal)) : normal;
                return (
                  <tr key={label}><td className="py-2">{label}</td><td>{formatPrice(normal)}</td><td>{live ? formatPrice(now) : "—"}</td><td>{formatPrice(now)}</td><td>{formatPrice(Math.max(0, now - n(p.pickup_discount)))}</td></tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {msg ? <p className={`xl:col-span-2 text-[14px] ${msg.ok ? "text-ok" : "text-sale"}`} role="status">{msg.text}</p> : null}
    </div>
  );
}
