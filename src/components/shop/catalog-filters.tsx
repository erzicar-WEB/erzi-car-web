"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import type { VehicleBrand } from "@/lib/types";
import { CloseIcon, FilterIcon } from "../ui/icons";

const SORTS = [
  { v: "", l: "Önerilen" },
  { v: "yeni", l: "En yeni" },
  { v: "fiyat-artan", l: "Fiyat: düşükten yükseğe" },
  { v: "fiyat-azalan", l: "Fiyat: yüksekten düşüğe" },
  { v: "ad", l: "Ada göre (A–Z)" },
];

type Cat = { slug: string; name: string; count: number };

export function CatalogFilters({ brands, categories, lockedCategory }: { brands: VehicleBrand[]; categories: Cat[]; lockedCategory?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [min, setMin] = useState(sp.get("min") ?? "");
  const [max, setMax] = useState(sp.get("max") ?? "");

  // Adres çubuğundaki fiyat aralığı değişince alanlar eşitlenir (render sırasında, efektsiz).
  const spKey = `${sp.get("min") ?? ""}|${sp.get("max") ?? ""}`;
  const [lastKey, setLastKey] = useState(spKey);
  if (lastKey !== spKey) {
    setLastKey(spKey);
    setMin(sp.get("min") ?? "");
    setMax(sp.get("max") ?? "");
  }

  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    p.delete("sayfa");
    start(() => router.push(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false }));
  };

  const brand = sp.get("marka") ?? "";
  const model = sp.get("model") ?? "";
  const yil = sp.get("yil") ?? "";
  const b = brands.find((x) => x.slug === brand);
  const m = b?.models.find((x) => x.slug === model);
  const activeCount = ["marka", "min", "max", "indirim", "stok", ...(lockedCategory ? [] : ["kategori"])].filter((k) => sp.get(k)).length;

  const panel = (
    <div className="space-y-7">
      {!lockedCategory && categories.length ? (
        <fieldset>
          <legend className="mb-3 text-[13px] font-semibold">Kategori</legend>
          <div className="space-y-1">
            <Radio name="kategori" checked={!sp.get("kategori")} onChange={() => set({ kategori: null })} label="Tümü" />
            {categories.map((c) => (
              <Radio key={c.slug} name="kategori" checked={sp.get("kategori") === c.slug} onChange={() => set({ kategori: c.slug })} label={c.name} hint={c.count} />
            ))}
          </div>
        </fieldset>
      ) : null}

      <fieldset>
        <legend className="mb-3 text-[13px] font-semibold">Araç</legend>
        <div className="space-y-2">
          <select aria-label="Marka" className="input h-11" value={brand} onChange={(e) => set({ marka: e.target.value || null, model: null, yil: null })}>
            <option value="">Tüm markalar</option>
            {brands.map((x) => <option key={x.id} value={x.slug}>{x.name}</option>)}
          </select>
          <select aria-label="Model" className="input h-11 disabled:bg-surface" value={model} disabled={!b} onChange={(e) => set({ model: e.target.value || null, yil: null })}>
            <option value="">Tüm modeller</option>
            {b?.models.map((x) => <option key={x.id} value={x.slug}>{x.name}</option>)}
          </select>
          <select aria-label="Yıl" className="input h-11 disabled:bg-surface" value={yil} disabled={!m?.years.length} onChange={(e) => set({ yil: e.target.value || null })}>
            <option value="">Tüm yıllar</option>
            {m?.years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-[13px] font-semibold">Fiyat (₺)</legend>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            set({ min: min || null, max: max || null });
          }}
        >
          <input aria-label="En düşük fiyat" inputMode="numeric" className="input h-11" placeholder="En az" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
          <span className="text-muted">–</span>
          <input aria-label="En yüksek fiyat" inputMode="numeric" className="input h-11" placeholder="En çok" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
          <button className="btn-ghost h-11 px-4">Uygula</button>
        </form>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-3 text-[13px] font-semibold">Durum</legend>
        <Toggle label="Sadece indirimdekiler" checked={sp.get("indirim") === "1"} onChange={(v) => set({ indirim: v ? "1" : null })} />
        <Toggle label="Sadece stoktakiler" checked={sp.get("stok") === "1"} onChange={(v) => set({ stok: v ? "1" : null })} />
      </fieldset>

      {activeCount > 0 ? (
        <button
          className="text-[14px] font-medium text-brand hover:underline"
          onClick={() => start(() => router.push(sp.get("q") ? `${pathname}?q=${encodeURIComponent(sp.get("q")!)}` : pathname, { scroll: false }))}
        >
          Filtreleri temizle
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:row-span-2 lg:block lg:pt-1" aria-label="Filtreler">
        <div className="sticky top-24">{panel}</div>
      </aside>

      {/* Üst çubuk: filtre düğmesi (mobil) + sıralama */}
      <div className="mb-6 flex items-center justify-between gap-3 lg:col-start-2">
        <button onClick={() => setOpen(true)} className="btn-ghost h-10 px-4 text-[14px] lg:hidden" aria-haspopup="dialog">
          <FilterIcon size={18} /> Filtrele{activeCount ? ` (${activeCount})` : ""}
        </button>
        <span className={`hidden text-[13px] text-muted transition-opacity lg:block ${pending ? "opacity-100" : "opacity-0"}`} aria-live="polite">
          {pending ? "Güncelleniyor…" : ""}
        </span>
        <label className="ml-auto flex items-center gap-2 text-[14px]">
          <span className="hidden text-muted sm:inline">Sırala:</span>
          <select aria-label="Sıralama" className="h-10 rounded-full border border-line bg-white px-3 text-[14px] outline-none focus:border-brand" value={sp.get("sirala") ?? ""} onChange={(e) => set({ sirala: e.target.value || null })}>
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </label>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filtreler">
          <button aria-label="Kapat" className="absolute inset-0 bg-black/30 animate-fade-in" onClick={() => setOpen(false)} />
          <div className="pb-safe absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-[var(--radius-xl2)] bg-white animate-sheet-up">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-5 py-3">
              <h2 className="text-[17px] font-semibold">Filtreler</h2>
              <button onClick={() => setOpen(false)} className="-mr-2 grid h-10 w-10 place-items-center rounded-full hover:bg-surface" aria-label="Kapat">
                <CloseIcon />
              </button>
            </div>
            <div className="px-5 py-6">{panel}</div>
            <div className="sticky bottom-0 border-t border-line bg-white p-4">
              <button className="btn-primary w-full" onClick={() => setOpen(false)}>Sonuçları göster</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Radio({ name, checked, onChange, label, hint }: { name: string; checked: boolean; onChange: () => void; label: string; hint?: number }) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-[14.5px] hover:bg-surface has-[:checked]:bg-brand-soft has-[:checked]:font-medium has-[:checked]:text-brand">
      <span className="flex items-center gap-2">
        <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
        {label}
      </span>
      {hint !== undefined ? <span className="text-[12px] text-muted">{hint}</span> : null}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-[14.5px]">
      {label}
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-[28px] w-[46px] shrink-0 rounded-full bg-[#e9e9eb] transition-colors peer-checked:bg-ok peer-focus-visible:ring-2 peer-focus-visible:ring-brand after:absolute after:top-[2px] after:left-[2px] after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-[18px]" />
    </label>
  );
}
