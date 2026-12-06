"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCategory, saveCategory } from "@/app/actions/admin";
import { SingleImageField } from "./image-upload";

type Row = { id: string; parent_id: string | null; slug: string; name: string; description: string | null; image_url: string | null; sort: number; is_active: boolean; count: number };
type Edit = { id?: string; name: string; slug?: string; parent_id: string | null; description: string; image_url: string | null; sort: number | string; is_active: boolean };
const blank: Edit = { name: "", parent_id: null, description: "", image_url: null, sort: 0, is_active: true };

export function CategoryManager({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Edit | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const roots = rows.filter((r) => !r.parent_id);
  const ordered = roots.flatMap((r) => [r, ...rows.filter((c) => c.parent_id === r.id)]);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div>
        <button onClick={() => setEdit({ ...blank })} className="btn-primary mb-4">+ Yeni kategori</button>
        {msg ? <p className="mb-3 text-[14px]" role="status">{msg}</p> : null}
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
          {ordered.map((c) => (
            <li key={c.id} className={`flex items-center justify-between gap-3 px-4 py-3 ${c.parent_id ? "pl-10" : ""}`}>
              <div>
                <p className="text-[14.5px] font-medium">{c.name} {!c.is_active ? <span className="text-[12px] text-muted">(pasif)</span> : null}</p>
                <p className="text-[12.5px] text-muted">/kategori/{c.slug} · {c.count} ürün</p>
              </div>
              <div className="flex gap-2 text-[14px]">
                <button onClick={() => setEdit({ id: c.id, name: c.name, slug: c.slug, parent_id: c.parent_id, description: c.description ?? "", image_url: c.image_url, sort: c.sort, is_active: c.is_active })} className="text-brand">Düzenle</button>
                <button
                  onClick={() => confirm(`“${c.name}” silinecek. Ürünler silinmez, kategorisiz kalır. Devam edilsin mi?`) && start(async () => { const r = await deleteCategory(c.id); setMsg(r.ok ? "Silindi" : r.error); router.refresh(); })}
                  className="text-sale"
                >
                  Sil
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {edit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await saveCategory(edit);
              setMsg(r.ok ? "Kaydedildi" : r.error);
              if (r.ok) { setEdit(null); router.refresh(); }
            });
          }}
          className="h-fit space-y-4 rounded-[var(--radius-card)] border border-line p-5 xl:sticky xl:top-6"
        >
          <h2 className="text-[16px] font-semibold">{edit.id ? "Kategoriyi düzenle" : "Yeni kategori"}</h2>
          <label className="block"><span className="label">Ad</span><input required className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
          <label className="block"><span className="label">Adres (slug)</span><input className="input" value={edit.slug ?? ""} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} placeholder="Boş = addan üret" /></label>
          <label className="block">
            <span className="label">Üst kategori</span>
            <select className="input" value={edit.parent_id ?? ""} onChange={(e) => setEdit({ ...edit, parent_id: e.target.value || null })}>
              <option value="">Yok (ana kategori)</option>
              {roots.filter((r) => r.id !== edit.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </label>
          <label className="block"><span className="label">Açıklama</span><textarea rows={2} className="input h-auto py-3" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
          <SingleImageField value={edit.image_url} onChange={(url) => setEdit({ ...edit, image_url: url })} folder="categories" label="Kategori görseli" />
          <label className="block"><span className="label">Sıra</span><input inputMode="numeric" className="input" value={edit.sort} onChange={(e) => setEdit({ ...edit, sort: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-[14.5px]"><input type="checkbox" checked={edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} /> Aktif</label>
          <div className="flex gap-2">
            <button disabled={pending} className="btn-primary flex-1">Kaydet</button>
            <button type="button" onClick={() => setEdit(null)} className="btn-ghost">Vazgeç</button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
