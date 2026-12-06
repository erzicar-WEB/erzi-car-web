"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProducts, quickUpdateProduct, setProductsActive } from "@/app/actions/admin";
import { formatPrice } from "@/lib/format";
import { PATTERN_LABEL, type Pattern } from "@/lib/pricing";

type Row = { id: string; slug: string; name: string; price: number; custom_price: number | null; pattern: string | null; colors: string[] | null; mat_types: string[] | null; review_note: string | null; stock: number | null; is_active: boolean; image: string | null };

export function ProductTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? okMsg : r.error ?? "Hata");
      if (r.ok) {
        setSel(new Set());
        router.refresh();
      }
    });

  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const ids = [...sel];

  return (
    <div>
      {sel.size ? (
        <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-ink px-4 py-2.5 text-[14px] text-white lg:top-3">
          <span className="mr-2">{sel.size} seçili</span>
          <button disabled={pending} onClick={() => run(() => setProductsActive(ids, true), "Ürünler aktif edildi")} className="rounded-full bg-white/15 px-3 py-1.5 hover:bg-white/25">Aktif yap</button>
          <button disabled={pending} onClick={() => run(() => setProductsActive(ids, false), "Ürünler pasif yapıldı")} className="rounded-full bg-white/15 px-3 py-1.5 hover:bg-white/25">Pasif yap</button>
          <button
            disabled={pending}
            onClick={() => confirm(`${sel.size} ürün kalıcı olarak silinecek. Bu işlem geri alınamaz. Emin misiniz?`) && run(() => deleteProducts(ids), "Ürünler silindi")}
            className="rounded-full bg-sale px-3 py-1.5"
          >
            Sil
          </button>
          <button onClick={() => setSel(new Set())} className="ml-auto text-white/70">Seçimi kaldır</button>
        </div>
      ) : null}
      {msg ? <p className="mb-3 rounded-xl bg-surface px-4 py-2 text-[14px]" role="status">{msg}</p> : null}

      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line">
        <table className="w-full min-w-[720px] text-[14px]">
          <thead className="bg-surface text-left text-[12.5px] text-muted">
            <tr>
              <th className="w-10 px-3 py-3"><input type="checkbox" aria-label="Tümünü seç" checked={sel.size === rows.length && rows.length > 0} onChange={(e) => setSel(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())} /></th>
              <th className="px-3 py-3 font-medium">Ürün</th>
              <th className="px-3 py-3 font-medium">Fiyat / özel fiyat</th>
              <th className="px-3 py-3 font-medium">Stok</th>
              <th className="px-3 py-3 font-medium">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className={sel.has(r.id) ? "bg-brand-soft/50" : "hover:bg-surface/60"}>
                <td className="px-3 py-2"><input type="checkbox" aria-label={`${r.name} seç`} checked={sel.has(r.id)} onChange={() => toggle(r.id)} /></td>
                <td className="px-3 py-2">
                  <Link href={`/admin/urunler/${r.id}`} className="flex items-center gap-3 hover:text-brand">
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {r.image ? <Image src={r.image} alt="" fill sizes="44px" className="object-cover" /> : <span className="grid h-full place-items-center text-[10px] text-muted">Görsel yok</span>}
                    </span>
                    <span className="max-w-[420px]">
                      <span className="line-clamp-2">{r.name}</span>
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {r.pattern ? <span className="rounded-full bg-surface px-2 py-0.5 text-[11.5px]">{PATTERN_LABEL[r.pattern as Pattern] ?? r.pattern}</span> : null}
                        {r.mat_types?.includes("halili") ? <span className="rounded-full bg-surface px-2 py-0.5 text-[11.5px]">Halılı</span> : null}
                        {r.colors?.includes("bej") ? <span className="rounded-full bg-surface px-2 py-0.5 text-[11.5px]">Bej</span> : null}
                        {r.price <= 0 ? <span className="rounded-full bg-[#fff4e5] px-2 py-0.5 text-[11.5px] font-semibold text-[#b25e09]">Fiyat/desen yok</span> : null}
                        {r.review_note ? <span className="rounded-full bg-sale/10 px-2 py-0.5 text-[11.5px] font-semibold text-sale" title={r.review_note}>Kontrol gerekli</span> : null}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-2">
                  <span className="block text-[12.5px] text-muted">{r.price > 0 ? formatPrice(r.price) : "—"}</span>
                  <QuickNumber value={r.custom_price} placeholder="Genel" onSave={(v) => run(() => quickUpdateProduct(r.id, { custom_price: v }), "Özel fiyat güncellendi")} />
                </td>
                <td className="px-3 py-2">
                  <QuickNumber value={r.stock} placeholder="∞" onSave={(v) => run(() => quickUpdateProduct(r.id, { stock: v }), "Stok güncellendi")} />
                </td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => run(() => setProductsActive([r.id], !r.is_active), r.is_active ? "Pasif yapıldı" : "Aktif yapıldı")}
                    className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${r.is_active ? "bg-[#e6f6ea] text-ok" : "bg-surface text-muted"}`}
                    aria-label={`${r.name} durumunu değiştir`}
                  >
                    {r.is_active ? "Aktif" : "Pasif"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function QuickNumber({ value, onSave, placeholder }: { value: number | null; onSave: (v: number | null) => void; placeholder?: string }) {
  const [v, setV] = useState(value === null ? "" : String(value));
  const changed = v !== (value === null ? "" : String(value));
  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(v === "" ? null : Number(v));
      }}
    >
      <input value={v} onChange={(e) => setV(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" placeholder={placeholder} className="h-9 w-24 rounded-lg border border-line px-2 text-[14px] outline-none focus:border-brand" />
      {changed ? <button className="rounded-lg bg-brand px-2 py-1.5 text-[12px] font-semibold text-white">Kaydet</button> : null}
    </form>
  );
}
