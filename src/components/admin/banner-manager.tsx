"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteBanner, saveBanner } from "@/app/actions/admin";
import type { Banner } from "@/lib/types";
import { SingleImageField } from "./image-upload";

type Edit = Omit<Banner, "id" | "sort"> & { id?: string; sort: number | string };
const blank: Edit = { placement: "hero", eyebrow: "", title: "", subtitle: "", image_url: null, cta_label: "", cta_url: "", theme: "light", sort: 0, is_active: true };

export function BannerManager({ rows }: { rows: Banner[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Edit | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const s = (k: keyof Edit, val: unknown) => setEdit((e) => (e ? { ...e, [k]: val } : e));
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-[16px] font-semibold">Banner’lar</h2>
          <p className="text-[13px] text-muted">“Hero”: ana sayfanın en üstündeki büyük alan (ilk aktif olan gösterilir; yoksa varsayılan tasarım). “Kampanya kartı”: ana sayfa ortasında ikili kartlar.</p>
        </div>
        <button onClick={() => setEdit({ ...blank })} className="btn-primary shrink-0">+ Yeni banner</button>
      </div>
      {msg ? <p className="mb-3 text-[14px]" role="status">{msg}</p> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {rows.length === 0 ? <li className="px-4 py-8 text-center text-[14px] text-muted">Henüz banner yok — ana sayfada varsayılan tasarım gösteriliyor.</li> : null}
          {rows.map((b) => (
            <li key={b.id} className="flex items-center gap-3 px-4 py-3">
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.image_url ? <img src={b.image_url} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-medium">{b.title}</p>
                <p className="text-[12.5px] text-muted">{b.placement === "hero" ? "Hero" : "Kampanya kartı"} · {b.is_active ? "Aktif" : "Pasif"}</p>
              </div>
              <button onClick={() => setEdit({ ...b })} className="text-[14px] text-brand">Düzenle</button>
              <button onClick={() => confirm("Banner silinsin mi?") && start(async () => { const r = await deleteBanner(b.id); setMsg(r.ok ? "Silindi" : r.error); router.refresh(); })} className="text-[14px] text-sale">Sil</button>
            </li>
          ))}
        </ul>
        {edit ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const r = await saveBanner({ ...edit, eyebrow: edit.eyebrow ?? "", subtitle: edit.subtitle ?? "", cta_label: edit.cta_label ?? "", cta_url: edit.cta_url ?? "" });
                setMsg(r.ok ? "Kaydedildi" : r.error);
                if (r.ok) { setEdit(null); router.refresh(); }
              });
            }}
            className="h-fit space-y-3 rounded-[var(--radius-card)] border border-line p-5"
          >
            <label className="block"><span className="label">Yerleşim</span>
              <select className="input" value={edit.placement} onChange={(e) => s("placement", e.target.value)}>
                <option value="hero">Hero (ana görsel)</option>
                <option value="promo">Kampanya kartı</option>
              </select>
            </label>
            <label className="block"><span className="label">Üst başlık (küçük)</span><input className="input" value={edit.eyebrow ?? ""} onChange={(e) => s("eyebrow", e.target.value)} /></label>
            <label className="block"><span className="label">Başlık</span><input required className="input" value={edit.title} onChange={(e) => s("title", e.target.value)} /></label>
            <label className="block"><span className="label">Alt metin</span><input className="input" value={edit.subtitle ?? ""} onChange={(e) => s("subtitle", e.target.value)} /></label>
            <SingleImageField value={edit.image_url} onChange={(u) => s("image_url", u)} label="Görsel (dikey 4:5 veya 2:3 önerilir; esnetilmez, kenarlardan en fazla ~%15 kırpılabilir)" />
            <div className="grid grid-cols-2 gap-2">
              <label className="block"><span className="label">Buton metni</span><input className="input" value={edit.cta_label ?? ""} onChange={(e) => s("cta_label", e.target.value)} /></label>
              <label className="block"><span className="label">Buton bağlantısı</span><input className="input" value={edit.cta_url ?? ""} onChange={(e) => s("cta_url", e.target.value)} placeholder="/urunler" /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block"><span className="label">Yazı rengi</span>
                <select className="input" value={edit.theme} onChange={(e) => s("theme", e.target.value)}>
                  <option value="light">Koyu yazı (açık görsel)</option>
                  <option value="dark">Beyaz yazı (koyu görsel)</option>
                </select>
              </label>
              <label className="block"><span className="label">Sıra</span><input inputMode="numeric" className="input" value={edit.sort} onChange={(e) => s("sort", e.target.value)} /></label>
            </div>
            <label className="flex items-center gap-2 text-[14.5px]"><input type="checkbox" checked={edit.is_active} onChange={(e) => s("is_active", e.target.checked)} /> Aktif</label>
            <div className="flex gap-2">
              <button disabled={pending} className="btn-primary flex-1">Kaydet</button>
              <button type="button" onClick={() => setEdit(null)} className="btn-ghost">Vazgeç</button>
            </div>
          </form>
        ) : null}
      </div>
    </section>
  );
}
