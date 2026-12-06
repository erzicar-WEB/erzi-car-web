"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteBrand, deleteModel, saveBrand, saveModel } from "@/app/actions/admin";

type Brand = { id: string; name: string; models: { id: string; name: string; count: number }[] };

export function VehicleManager({ brands }: { brands: Brand[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [newBrand, setNewBrand] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? "Kaydedildi" : r.error ?? "Hata");
      router.refresh();
    });

  return (
    <div className="max-w-[760px]">
      <form onSubmit={(e) => { e.preventDefault(); if (newBrand.trim()) { run(() => saveBrand({ name: newBrand })); setNewBrand(""); } }} className="mb-4 flex gap-2">
        <input className="input h-11" placeholder="Yeni marka adı" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} />
        <button disabled={pending} className="btn-primary h-11">Ekle</button>
      </form>
      {msg ? <p className="mb-3 text-[14px]" role="status">{msg}</p> : null}
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
        {brands.map((b) => (
          <li key={b.id}>
            <button onClick={() => setOpen(open === b.id ? null : b.id)} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-surface" aria-expanded={open === b.id}>
              <span className="text-[15px] font-medium">{b.name}</span>
              <span className="text-[13px] text-muted">{b.models.length} model</span>
            </button>
            {open === b.id ? (
              <div className="space-y-2 bg-surface/60 px-4 py-4">
                {b.models.map((m) => (
                  <ModelRow key={m.id} brandId={b.id} m={m} onSave={(name) => run(() => saveModel({ id: m.id, brand_id: b.id, name }))} onDelete={() => confirm(`${b.name} ${m.name} silinecek; ${m.count} ürünün bu araçla eşleşmesi kaldırılacak. Devam?`) && run(() => deleteModel(m.id))} />
                ))}
                <AddModel onAdd={(name) => run(() => saveModel({ brand_id: b.id, name }))} />
                <div className="flex gap-4 pt-2 text-[13.5px]">
                  <button onClick={() => { const n = prompt("Marka adı", b.name); if (n && n.trim()) run(() => saveBrand({ id: b.id, name: n })); }} className="text-brand">Markayı yeniden adlandır</button>
                  <button onClick={() => confirm(`${b.name} ve tüm modelleri silinecek. Ürünler silinmez. Devam?`) && run(() => deleteBrand(b.id))} className="text-sale">Markayı sil</button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModelRow({ m, onSave, onDelete }: { brandId: string; m: { id: string; name: string; count: number }; onSave: (n: string) => void; onDelete: () => void }) {
  const [v, setV] = useState(m.name);
  return (
    <div className="flex items-center gap-2">
      <input className="input h-10 bg-white" value={v} onChange={(e) => setV(e.target.value)} aria-label="Model adı" />
      <Link href={`/admin/urunler?q=${encodeURIComponent(m.name)}`} className="shrink-0 text-[13px] text-muted hover:text-brand">{m.count} ürün</Link>
      {v !== m.name ? <button onClick={() => onSave(v)} className="shrink-0 text-[13.5px] font-semibold text-brand">Kaydet</button> : null}
      <button onClick={onDelete} className="shrink-0 text-[13.5px] text-sale">Sil</button>
    </div>
  );
}

function AddModel({ onAdd }: { onAdd: (n: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v); setV(""); } }} className="flex gap-2">
      <input className="input h-10 bg-white" placeholder="Yeni model" value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn-dark h-10 px-4 text-[14px]">Ekle</button>
    </form>
  );
}
